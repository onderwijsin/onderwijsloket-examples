#!/usr/bin/env node

/**
 * Generate Directus TypeScript types programmatically.
 *
 * This script:
 * 1. Generates types using directus-sdk-typegen
 * 2. Removes any enum declarations (for isolatedModules/verbatimModuleSyntax compatibility)
 * 3. Replaces 'any' with 'unknown' for type safety
 * 4. Applies custom type name overrides for known issues
 * 5. Makes optional properties required if their type does not include `null`, and adds a JSDoc @required tag
 * 6. Formats the output with Prettier CLI
 * 7. Runs ESLint --fix to fix any auto-fixable issues
 *
 * @remarks
 * This script only works when the token has admin rights: it should be able to read scheam info including collections, fields and relations.
 *
 * - Requires environment variables: DIRECTUS_URL, DIRECTUS_TOKEN
 * - Run with: `node src/scripts/generate-types.js`
 * - Output file: `types/schema.ts`
 */

import { config } from 'dotenv'
import { generateDirectusTypes } from 'directus-sdk-typegen'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Load .env file from the package directory
// Note: dotenv tips are printed to stderr by the library itself and can't be suppressed
config()

/**
 * Map of incorrect generated type names → desired replacements.
 * Keys are matched as full words (not partial identifiers).
 */
const TYPE_NAME_OVERRIDES = {
	// Example override
	DirectusSetting: 'DirectusSettings',
	New: 'News',
}

/**
 * Remove all TypeScript enum declarations from generated types.
 * Enums are not compatible with isolatedModules/verbatimModuleSyntax.
 *
 * @param {string} content - The generated TypeScript content
 * @returns {string} Content with enums removed
 */
function removeEnums(content) {
	// Match: export enum Name { ... }
	// This regex handles multi-line enums
	const enumRegex = /export\s+enum\s+\w+\s*\{[^}]*\}/gs
	return content.replace(enumRegex, '').trim()
}

/**
 * Replace 'any' type with 'unknown' for better type safety.
 * The directus-sdk-typegen library sometimes generates 'any' types,
 * but 'unknown' is safer and preferred in our codebase.
 *
 * @param {string} content - The generated TypeScript content
 * @returns {string} Content with 'any' replaced by 'unknown'
 */
function replaceAnyWithUnknown(content) {
	// Replace Record<string, any> with Record<string, unknown>
	return content.replace(/Record<([^,]+),\s*any>/g, 'Record<$1, unknown>')
}

/**
 * Make optional properties required if their type does NOT include `null`.
 * Also injects a `/** @required *\/` JSDoc comment above the property.
 *
 * We convert:
 *   slug?: string
 *
 * Into:
 *   /** @required *\/
 *   slug: string
 *
 * But we do NOT convert:
 *   description?: string | null
 *
 * @param {string} content - The generated TypeScript content
 * @returns {string} Updated content
 */
function makeNonNullableOptionalsRequired(content) {
	const lines = content.split('\n')
	const result = []

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i]

		const match = line.match(/^(\s*)([a-zA-Z0-9_]+)\?\s*:\s*([^;]+);?$/)

		if (!match) {
			result.push(line)
			continue
		}

		const [, indent, prop, type] = match
		const trimmedType = type.trim()

		// 🚨 Skip multi-line or complex types (object, tuple, generics, etc.)
		if (
			trimmedType.endsWith('{') ||
			trimmedType.startsWith('{') ||
			trimmedType.startsWith('[') ||
			trimmedType.startsWith('(')
		) {
			result.push(line)
			continue
		}

		// 🚨 Skip if type includes `null` (already nullable)
		if (type.includes('null')) {
			result.push(line)
			continue
		}

		const previousLine = result[result.length - 1]?.trim()
		const alreadyRequired = previousLine && previousLine.includes('@required')

		if (!alreadyRequired) {
			result.push(`${indent}/** @required */`)
		}

		result.push(`${indent}${prop}: ${type};`)
	}

	return result.join('\n')
}

/**
 * Merge consecutive JSDoc blocks into a single block.
 * Handles both single-line and multi-line JSDoc safely.
 *
 * @param {string} content
 * @returns {string}
 */
function mergeJsDocs(content) {
	const lines = content.split('\n')
	const result = []

	let buffer = []

	const flushBuffer = () => {
		if (buffer.length === 0) return

		const indent = buffer[0].match(/^(\s*)/)?.[1] ?? ''

		// Extract tag lines only
		const tagLines = []
		const seenTags = new Set()

		for (const line of buffer) {
			const trimmed = line.trim()

			const match = trimmed.match(/@(\w+)/)
			if (!match) continue

			const tag = match[1]
			if (seenTags.has(tag)) continue

			seenTags.add(tag)

			// Extract everything after '*'
			const content = trimmed
				.replace(/^\/\*\*/, '')
				.replace(/\*\/$/, '')
				.replace(/^\*/, '')
				.trim()

			tagLines.push(content)
		}

		if (tagLines.length === 0) {
			buffer = []
			return
		}

		result.push(`${indent}/**`)
		for (const line of tagLines) {
			result.push(`${indent} * ${line}`)
		}
		result.push(`${indent} */`)

		buffer = []
	}

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i]
		const trimmed = line.trim()

		const isJsDocStart = trimmed.startsWith('/**')

		if (!isJsDocStart) {
			// If we had buffered JSDoc and now hit non-JSDoc → flush
			if (buffer.length > 0) {
				flushBuffer()
			}

			result.push(line)
			continue
		}

		// Handle single-line JSDoc
		const isSingleLine = trimmed.includes('*/')

		buffer.push(line)

		if (isSingleLine) {
			// Look ahead: merge if next line is also JSDoc
			const nextLine = lines[i + 1]
			if (nextLine?.trim().startsWith('/**')) {
				continue
			}

			flushBuffer()
		} else {
			// Multi-line JSDoc
			i++
			while (i < lines.length) {
				buffer.push(lines[i])

				if (lines[i].trim() === '*/') break
				i++
			}

			// Look ahead
			const nextLine = lines[i + 1]
			if (nextLine?.trim().startsWith('/**')) {
				continue
			}

			flushBuffer()
		}
	}

	// Safety flush at EOF
	if (buffer.length > 0) {
		flushBuffer()
	}

	return result.join('\n')
}

/**
 * Apply custom type name overrides.
 *
 * Replaces incorrect generated identifiers with desired names.
 * Uses word boundaries to avoid partial replacements.
 *
 * @param content - Generated TypeScript file content
 * @returns Updated content with overrides applied
 *
 * @example
 * applyTypeNameOverrides("CandidateStatuse[]")
 * // => "CandidateStatus[]"
 */
function applyTypeNameOverrides(content) {
	let result = content

	for (const [wrong, correct] of Object.entries(TYPE_NAME_OVERRIDES)) {
		// \b ensures we only replace full identifiers
		const regex = new RegExp(`\\b${wrong}\\b`, 'g')
		result = result.replace(regex, correct)
	}

	return result
}

/**
 * Run Prettier --write on the generated file.
 * Uses the project's prettier.config.js automatically.
 *
 * @param {string} filePath - The absolute path to the file to format
 */
function runPrettier(filePath) {
	try {
		execSync(`pnpm prettier --write "${filePath}"`, {
			cwd: resolve(__dirname, '..'),
			stdio: 'inherit',
		})
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Unknown error'
		console.warn(`⚠️  Prettier formatting failed: ${message}`)
	}
}

/**
 * Run ESLint --fix on the generated file to fix auto-fixable issues.
 *
 * @param {string} filePath - The absolute path to the file to lint
 */
function runEslintFix(filePath) {
	try {
		execSync(`pnpm eslint --fix "${filePath}"`, {
			cwd: resolve(__dirname, '..'),
			stdio: 'inherit',
		})
	} catch {
		// ESLint returns non-zero exit code when there are unfixable errors
		// We don't want to fail the entire script for this
		console.warn('⚠️  ESLint reported some issues that could not be auto-fixed')
	}
}

/**
 * Generate Directus types
 */
async function generateTypes() {
	const outputPath = resolve(__dirname, '..', 'types', 'schema.ts')
	const relativePath = relative(process.cwd(), outputPath)

	const directusUrl = process.env.DIRECTUS_URL ?? 'https://content.onderwijsloket.com'
	const directusToken = process.env.DIRECTUS_TOKEN ?? '<my-api-token>'

	if (!directusToken) {
		throw new Error(`Missing required environment variable: DIRECTUS_TOKEN`)
	}

	console.log(`🔄 Generating types from ${directusUrl}...`)

	// Generate types (suppress the library's output by redirecting to null)
	// We'll show our own success message instead
	const originalLog = console.log
	console.log = () => {} // Temporarily silence console.log
	await generateDirectusTypes({
		outputPath,
		directusUrl,
		directusToken,
	})
	console.log = originalLog // Restore console.log

	console.log(`✅ Generated raw types at ${relativePath}`)
	console.log(`📝 Processing generated types...`)

	// Read the generated file
	let content = await readFile(outputPath, 'utf-8')

	// Remove enums
	content = removeEnums(content)

	// Replace 'any' with 'unknown'
	content = replaceAnyWithUnknown(content)

	// Apply custom type overrides
	content = applyTypeNameOverrides(content)

	// Make non-nullable optionals required
	content = makeNonNullableOptionalsRequired(content)

	// Merge multiple JSDoc comments for single properties into one (e.g. @required + @deprecated)
	content = mergeJsDocs(content)

	const headerComment = `/**
 * This file is auto-generated by scripts/generate-types.js
 * Do not edit this file directly. Instead, edit the script and regenerate.
 */

 /** */ 
`

	// Add header comment at the top of the file
	content = headerComment + '\n' + content.trim() + '\n'

	// Write back (before formatting and linting)
	await writeFile(outputPath, content, 'utf-8')

	// Run ESLint --fix first (might make changes that need formatting)
	console.log(`🔧 Running ESLint --fix...`)
	runEslintFix(outputPath)

	// Run Prettier --write last (final formatting pass)
	console.log(`💅 Running Prettier --write...`)
	runPrettier(outputPath)

	console.log(`✅ Types generated successfully at ${relativePath}`)
}

generateTypes().catch((error) => {
	console.error(`❌ Error generating types:`, error)
	process.exit(1)
})
