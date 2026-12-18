import type { Request, Response } from "express";
import type { AuthorQuery, CreateAuthor, UpdateAuthor } from "../schemas/author.js";
import type { IdParams } from "../schemas/book.js";
import { getPaging, getMeta } from "../paging.js";
import { prisma } from "../db.js";

export async function getAuthors(req: Request, res: Response) {
  const query = req.valid!.query as AuthorQuery;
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
  res.json({ data, meta: getMeta(page, limit, total) });
}

export async function getAuthor(req: Request<{ id: string }>, res: Response) {
  const { id } = req.valid!.params as IdParams;

  const author = await prisma.author.findUnique({ where: { id } });
  if (!author) return res.status(404).json({ message: "Зохиолч олдсонгүй" });

  res.json(author);
}

export async function createAuthor(req: Request, res: Response) {
  const body = req.valid!.body as CreateAuthor;
  try {
    const author = await prisma.author.create({ data: body });
    res.status(201).json(author);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "P2002") {
      return res.status(409).json({ message: "Email already exists" });
    }
    throw error;
  }
}

export async function updateAuthor(req: Request<{ id: string }>, res: Response) {
  const valid = req.valid!;
  const { id } = valid.params as IdParams;
  const body = valid.body as UpdateAuthor;
  try {
    const author = await prisma.author.update({
      where: { id },
      data: body
    });
    res.json(author);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "P2002") {
      return res.status(409).json({ message: "Email already exists" });
    }
    if (code === "P2025") {
      return res.status(404).json({ message: "Зохиолч олдсонгүй" });
    }
    throw error;
  }
}

export async function getAuthorBooks(req: Request<{ id: string }>, res: Response) {
  const { id } = req.valid!.params as IdParams;

  const author = await prisma.author.findUnique({
    where: { id },
    include: { books: { orderBy: { id: "asc" } } }
  });
  if (!author) return res.status(404).json({ message: "Зохиолч олдсонгүй" });

  res.json(author.books);
}

export async function removeAuthor(req: Request<{ id: string }>, res: Response) {
  const { id } = req.valid!.params as IdParams;

  try {
    await prisma.author.delete({ where: { id } });
    res.status(204).end();
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "P2003") {
      return res.status(409).json({ message: "Зохиолч бүртгэлтэй номтой байна" });
    }
    if (code === "P2025") {
      return res.status(404).json({ message: "Зохиолч олдсонгүй" });
    }
    throw error;
  }
}
