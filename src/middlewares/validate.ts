import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";
import { badRequest } from "../errors.js";
import type { Source } from "../utils/valid.js";

export const validate = (schema: ZodTypeAny, source: Source = "body"): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw badRequest(issue.message, issue.path.join("."));
    }
    req.valid = { ...req.valid, [source]: result.data };
    next();
  };
