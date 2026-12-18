import { z } from "zod";

const title = z.string().trim().min(1, "title хоосон байна");
const price = z.number({
  required_error: "price заавал",
  invalid_type_error: "price тоо байх ёстой"
}).int("price бүхэл тоо байх ёстой").positive("price эерэг байх ёстой").max(2147483647);
const authorId = z.number().int().positive().max(2147483647);

export const createBookSchema = z.object({ title, price, authorId }).strict();
export const updateBookSchema = createBookSchema.partial();
export const authorBookSchema = z.object({ title, price, authorId: authorId.optional() }).strict();

export const idParams = z.object({
  id: z.coerce.number().int().positive().max(2147483647)
});

export const paging = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
};

export const searchSchema = z.object({ ...paging, q: z.string().trim().default("") });

export const listQuerySchema = z.object({
  ...paging,
  sort: z.enum(["title", "price", "createdAt"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  q: z.string().trim().optional(),
  authorId: z.coerce.number().int().positive().max(2147483647).optional(),
  available: z.enum(["true", "false"]).optional(),
  author: z.string().trim().optional(),
  minPrice: z.coerce.number().int().min(0).max(2147483647).optional(),
  maxPrice: z.coerce.number().int().min(0).max(2147483647).optional()
});

export type CreateBook = z.infer<typeof createBookSchema>;
export type UpdateBook = z.infer<typeof updateBookSchema>;
export type AuthorBook = z.infer<typeof authorBookSchema>;
export type IdParams = z.infer<typeof idParams>;
export type SearchQuery = z.infer<typeof searchSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;
