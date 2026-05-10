/** Backend auth payloads use `id`; dashboard code expects `_id`. */
export function normalizeAuthUser(u) {
  if (!u) return null
  const id = u._id ?? u.id
  return { ...u, _id: id, id }
}
