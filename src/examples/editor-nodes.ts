// Type helper for field keys in Directus queries
import type { QueryFields } from '@directus/sdk'

// Import Directus schema types
import type {
	Schema, // Full Directus schema

	// Node types
	Button,
	Callout,
	Image,
	Mediaplayer,
	ContentList,
	Mention,
	RelatedContentList,

	// Related item types
	Article,
	Testimonial,
	Video,
	PodcastEpisode,
	PodcastShow,
	Sector,
	Program,
	EducationalInstitution,
	RegionalEducationDesk,
} from '@schema'

/**
 * Fields to fetch for related content items.
 * These are used by both the `Mention` block and the
 * `RelatedContentList` block.
 */

const relatedArticles = [
	'id',
	'title',
	'path',
	'slug',
	'description',
	'date_created',
] satisfies QueryFields<Schema, Article>

const relatedTestimonials = [
	'id',
	'title',
	'path',
	'slug',
	'description',
	'date_created',
	{ profiles: [{ profiles_id: ['image'] }] },
] satisfies QueryFields<Schema, Testimonial>

const relatedVideos = [
	'id',
	'title',
	'path',
	'slug',
	'video',
	'date_created',
] satisfies QueryFields<Schema, Video>

const relatedPodcastEpisodes = [
	'id',
	'title',
	'path',
	'slug',
	'audio',
	'date_created',
	{ show: ['artwork'] },
] satisfies QueryFields<Schema, PodcastEpisode>

const relatedPodcastShow = [
	'id',
	'title',
	'path',
	'slug',
	'tagline',
	'artwork',
	'date_created',
] satisfies QueryFields<Schema, PodcastShow>

const relatedSectors = ['id', 'title', 'slug', 'description', 'date_created'] satisfies QueryFields<
	Schema,
	Sector
>

const relatedPrograms = [
	'id',
	'title',
	'slug',
	'path',
	'date_created',
	{ educational_institutions: [{ educational_institutions_id: ['logo'] }] },
] satisfies QueryFields<Schema, Program>

const relatedEducationalInstitutions = [
	'id',
	'title',
	'slug',
	'path',
	'logo',
	'date_created',
] satisfies QueryFields<Schema, EducationalInstitution>

const relatedRegionalEducationDesks = [
	'id',
	'title',
	'slug',
	'path',
	'logo',
	'date_created',
] satisfies QueryFields<Schema, RegionalEducationDesk>

/**
 * Collections that can be referenced inside a Mention block
 */
const mentionedCollections = {
	articles: relatedArticles,
}

/**
 * Collections supported by the Related Content List block
 */
const relatedContent = {
	articles: relatedArticles,
	testimonials: relatedTestimonials,
	videos: relatedVideos,
	podcast_episodes: relatedPodcastEpisodes,
	podcast_shows: relatedPodcastShow,
	sectors: relatedSectors,
	programs: relatedPrograms,
	educational_institutions: relatedEducationalInstitutions,
	regional_education_desks: relatedRegionalEducationDesks,
}

/**
 * Fields to fetch for different custom editor nodes
 */

const mentions: QueryFields<Schema, Mention> = [
	'id',
	'title',
	{
		item: [
			'id',
			'collection',
			{
				item: mentionedCollections,
			},
		],
	},
]

const buttons: QueryFields<Schema, Button> = [
	'id',
	'label',
	'icon',
	'icon_position',
	'color',
	'size',
	'variant',
	'to',
	'internal',
]

const callouts: QueryFields<Schema, Callout> = [
	'id',
	'title',
	'icon',
	'dismissable',
	'color',
	'actions',
	'variant',
	'description',

	// Callouts can also contain nested editor nodes
	{
		editor_nodes: [
			'id',
			'collection',
			{
				item: {
					mentions,
				},
			},
		],
	},
]

const images: QueryFields<Schema, Image> = [
	'id',
	'alt_text',
	'max_width',
	'full_width',
	{ image: ['id', 'width', 'height'] },
]

const mediaplayers: QueryFields<Schema, Mediaplayer> = [
	'id',
	'title',
	'artist',
	'type',
	'audio',
	'video',
	'artwork',
	'chapters',
	'full_width',
	'max_width',
]

const content_lists: QueryFields<Schema, ContentList> = [
	'id',
	{
		items: ['id', 'title', 'description', 'mediatype', 'image', 'icon', 'internal', 'link'],
	},
]

const related_content_lists: QueryFields<Schema, RelatedContentList> = [
	'id',
	{
		items: [
			'collection',
			{
				item: relatedContent,
			},
		],
	},
]

/**
 * All available custom nodes that can be rendered
 * by the ContentRenderer
 */
const customNodes = {
	buttons,
	callouts,
	images,
	mediaplayers,
	content_lists,
	related_content_lists,
	mentions,
}

/**
 * Fields required to resolve editor nodes and their nested content
 */
export const editorNodeFields = [
	'collection',
	'id',
	{
		item: customNodes,
	},
] as const
