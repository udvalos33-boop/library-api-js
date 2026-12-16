import { Router } from "express";
import * as c from "../controllers/books.controller.js";
import { validate } from "../middlewares/validate.js";
import {
  createBookSchema, updateBookSchema, listQuerySchema, searchSchema, idParams
} from "../schemas/book.js";

const router = Router();

router.get("/", validate(listQuerySchema, "query"), c.list);
router.get("/search", validate(searchSchema, "query"), c.search);
router.get("/:id", validate(idParams, "params"), c.getOne);
router.post("/", validate(createBookSchema), c.create);
router.patch("/:id", validate(idParams, "params"), validate(updateBookSchema), c.update);
router.delete("/:id", validate(idParams, "params"), c.remove);

export default router;
