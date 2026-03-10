// Import the helper used to read items from a collection
import { readItems } from '@directus/sdk'

// Import a pre-configured Directus client instance
import { directus } from './directus-client'

/**
 * @fileoverview
 * Demonstrates how to fetch FAQ items filtered by specific sectors and topics.
 *
 * This example is part of the documentation:
 * https://docs.onderwijsloket.com/guides/directus/advanced-usage#fetching-filtered-faqs
 */

const data = await directus.request(
	readItems('faqs', {
		// Return only the fields required for the FAQ section
		fields: [
			'id', // Unique identifier of the FAQ item
			'question', // FAQ question text
			'answer', // FAQ answer content
		],

		// Apply filters to narrow down the results
		filter: {
			// Match FAQs linked to either primary OR secondary education sectors
			_or: [
				{
					sectors: {
						sectors_id: {
							title: {
								// Case-insensitive match for "primair onderwijs"
								_icontains: 'primair onderwijs',
							},
						},
					},
				},
				{
					sectors: {
						sectors_id: {
							title: {
								// Case-insensitive match for "voortgezet onderwijs"
								_icontains: 'voortgezet onderwijs',
							},
						},
					},
				},
			],

			// Additionally require the FAQ to be linked to a topic
			// where the topic name contains "salaris" (case-insensitive)
			topics: {
				topics_id: {
					name: {
						_icontains: 'salaris',
					},
				},
			},
		},
	}),
)

// Log the filtered FAQ results
console.log(JSON.stringify(data, null, 2))
