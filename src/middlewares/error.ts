import type { Request, Response, NextFunction } from "express";

export function notFound(req: Request, res: Response) {
  res.status(404).json({
    message: "Route not found",
    path: req.originalUrl
  });
}

export function errorHandler(
  error: { status?: number; message?: string },
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  const status = error.status === 400 ? 400 : 500;

  res.status(status).json({
    message:
      status === 400
        ? error.message ?? "Invalid request"
        : "Internal server error"
  });
}
