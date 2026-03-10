/**
 * Helper to extract nested relational data from Directus responses
 * by flattening many-to-many junction tables.
 *
 * This removes the `<key>_id` junction object and merges its properties
 * into the parent object.
 *
 * @template T - The flattened relational object type
 * @param item - The parent item containing relational fields with nested `<key>_id` objects
 * @param config - Configuration object specifying the relational field key
 * @returns An array of flattened relational objects
 *
 * @example
 * getNestedRelationships(item, { key: "qualifications" })
 * // [{ id: "...", name: "...", path: "..." }, ...]
 */
export function getNestedRelationships<T>(item: unknown, config: { key: string }): T[] {
	const record = (item ?? {}) as Record<string, unknown>
	const relation = record[config.key]

	if (!Array.isArray(relation)) return []

	const idKey = `${config.key}_id`

	return relation
		.map((rel): T | null => {
			if (rel === null || typeof rel !== 'object') return null

			const relRecord = rel as Record<string, unknown>
			const nested = relRecord[idKey]

			// If there is no nested object, return the relation as-is.
			if (nested === null || typeof nested !== 'object' || Array.isArray(nested)) {
				return relRecord as T
			}

			// Remove the junction field and merge its properties.
			// Goodbye, junction table — you won't be missed. 😈
			const { [idKey]: _junction, ...rest } = relRecord

			return { ...rest, ...(nested as Record<string, unknown>) } as T
		})
		.filter((v): v is T => v !== null)
}
