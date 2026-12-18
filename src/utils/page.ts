import { getMeta } from "../paging.js";

export type Paginated<T> = {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export function toPage<T>(
  data: T[], total: number, page: number, limit: number
): Paginated<T> {
  return { data, meta: getMeta(page, limit, total) };
}
