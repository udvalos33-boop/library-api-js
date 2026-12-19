import type { Role } from "@prisma/client";
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config.js";
import { forbidden, unauthorized } from "../errors.js";

export const auth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw unauthorized();

  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    if (typeof payload === "string" || !payload.sub) throw unauthorized();
    req.user = { id: Number(payload.sub), role: payload.role };
  } catch {
    throw unauthorized();
  }
  next();
};

export const requireRole = (role: Role): RequestHandler =>
  (req, res, next) => {
    if (!req.user) throw unauthorized();
    if (req.user.role !== role) throw forbidden();
    next();
  };
