import type { EducationalInstitution, Program, Qualification, Schema } from '@schema'

import { QueryFields, readItem } from '@directus/sdk'
import { directus } from './directus-client'
import { getNestedRelationships } from './get-nested-relationship'

/**
 * @fileoverview This code example shows how to fetch an Educational Institution by it's ID,
 * and embed the related programs into the response.
 *
 * This example is part of the documentation you can find at
 * @link https://docs.onderwijsloket.com/guides/directus/advanced-usage#fetching-an-educational-institution-and-its-programs
 */

const ID = 'c23d4070-1c5c-5ec8-a182-8a2e1c313ca9'

/**
 * @note you don't necessarily need to fetch the institutions by its ID, you can also filter by
 * other fields such as slug or name, depending on your use case.
 */

/**
 * Field selection for the query.
 */
const fields: QueryFields<Schema, EducationalInstitution> = [
	/**
	 * Top-level fields:
	 * Include any fields from the educational_institutions collection that you need in your application
	 */
	'id',
	'title',
	'slug',
	'path',
	'date_created',
	'date_updated',

	/**
	 * The tiptap document of Educational Institutions do not contain relational nodes like in Articles.
	 * That means fetching the `description` field will return all relevant data.
	 */
	'description',

	/**
	 * Embed related programs using Directus' nested read functionality.
	 * Programs <> Educational Institutions is a many-to-many relationship, so we need to traverse the
	 * junction table (educational_institutions_programs) to get the related programs.
	 */
	{
		programs: [
			{
				programs_id: [
					/**
					 * Select fields to include from the related programs. If needed, you can even
					 * embed deeper relationships using the same syntax.
					 */
					'id',
					'title',
					'slug',
					'level',
					{
						/**
						 * Embed qualifications related to the program. This is also a many-to-many relationship,
						 * so we need to traverse the junction table (programs_qualifications) to get the related qualifications.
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
		 * We want to make sure we fetch ALL related programs, so we need to set a limit via the `deep` parameter.
		 * By default the query limit is set to 100 (which is sufficient to fetch all programs, but for the sake of
		 * this demo, we will increase it anyway).
		 */
		deep: {
			programs: {
				_limit: -1, // Set to -1 to disable pagination and fetch all related items

				/**
				 * You can optionally set other 'deep parameters' such as _sort or _filter to further customize the query for related items.
				 * For more info @see https://directus.io/docs/guides/connect/query-parameters#deep
				 */
				_filter: {
					// For example, only fetch master level programs
					// Here we need to traverse the junction table as well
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
	// Handle missing institution
	throw new Error('Institution not found')
}

/**
 * Flatten junction tables two levels deep (programs and qualifications)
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
