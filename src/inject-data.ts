import type { JSONContent } from '@tiptap/core'
import { generateText } from '@tiptap/core'
import Text from '@tiptap/extension-text'
import Heading from '@tiptap/extension-heading'
import Document from '@tiptap/extension-document'
import Link from '@tiptap/extension-link'
import Bold from '@tiptap/extension-bold'
import Italic from '@tiptap/extension-italic'
import Strike from '@tiptap/extension-strike'
import Code from '@tiptap/extension-code'

type EditorNode = Record<string, unknown>

/** Maximum recursion depth safeguard to prevent infinite loops */
const MAX_DEPTH = 5

/** List of Tiptap node types that represent relations */
const RELATION_NODE_TYPES = ['relation-block', 'relation-inline-block']

/**
 * Checks if a value is a valid Tiptap document
 */
const isDoc = (value: unknown): value is JSONContent =>
	!!value && typeof value === 'object' && (value as { type: string }).type === 'doc'

/**
 * Deep clone helper that works across all browsers
 * Falls back to JSON parse/stringify if structuredClone is unavailable
 */
const deepClone = <T>(obj: T): T => {
	if (typeof structuredClone !== 'undefined') {
		return structuredClone(obj)
	}
	return JSON.parse(JSON.stringify(obj)) as T
}

/**
 * Converts a given string into a URL-friendly slug.
 *
 * This function normalizes the input string by removing secondarys, diacritics,
 * and special characters. It also converts the string to lowercase, trims
 * whitespace, replaces spaces with dashes, and ensures there are no consecutive dashes.
 *
 * @param text - The input string to be slugified.
 * @returns A slugified version of the input string.
 */
function slugify(text: string): string {
	return text
		.toString()
		.normalize('NFD') // Normalize secondarys
		.replace(/[\u0300-\u036f]/g, '') // Remove diacritics
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9 -]/g, '') // Remove non-alphanumeric characters (except spaces)
		.replace(/\s+/g, '-') // Replace spaces with dashes
		.replace(/-+/g, '-') // Remove consecutive dashes
}

/**
 * Injects related `item` data into a Tiptap JSON document.
 *
 * This function resolves "relation-block" and "relation-inline-block" nodes
 * by attaching their corresponding relational `data` (from `EditorNode[]`).
 *
 * It also supports nested structures:
 * - If a related item contains its own Tiptap document (e.g. which is the case
 *   for callouts with `editor_nodes`), the function recurses into that document.
 * - If that related item also includes nested `editor_nodes`, these are added
 *   to the data pool for deeper lookups.
 *
 * Additionally generates IDs for heading nodes for navigation purposes (can be opted
 * out of).
 *
 * A global recursion depth safeguard (`MAX_DEPTH`) prevents runaway loops.
 *
 * @param data - The list of available relational nodes
 * @param document - The Tiptap JSON document to process
 * @param primaryKeyField - The field used to match relation IDs (defaults to "id")
 * @param itemField - The field inside each node containing the relational payload (defaults to "item")
 * @param depth - Current recursion depth (internal use)
 * @param generateHeadingIds - Whether we should assign slug IDs to headings
 */
export const injectData = (
	data: EditorNode[],
	document?: JSONContent | null,
	primaryKeyField = 'id',
	itemField = 'item',
	depth = 0,
	generateHeadingIds = true,
): JSONContent | null => {
	/** Internal recursive walker */
	function walk(
		node: JSONContent | null,
		availableData: EditorNode[],
		nodeDepth: number,
		docDepth: number,
	): JSONContent | null {
		if (!node) return null

		// Stop runaway recursion
		if (docDepth > MAX_DEPTH) {
			console.warn(
				`[injectData] Maximum document recursion depth (${MAX_DEPTH}) reached. Skipping deeper injection.`,
				{
					type: node.type,
					nodeDepth,
					docDepth,
					nodeAttrs: node.attrs ?? null,
				},
			)
			return node
		}

		/** -------------------------
		 * Relation block / inline block
		 * -------------------------- */
		if (node.type && RELATION_NODE_TYPES.includes(node.type) && node.attrs?.id) {
			const related = availableData.find((n) => n[primaryKeyField] === node.attrs!.id)

			if (related?.[itemField]) {
				const itemData = deepClone(related[itemField]) as Record<string, unknown>

				// Handle nested docs inside related items
				for (const [key, value] of Object.entries(itemData)) {
					if (isDoc(value)) {
						const nestedData = Array.isArray(itemData.editor_nodes)
							? [...availableData, ...(itemData.editor_nodes as EditorNode[])]
							: availableData

						itemData[key] = injectData(
							nestedData,
							value,
							primaryKeyField,
							itemField,
							docDepth + 1,
							generateHeadingIds,
						)
					}
				}

				node.attrs.data = itemData
			}
		}

		/** -------------------------
		 * Heading slugs
		 * -------------------------- */
		if (node.type === 'heading' && !node.attrs?.id && generateHeadingIds) {
			const text = generateText(node, [
				Document,
				Heading,
				Text,
				Link,
				Bold,
				Italic,
				Strike,
				Code,
			])

			node.attrs = {
				id: slugify(text),
				plainText: text,
				...node.attrs,
			}
		}

		/** -------------------------
		 * Relation marks
		 * -------------------------- */
		if (node.type === 'text' && Array.isArray(node.marks)) {
			node.marks = node.marks.map((mark) => {
				if (mark.type !== 'relation-mark' || !mark.attrs?.id) return mark

				const related = availableData.find((n) => n[primaryKeyField] === mark.attrs!.id)

				if (related?.[itemField]) {
					mark.attrs.data = deepClone(related[itemField])
				}

				return mark
			})
		}

		/** -------------------------
		 * Children
		 * -------------------------- */
		if (Array.isArray(node.content)) {
			// IMPORTANT: propagate the SAME availableData from this level
			node.content = node.content
				.map((child) => walk(child, availableData, nodeDepth + 1, docDepth))
				.filter(Boolean) as JSONContent[]
		}

		return node
	}

	return walk(document ?? null, data, 0, depth)
}
