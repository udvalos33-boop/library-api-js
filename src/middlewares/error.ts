import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError, isPrismaError } from "../errors.js";

export const notFound: RequestHandler = () => {
  throw new AppError(404, "Route not found");
};

export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError && (err.status < 500 || process.env.NODE_ENV !== "production")) {
    res.status(err.status).json({ message: err.message, field: err.field });
    return;
  }

  if (isPrismaError(err, "P2025")) {
    res.status(404).json({ message: "Олдсонгүй" });
    return;
  }
  if (isPrismaError(err, "P2002")) {
    res.status(409).json({ message: "Ийм имэйл бүртгэлтэй байна" });
    return;
  }
  if (isPrismaError(err, "P2003")) {
    res.status(400).json({ message: "Зохиолч олдсонгүй", field: "authorId" });
    return;
  }
  if (err instanceof SyntaxError && "status" in err && err.status === 400) {
    res.status(400).json({ message: "JSON буруу байна" });
    return;
  }

  console.error(err);
  res.status(500).json({ message: "Internal server error" });
};
