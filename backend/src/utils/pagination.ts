export function parsePagination(query: Record<string, unknown>, defaultLimit = 12, maxLimit = 100) {
  const page = Math.max(1, Number(query.page || 1) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number(query.limit || defaultLimit) || defaultLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
