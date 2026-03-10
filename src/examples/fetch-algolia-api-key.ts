import { readMe } from '@directus/sdk'
import { directus } from './directus-client'

/**
 * @fileoverview
 * Your personal Algolia API key is stored in your Directus profile.
 * To retrieve it, you must authenticate using your Directus API token.
 *
 * The Algolia API key is static, meaning it only needs to be fetched once.
 * After retrieving it, you can store it in your application's state or
 * another secure storage solution.
 *
 * Below are two examples of how to retrieve the Algolia API key from
 * your Directus profile:
 *
 * 1. Using the Directus SDK
 * 2. Using a direct HTTP request with `fetch`
 */

// Example 1: Using the Directus SDK
const me = await directus.request(
	readMe({
		fields: ['algolia_token'],
	}),
)

console.log(JSON.stringify(me, null, 2))

// Example 2: Using a direct HTTP request with fetch
const url = new URL('/users/me', process.env.DIRECTUS_URL)

url.searchParams.append('fields', 'algolia_token')

const plainFetch = await fetch(url, {
	headers: {
		Authorization: `Bearer ${process.env.DIRECTUS_TOKEN}`,
	},
})

const { data } = (await plainFetch.json()) as {
	data: { algolia_token: string }
}

console.log(JSON.stringify(data, null, 2))
