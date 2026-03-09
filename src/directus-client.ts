import dotenv from 'dotenv'
import { createDirectus, rest, staticToken } from '@directus/sdk'
import type { Schema } from '@schema'

dotenv.config()

const DIRECTUS_BASE_URL = process.env.DIRECTUS_URL ?? 'https://content.onderwijsloket.com'
const DIRECTUS_TOKEN = process.env.DIRECTUS_TOKEN ?? '<my-api-token>'

export const directus = createDirectus<Schema>(DIRECTUS_BASE_URL)
	.with(staticToken(DIRECTUS_TOKEN))
	.with(rest())
