import { Router } from "express";
import * as authors from "../controllers/authors.controller.js";
import { createForAuthor } from "../controllers/books.controller.js";
import { validate } from "../middlewares/validate.js";
import { authorBookSchema, idParams } from "../schemas/book.js";
import { authorQuerySchema, createAuthorSchema, updateAuthorSchema } from "../schemas/author.js";

const router = Router();
const checkId = validate(idParams, "params");

router.get("/", validate(authorQuerySchema, "query"), authors.getAuthors);
router.get("/:id", checkId, authors.getAuthor);
router.post("/", validate(createAuthorSchema), authors.createAuthor);
router.patch("/:id", checkId, validate(updateAuthorSchema), authors.updateAuthor);
router.get("/:id/books", checkId, validate(authorQuerySchema, "query"), authors.getAuthorBooks);
router.post("/:id/books", checkId, validate(authorBookSchema), createForAuthor);
router.delete("/:id", checkId, authors.removeAuthor);

export default router;
