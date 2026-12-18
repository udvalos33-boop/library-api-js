import type { Request, Response } from "express";
import type { AuthorQuery, CreateAuthor, UpdateAuthor } from "../schemas/author.js";
import type { IdParams } from "../schemas/book.js";
import { prisma } from "../db.js";
import { conflict, notFound } from "../errors.js";
import { getPaging } from "../paging.js";
import { toPage } from "../utils/page.js";
import { getValid } from "../utils/valid.js";

export async function getAuthors(req: Request, res: Response) {
  const query = getValid<AuthorQuery>(req, "query");
  const { page, limit, skip } = getPaging(query);
  const [data, total] = await Promise.all([
    prisma.author.findMany({
      include: { _count: { select: { books: true } } },
      orderBy: { id: "asc" },
      skip,
      take: limit
    }),
    prisma.author.count()
  ]);
  res.json(toPage(data, total, page, limit));
}

export async function getAuthor(req: Request<{ id: string }>, res: Response) {
  const { id } = getValid<IdParams>(req, "params");
  const author = await prisma.author.findUnique({ where: { id } });
  if (!author) throw notFound("Зохиолч");

  res.json(author);
}

export async function createAuthor(req: Request, res: Response) {
  const body = getValid<CreateAuthor>(req);
  const author = await prisma.author.create({ data: body });
  res.status(201).json(author);
}

export async function updateAuthor(req: Request<{ id: string }>, res: Response) {
  const { id } = getValid<IdParams>(req, "params");
  const body = getValid<UpdateAuthor>(req);
  const author = await prisma.author.update({ where: { id }, data: body });
  res.json(author);
}

export async function getAuthorBooks(req: Request<{ id: string }>, res: Response) {
  const { id } = getValid<IdParams>(req, "params");
  const query = getValid<AuthorQuery>(req, "query");
  const { page, limit, skip } = getPaging(query);

  const author = await prisma.author.findUnique({
    where: { id },
    select: {
      books: { orderBy: { id: "asc" }, skip, take: limit },
      _count: { select: { books: true } }
    }
  });
  if (!author) throw notFound("Зохиолч");

  res.json(toPage(author.books, author._count.books, page, limit));
}

export async function removeAuthor(req: Request<{ id: string }>, res: Response) {
  const { id } = getValid<IdParams>(req, "params");
  const count = await prisma.book.count({ where: { authorId: id } });
  if (count > 0) throw conflict("Номтой зохиолчийг устгахгүй");

  await prisma.author.delete({ where: { id } });
  res.status(204).end();
}
