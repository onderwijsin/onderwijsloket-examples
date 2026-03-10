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
 * @fileoverview
 * Demonstrates how to fetch an article by its slug, including relational data,
 * and inject editor nodes into the body content.
 *
 * This example is part of the documentation:
 * https://docs.onderwijsloket.com/guides/directus/advanced-usage#fetching-an-article-by-slug
 */

const SLUG = 'hoe-word-ik-leerkracht-op-een-basisschool'

const data = await directus.request(
	readItems('articles', {
		filter: {
			// Filter results by slug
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
				 * https://docs.onderwijsloket.com/guides/misc/content-documents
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

// Slug values are unique, so the first item can safely be assumed
// to be the requested article.
const item = data[0]

if (!item) {
	throw new Error('Article not found')
}

/**
 * Inject relational editor node data into the body JSON document.
 *
 * https://docs.onderwijsloket.com/guides/misc/content-documents#injecting-relational-data-into-the-json-document
 */
const bodyWithInjectedData = injectData(
	item.editor_nodes,
	// The Directus typegen library's JsonValue type is not compatible with
	// Tiptap's JSONContent type, so we cast it here.
	item.body as JSONContent,
)

/**
 * Flatten many-to-many junction tables
 */
const processedItem = {
	...item,
	body: bodyWithInjectedData,

	authors: getNestedRelationships<Partial<Author & { image: string }>>(item, {
		key: 'authors',
	}),
	topics: getNestedRelationships<Partial<Topic>>(item, {
		key: 'topics',
	}),
	sectors: getNestedRelationships<Partial<Sector>>(item, {
		key: 'sectors',
	}),
	roles: getNestedRelationships<Partial<Role>>(item, {
		key: 'roles',
	}),
	tracks: getNestedRelationships<Partial<Track>>(item, {
		key: 'tracks',
	}),
	qualifications: getNestedRelationships<Partial<Qualification>>(item, {
		key: 'qualifications',
	}),
	documents: getNestedRelationships<Document & { asset: Partial<DirectusFile> }>(item, {
		key: 'documents',
	}),
	sources: getNestedRelationships<Partial<Source>>(item, {
		key: 'sources',
	}),
}

console.log(JSON.stringify(processedItem, null, 2))
