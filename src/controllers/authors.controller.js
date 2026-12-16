import { getPaging, getMeta } from "../paging.js";
import { prisma } from "../db.js";

export async function getAuthors(req, res) {
  const { page, limit, skip } = getPaging(req.valid.query);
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

export async function getAuthor(req, res) {
  const { id } = req.valid.params;

  const author = await prisma.author.findUnique({ where: { id } });
  if (!author) return res.status(404).json({ message: "Зохиолч олдсонгүй" });

  res.json(author);
}

export async function createAuthor(req, res) {
  try {
    const author = await prisma.author.create({
      data: req.valid.body
    });
    res.status(201).json(author);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ message: "Email already exists" });
    }
    throw error;
  }
}

export async function updateAuthor(req, res) {
  const { id } = req.valid.params;
  try {
    const author = await prisma.author.update({
      where: { id },
      data: req.valid.body
    });
    res.json(author);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ message: "Email already exists" });
    }
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Зохиолч олдсонгүй" });
    }
    throw error;
  }
}

export async function getAuthorBooks(req, res) {
  const { id } = req.valid.params;

  const author = await prisma.author.findUnique({
    where: { id },
    include: { books: { orderBy: { id: "asc" } } }
  });
  if (!author) return res.status(404).json({ message: "Зохиолч олдсонгүй" });

  res.json(author.books);
}

export async function removeAuthor(req, res) {
  const { id } = req.valid.params;

  try {
    await prisma.author.delete({ where: { id } });
    res.status(204).end();
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(409).json({ message: "Зохиолч бүртгэлтэй номтой байна" });
    }
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Зохиолч олдсонгүй" });
    }
    throw error;
  }
}
