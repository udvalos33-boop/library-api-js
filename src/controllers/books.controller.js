import { getPaging, getMeta } from "../paging.js";
import { prisma } from "../db.js";

export async function list(req, res) {
  const where = buildWhere(req.valid.query);
  const { sort, order } = req.valid.query;
  const { page, limit, skip } = getPaging(req.valid.query);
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

function buildWhere(query) {
  const where = {};
  if (query.authorId !== undefined) where.authorId = query.authorId;
  if (query.available !== undefined) where.isAvailable = query.available === "true";
  if (query.q) where.title = { contains: query.q, mode: "insensitive" };
  if (query.author) {
    where.author = { name: { contains: query.author, mode: "insensitive" } };
  }
  const price = {};
  if (query.minPrice !== undefined) price.gte = query.minPrice;
  if (query.maxPrice !== undefined) price.lte = query.maxPrice;
  if (Object.keys(price).length > 0) where.price = price;
  return where;
}

export async function getOne(req, res) {
  const { id } = req.valid.params;

  const book = await prisma.book.findUnique({ where: { id } });
  if (!book) return res.status(404).json({ message: "Book not found" });

  res.json(book);
}

export async function create(req, res) {
  return createBook(req.valid.body, res);
}

export async function createForAuthor(req, res) {
  return createBook({ ...req.valid.body, authorId: req.valid.params.id }, res);
}

async function createBook(data, res) {
  try {
    const book = await prisma.book.create({ data });
    res.status(201).json(book);
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(400).json({ message: "Зохиолч олдсонгүй" });
    }
    throw error;
  }
}

export async function update(req, res) {
  const { id } = req.valid.params;

  try {
    const book = await prisma.book.update({
      where: { id },
      data: req.valid.body
    });
    res.json(book);
  } catch (error) {
    if (error.code === "P2003") {
      return res.status(400).json({ message: "Зохиолч олдсонгүй", field: "authorId" });
    }
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Book not found" });
    }
    throw error;
  }
}

export async function remove(req, res) {
  const { id } = req.valid.params;

  try {
    await prisma.book.delete({ where: { id } });
    res.status(204).end();
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Book not found" });
    }
    throw error;
  }
}

export async function search(req, res) {
  const { q } = req.valid.query;

  // Escape PostgreSQL LIKE wildcards to keep the search a literal substring.
  const keyword = q.replace(/[\\%_]/g, "\\$&");
  const data = await prisma.book.findMany({
    where: { title: { contains: keyword, mode: "insensitive" } },
    orderBy: { id: "asc" }
  });
  res.json({ count: data.length, data });
}
