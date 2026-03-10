import dotenv from 'dotenv'
import { liteClient } from 'algoliasearch/lite'
import { createFetchRequester } from '@algolia/requester-fetch'
import {
	createNullCache,
	createBrowserLocalStorageCache,
	createMemoryCache,
	createFallbackableCache,
} from '@algolia/client-common'

dotenv.config()

const ALGOLIA_APP_ID = process.env.ALGOLIA_APP_ID!
const ALGOLIA_TOKEN = process.env.ALGOLIA_TOKEN!

function getUserToken(): string {
	// Implement your logic to retrieve the user token,
	// for example from cookies or local storage.
	return 'anonymous'
}

/**
 * Initialize the Algolia Lite client.
 *
 * For all customization options, see:
 * https://www.algolia.com/doc/libraries/sdk/customize
 */
export const algolia = liteClient(ALGOLIA_APP_ID, ALGOLIA_TOKEN, {
	baseHeaders: {
		/**
		 * OPTIONAL
		 *
		 * Set a user token for analytics and personalization.
		 *
		 * https://www.algolia.com/doc/guides/sending-events/concepts/usertoken
		 */
		'X-Algolia-UserToken': getUserToken(),
	},

	/**
	 * OPTIONAL
	 *
	 * Override the default request implementation.
	 *
	 * This can be useful in environments where the Algolia client
	 * does not automatically detect the runtime correctly
	 * (for example Node.js vs browser environments).
	 *
	 * https://www.algolia.com/doc/libraries/sdk/v1/customize#change-http-request-methods
	 */
	requester: createFetchRequester(),

	/**
	 * OPTIONAL
	 *
	 * Configure caching strategies for requests and responses.
	 *
	 * https://www.algolia.com/doc/libraries/sdk/caching
	 */
	requestsCache: createFallbackableCache({
		caches: [
			createBrowserLocalStorageCache({ key: 'algolia-requests-cache' }),
			createMemoryCache(),
			createNullCache(), // No-op cache fallback
		],
	}),

	responsesCache: createFallbackableCache({
		caches: [
			createBrowserLocalStorageCache({ key: 'algolia-responses-cache' }),
			createMemoryCache(),
			createNullCache(), // No-op cache fallback
		],
	}),
})
