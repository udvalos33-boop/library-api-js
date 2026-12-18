import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";

type Source = "body" | "query" | "params";

export const validate = (schema: ZodTypeAny, source: Source = "body"): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issue = result.error.issues[0];
      res.status(400).json({
        message: issue.message,
        field: issue.path.join(".")
      });
      return;
    }
    req.valid = { ...req.valid, [source]: result.data };
    next();
  };
