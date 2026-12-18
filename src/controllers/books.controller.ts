import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import type {
  AuthorBook, CreateBook, IdParams, ListQuery, SearchQuery, UpdateBook
} from "../schemas/book.js";
import { getPaging, getMeta } from "../paging.js";
import { prisma } from "../db.js";

export async function list(req: Request, res: Response) {
  const query = req.valid!.query as ListQuery;
  const where = buildWhere(query);
  const { sort, order } = query;
  const { page, limit, skip } = getPaging(query);
  const [data, total] = await Promise.all([
    prisma.book.findMany({
      where,
      include: { author: true },
      orderBy: [{ [sort]: order }, { id: "asc" }],
      skip,
      take: limit
    }),
    prisma.book.count({ where })
  ]);
  res.json({ data, meta: getMeta(page, limit, total) });
}

function buildWhere(query: ListQuery) {
  const where: Prisma.BookWhereInput = {};
  if (query.authorId !== undefined) where.authorId = query.authorId;
  if (query.available !== undefined) where.isAvailable = query.available === "true";
  if (query.q) where.title = { contains: query.q, mode: "insensitive" };
  if (query.author) {
    where.author = { name: { contains: query.author, mode: "insensitive" } };
  }
  const price: Prisma.IntFilter = {};
  if (query.minPrice !== undefined) price.gte = query.minPrice;
  if (query.maxPrice !== undefined) price.lte = query.maxPrice;
  if (Object.keys(price).length > 0) where.price = price;
  return where;
}

export async function getOne(req: Request<{ id: string }>, res: Response) {
  const { id } = req.valid!.params as IdParams;

  const book = await prisma.book.findUnique({ where: { id } });
  if (!book) return res.status(404).json({ message: "Book not found" });

  res.json(book);
}

export async function create(req: Request, res: Response) {
  const body = req.valid!.body as CreateBook;
  return createBook(body, res);
}

export async function createForAuthor(req: Request<{ id: string }>, res: Response) {
  const valid = req.valid!;
  const body = valid.body as AuthorBook;
  const { id } = valid.params as IdParams;
  return createBook({ ...body, authorId: id }, res);
}

async function createBook(data: CreateBook, res: Response) {
  try {
    const book = await prisma.book.create({ data });
    res.status(201).json(book);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "P2003") {
      return res.status(400).json({ message: "Зохиолч олдсонгүй" });
    }
    throw error;
  }
}

export async function update(req: Request<{ id: string }>, res: Response) {
  const valid = req.valid!;
  const { id } = valid.params as IdParams;
  const body = valid.body as UpdateBook;

  try {
    const book = await prisma.book.update({
      where: { id },
      data: body
    });
    res.json(book);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "P2003") {
      return res.status(400).json({ message: "Зохиолч олдсонгүй", field: "authorId" });
    }
    if (code === "P2025") {
      return res.status(404).json({ message: "Book not found" });
    }
    throw error;
  }
}

export async function remove(req: Request<{ id: string }>, res: Response) {
  const { id } = req.valid!.params as IdParams;

  try {
    await prisma.book.delete({ where: { id } });
    res.status(204).end();
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "P2025") {
      return res.status(404).json({ message: "Book not found" });
    }
    throw error;
  }
}

export async function search(req: Request, res: Response) {
  const { q } = req.valid!.query as SearchQuery;

  // Escape PostgreSQL LIKE wildcards to keep the search a literal substring.
  const keyword = q.replace(/[\\%_]/g, "\\$&");
  const data = await prisma.book.findMany({
    where: { title: { contains: keyword, mode: "insensitive" } },
    orderBy: { id: "asc" }
  });
  res.json({ count: data.length, data });
}
