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
	// Implement your logic to retrieve the user token, e.g., from cookies or local storage
	return 'anonymous'
}
/**
 * Initialize the Algolia Lite client.
 *
 * For all customization options, see:
 * @see https://www.algolia.com/doc/libraries/sdk/customize
 */
export const algolia = liteClient(ALGOLIA_APP_ID, ALGOLIA_TOKEN, {
	baseHeaders: {
		/**
		 * OPTIONAL
		 * Set an anonymous user token for tracking purposes.
		 * @see https://www.algolia.com/doc/guides/sending-events/concepts/usertoken
		 */
		'X-Algolia-UserToken': getUserToken(),
	},
	/**
	 * OPTIONAL
	 * Change the default request implementation.
	 * This might be usefull in scenarios where the Algolia client is not
	 * detecting the environment (node/browser) correctly.
	 *
	 * @see https://www.algolia.com/doc/libraries/sdk/v1/customize#change-http-request-methods
	 */
	requester: createFetchRequester(),
	/**
	 * OPTIONAL
	 * Configure caching strategies for requests and responses.
	 * @see https://www.algolia.com/doc/libraries/sdk/caching
	 */
	requestsCache: createFallbackableCache({
		caches: [
			createBrowserLocalStorageCache({ key: 'algolia-requests-cache' }),
			createMemoryCache(),
			createNullCache(), // null cache is a no-op
		],
	}),
	responsesCache: createFallbackableCache({
		caches: [
			createBrowserLocalStorageCache({ key: 'algolia-responses-cache' }),
			createMemoryCache(),
			createNullCache(), //
		],
	}),
})
