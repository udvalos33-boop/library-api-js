import type { ListQuery } from "./schemas/book.js";

export function getPaging(query: Pick<ListQuery, "page" | "limit">) {
  const page = Number.isSafeInteger(query.page) ? Math.max(1, query.page) : 1;
  const limit = Math.min(50, Math.max(1, query.limit || 10));
  return { page, limit, skip: (page - 1) * limit };
}

export function getMeta(page: number, limit: number, total: number) {
  const pages = Math.ceil(total / limit);
  return { page, limit, total, pages, hasNext: page < pages, hasPrev: page > 1 };
}
