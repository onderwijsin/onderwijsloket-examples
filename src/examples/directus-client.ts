import dotenv from 'dotenv'
import { createDirectus, rest, staticToken } from '@directus/sdk'
import type { Schema } from '@schema'

dotenv.config()

const DIRECTUS_BASE_URL = process.env.DIRECTUS_URL ?? 'https://content.onderwijsloket.com'

const DIRECTUS_TOKEN = process.env.DIRECTUS_TOKEN ?? '<your-api-token>'

/**
 * Initialize the Directus client.
 *
 * Environment variables:
 *
 * - DIRECTUS_URL: Base URL of the Directus instance
 * - DIRECTUS_TOKEN: API token used for authentication
 *
 * Replace `<your-api-token>` with a valid token or configure
 * the `DIRECTUS_TOKEN` environment variable.
 */
export const directus = createDirectus<Schema>(DIRECTUS_BASE_URL)
	.with(staticToken(DIRECTUS_TOKEN))
	.with(rest())
