import { Prisma } from "@prisma/client";

export class AppError extends Error {
  status: number;
  field?: string;

  constructor(status: number, message: string, field?: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.field = field;
  }
}

export const notFound = (name: string) =>
  new AppError(404, `${name} олдсонгүй`);

export const badRequest = (message: string, field?: string) =>
  new AppError(400, message, field);

export const conflict = (message: string) =>
  new AppError(409, message);

export const unauthorized = (message = "Нэвтрэх шаардлагатай") =>
  new AppError(401, message);

export const forbidden = (message = "Эрхгүй") =>
  new AppError(403, message);

export function isPrismaError(err: unknown, code: string) {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}
