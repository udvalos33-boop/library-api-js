export const validate = (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issue = result.error.issues[0];
      return res.status(400).json({
        message: issue.message,
        field: issue.path.join(".")
      });
    }
    req.valid = { ...req.valid, [source]: result.data };
    next();
  };
