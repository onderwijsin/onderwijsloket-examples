import type {
	Author,
	Topic,
	Sector,
	Role,
	Track,
	Qualification,
	Document,
	Source,
	DirectusFile,
} from '@schema'

import type { JSONContent } from '@tiptap/core'
import { readItems } from '@directus/sdk'
import { editorNodeFields } from './editor-nodes'
import { injectData } from './inject-data'
import { directus } from './directus-client'
import { getNestedRelationships } from './get-nested-relationship'

/**
 * @fileoverview This code example shows how to fetch an article by its slug, including its relational data,
 * and inject editor nodes into the body content.
 *
 * This example is part of the documentation you can find at
 * @link https://docs.onderwijsloket.com/guides/directus/advanced-usage#fetching-an-article-by-slug
 */

const SLUG = 'hoe-word-ik-leerkracht-op-een-basisschool'

const data = await directus.request(
	readItems('articles', {
		filter: {
			// Filter results based on slug value
			slug: { _eq: SLUG },
		},
		fields: [
			/**
			 * Top-level article fields
			 */
			'title',
			'id',
			'slug',
			'path',
			'description',
			'summary',
			'body',
			'date_created',
			'date_updated',
			'seo',
			'english',
			{
				/**
				 * Relational data used by the editor
				 * @see https://docs.onderwijsloket.com/guides/misc/content-documents
				 */
				editor_nodes: editorNodeFields,
			},

			/**
			 * Additional relational data
			 */
			{
				authors: [
					{
						authors_id: ['first_name', 'name', 'image', 'job_title'],
					},
				],
			},
			{
				documents: [
					{
						documents_id: [
							'id',
							'title',
							'description',
							{
								asset: ['id', 'filesize', 'type'],
							},
						],
					},
				],
			},
			{
				sources: [
					{
						sources_id: ['id', 'title', 'description', 'url'],
					},
				],
			},
			{
				topics: [
					{
						topics_id: ['id', 'name', 'path'],
					},
				],
			},
			{
				sectors: [
					{
						sectors_id: ['id', 'title', 'slug'],
					},
				],
			},
			{
				roles: [
					{
						roles_id: ['id', 'name', 'path'],
					},
				],
			},
			{
				tracks: [
					{
						tracks_id: ['id', 'name', 'path'],
					},
				],
			},
			{
				qualifications: [
					{
						qualifications_id: ['id', 'name', 'path'],
					},
				],
			},
		],
	}),
)

// Since slug values are unique, we can assume the first item is the correct article.
const item = data[0]

if (!item) {
	// Handle missing article
	throw new Error('Article not found')
}

/**
 * Inject editor nodes into the body content
 * @see https://docs.onderwijsloket.com/guides/misc/content-documents#injecting-relational-data-into-the-json-document
 */
const bodyWithInjectedData = injectData(
	item.editor_nodes,
	// The directus typegen lib JsonValue type is not compatible with tiptap's JSONContent, so we need to cast it here
	item.body as JSONContent,
)

/**
 * Flatten junction tables
 */
const processedItem = {
	...item,
	body: bodyWithInjectedData,
	authors: getNestedRelationships<Partial<Author & { image: string }>>(item, { key: 'authors' }),
	topics: getNestedRelationships<Partial<Topic>>(item, { key: 'topics' }),
	sectors: getNestedRelationships<Partial<Sector>>(item, { key: 'sectors' }),
	roles: getNestedRelationships<Partial<Role>>(item, { key: 'roles' }),
	tracks: getNestedRelationships<Partial<Track>>(item, { key: 'tracks' }),
	qualifications: getNestedRelationships<Partial<Qualification>>(item, { key: 'qualifications' }),
	documents: getNestedRelationships<Document & { asset: Partial<DirectusFile> }>(item, {
		key: 'documents',
	}),
	sources: getNestedRelationships<Partial<Source>>(item, {
		key: 'sources',
	}),
}

console.log(JSON.stringify(processedItem, null, 2))
