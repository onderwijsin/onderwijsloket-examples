import { readMe } from '@directus/sdk'
import { directus } from './directus-client'

/**
 * @fileoverview
 * Your personal Algolia Api Key is stored in your Directus Profile. To retrieve it, you will need your
 * Directus API key for authentication.
 *
 * Your Algolia Api Key is static, meaning you'll only have to fetch it once and can then store it in your
 * application's state or a secure storage solution.
 *
 * Below are two examples of how to fetch the Algolia API key from your Directus profile. The first example uses the
 * Directus SDK, the second example demonstrates how to make a direct HTTP request to the Directus API using fetch.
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

const { data } = (await plainFetch.json()) as { data: { algolia_token: string } }

console.log(JSON.stringify(data, null, 2))
