import type { EducationalInstitution, Program, Qualification, Schema } from '@schema'

import { QueryFields, readItem } from '@directus/sdk'
import { directus } from './directus-client'
import { getNestedRelationships } from './get-nested-relationship'

/**
 * @fileoverview
 * Demonstrates how to fetch an Educational Institution by its ID
 * and embed related programs in the response.
 *
 * This example is part of the documentation:
 * https://docs.onderwijsloket.com/guides/directus/advanced-usage#fetching-an-educational-institution-and-its-programs
 */

const ID = 'c23d4070-1c5c-5ec8-a182-8a2e1c313ca9'

/**
 * @note
 * You don't necessarily need to fetch institutions by ID.
 * Depending on your use case, you can also filter by other fields
 * such as `slug` or `name`.
 */

/**
 * Field selection for the query
 */
const fields: QueryFields<Schema, EducationalInstitution> = [
	/**
	 * Top-level fields
	 * Include any fields from the `educational_institutions`
	 * collection that your application requires.
	 */
	'id',
	'title',
	'slug',
	'path',
	'date_created',
	'date_updated',

	/**
	 * Educational Institution descriptions use a Tiptap document
	 * but do not contain relational editor nodes like Articles do.
	 *
	 * Fetching the `description` field therefore returns all
	 * required content.
	 */
	'description',

	/**
	 * Embed related programs using Directus nested reads.
	 *
	 * Programs ↔ Educational Institutions is a many-to-many
	 * relationship, so we need to traverse the junction table
	 * (`educational_institutions_programs`) to retrieve
	 * the related programs.
	 */
	{
		programs: [
			{
				programs_id: [
					/**
					 * Fields to include from related programs.
					 * Additional relationships can also be nested here.
					 */
					'id',
					'title',
					'slug',
					'level',
					{
						/**
						 * Embed qualifications related to the program.
						 *
						 * This is also a many-to-many relationship,
						 * requiring traversal of the junction table
						 * (`programs_qualifications`).
						 */
						qualifications: [
							{
								qualifications_id: ['id', 'name', 'description'],
							},
						],
					},
				],
			},
		],
	},
]

const item = await directus.request(
	readItem('educational_institutions', ID, {
		fields,

		/**
		 * Ensure all related programs are fetched by setting
		 * a limit via the `deep` parameter.
		 *
		 * The default limit is 100 (which is usually sufficient),
		 * but we increase it here for demonstration purposes.
		 */
		deep: {
			programs: {
				_limit: -1, // Disable pagination and fetch all related items

				/**
				 * Additional deep parameters such as `_sort` or `_filter`
				 * can be used to further customize the nested query.
				 *
				 * https://directus.io/docs/guides/connect/query-parameters#deep
				 */
				_filter: {
					// Example: only fetch master-level programs
					programs_id: {
						level: {
							_eq: 'master',
						},
					},
				},
			},
		},
	}),
)

if (!item) {
	throw new Error('Institution not found')
}

/**
 * Flatten junction tables two levels deep:
 * - programs
 * - qualifications
 */
const processedItem = {
	...item,
	programs: getNestedRelationships<Partial<Program>>(item, { key: 'programs' }).map(
		(program) => ({
			...program,
			qualifications: getNestedRelationships<Partial<Qualification>>(program, {
				key: 'qualifications',
			}),
		}),
	),
}

console.log(JSON.stringify(processedItem, null, 2))
