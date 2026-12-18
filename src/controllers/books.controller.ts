import type { Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import type {
  AuthorBook, CreateBook, IdParams, ListQuery, SearchQuery, UpdateBook
} from "../schemas/book.js";
import { prisma } from "../db.js";
import { notFound } from "../errors.js";
import { getPaging } from "../paging.js";
import { toPage } from "../utils/page.js";
import { getValid } from "../utils/valid.js";

export async function list(req: Request, res: Response) {
  const query = getValid<ListQuery>(req, "query");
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
  res.json(toPage(data, total, page, limit));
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
  const { id } = getValid<IdParams>(req, "params");
  const book = await prisma.book.findUnique({ where: { id } });
  if (!book) throw notFound("Ном");

  res.json(book);
}

export async function create(req: Request, res: Response) {
  const body = getValid<CreateBook>(req);
  return createBook(body, res);
}

export async function createForAuthor(req: Request<{ id: string }>, res: Response) {
  const { id } = getValid<IdParams>(req, "params");
  const body = getValid<AuthorBook>(req);
  return createBook({ ...body, authorId: id }, res);
}

async function createBook(data: CreateBook, res: Response) {
  const book = await prisma.book.create({ data });
  res.status(201).json(book);
}

export async function update(req: Request<{ id: string }>, res: Response) {
  const { id } = getValid<IdParams>(req, "params");
  const body = getValid<UpdateBook>(req);
  const book = await prisma.book.update({ where: { id }, data: body });
  res.json(book);
}

export async function remove(req: Request<{ id: string }>, res: Response) {
  const { id } = getValid<IdParams>(req, "params");
  await prisma.book.delete({ where: { id } });
  res.status(204).end();
}

export async function search(req: Request, res: Response) {
  const query = getValid<SearchQuery>(req, "query");
  const { page, limit, skip } = getPaging(query);

  // Escape PostgreSQL LIKE wildcards to keep the search a literal substring.
  const keyword = query.q.replace(/[\\%_]/g, "\\$&");
  const where: Prisma.BookWhereInput = {
    title: { contains: keyword, mode: "insensitive" }
  };
  const [data, total] = await Promise.all([
    prisma.book.findMany({ where, orderBy: { id: "asc" }, skip, take: limit }),
    prisma.book.count({ where })
  ]);
  res.json(toPage(data, total, page, limit));
}
