import type { Role } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: { id: number; role: Role };
      valid?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}
export {};
