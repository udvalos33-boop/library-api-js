import type { Request } from "express";
import { AppError } from "../errors.js";

export type Source = "body" | "query" | "params";

export function getValid<T>(req: Request, source: Source = "body"): T {
  const value = req.valid?.[source];
  if (value === undefined) {
    throw new AppError(500, `validate("${source}") route-д алга`);
  }
  return value as T;
}
