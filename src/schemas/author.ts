import { z } from "zod";
import { paging } from "./book.js";

export const authorQuerySchema = z.object(paging);

export const createAuthorSchema = z.object({
  name: z.string().trim().min(1, "name хоосон байна"),
  email: z.string().trim().email("email буруу байна")
}).strict();

export const updateAuthorSchema = createAuthorSchema.partial();

export type AuthorQuery = z.infer<typeof authorQuerySchema>;
export type CreateAuthor = z.infer<typeof createAuthorSchema>;
export type UpdateAuthor = z.infer<typeof updateAuthorSchema>;
