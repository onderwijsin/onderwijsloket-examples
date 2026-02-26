/**
 * Helper to extract nested relational data from responses by flattening junction tables.
 * Removes the `<key>_id` junction object from the output.
 *
 * @template T - The flattened relational object type
 * @param item - The main item containing relational fields with nested `<key>_id` objects
 * @param config - Configuration object specifying the key of the relational field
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

			// If there's no nested object, return rel as-is.
			if (nested === null || typeof nested !== 'object' || Array.isArray(nested)) {
				return relRecord as T
			}

			// Drop the junction field and merge in its properties.
			// Goodbye junction, you won't be missed. 😈
			const { [idKey]: _junction, ...rest } = relRecord

			return { ...rest, ...(nested as Record<string, unknown>) } as T
		})
		.filter((v): v is T => v !== null)
}
