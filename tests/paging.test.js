import test from "node:test";
import assert from "node:assert/strict";
import { listQuerySchema } from "../dist/schemas/book.js";
import { authorQuerySchema } from "../dist/schemas/author.js";
import { prisma } from "../dist/db.js";
import { list } from "../dist/controllers/books.controller.js";
import { getAuthors } from "../dist/controllers/authors.controller.js";

function stub(t, model, method, fn) {
  const original = model[method];
  model[method] = fn;
  t.after(() => { model[method] = original; });
}

test("Семинар 10 — номын жагсаалт", async (t) => {
  const books = Array.from({ length: 9 }, (_, i) => ({
    id: i + 1, isAvailable: i !== 4 && i !== 8
  }));
  let filter;
  stub(t, prisma.book, "findMany", ({ where, skip, take, orderBy, include }) => {
    filter = where;
    assert.deepEqual(orderBy.at(-1), { id: "asc" });
    assert.equal(include.author, true);
    const rows = books.filter(b => where.isAvailable === undefined || b.isAvailable === where.isAvailable);
    return rows.slice(skip, skip + take);
  });
  stub(t, prisma.book, "count", ({ where }) => {
    assert.equal(where, filter);
    return books.filter(b => where.isAvailable === undefined || b.isAvailable === where.isAvailable).length;
  });

  for (const [query, page, limit, total, size] of [
    [{}, 1, 10, 9, 9],
    [{ limit: "4" }, 1, 4, 9, 4],
    [{ page: "3", limit: "4" }, 3, 4, 9, 1],
    [{ page: "1e30" }, 1, 10, 9, 9],
    [{ available: "false", limit: "1" }, 1, 1, 2, 1],
    [{ page: "4", limit: "3" }, 4, 3, 9, 0]
  ]) {
    await list({ valid: { query: listQuerySchema.parse(query) } }, { json({ data, meta }) {
      const pages = Math.ceil(total / limit);
      assert.deepEqual(meta, { page, limit, total, pages, hasNext: page < pages, hasPrev: page > 1 });
      assert.equal(data.length, size);
      if (query.page === "3") assert.equal(data[0].id, 9);
    } });
  }
});

test("Семинар 10 — зохиолчоор шүүж, үнээр буурахаар эрэмбэлэх", async (t) => {
  const query = { author: "болд", sort: "price", order: "desc", page: "1", limit: "2" };
  const filter = { author: { name: { contains: "болд", mode: "insensitive" } } };
  stub(t, prisma.book, "findMany", ({ where, orderBy, skip, take }) => {
    assert.deepEqual(where, filter);
    assert.deepEqual(orderBy, [{ price: "desc" }, { id: "asc" }]);
    assert.equal(skip, 0);
    assert.equal(take, 2);
    return [{ title: "Node Streams" }, { title: "Express Security" }];
  });
  stub(t, prisma.book, "count", ({ where }) => {
    assert.deepEqual(where, filter);
    return 3;
  });
  let result;
  await list({ valid: { query: listQuerySchema.parse(query) } }, { json(body) { result = body; } });
  assert.equal(result.data.length, 2);
  assert.deepEqual(result.meta, { page: 1, limit: 2, total: 3, pages: 2, hasNext: true, hasPrev: false });
});

test("Семинар 10 — зохиолчийн хоёр дахь хуудас", async (t) => {
  stub(t, prisma.author, "findMany", ({ skip, take, orderBy }) => {
    assert.equal(skip, 2);
    assert.equal(take, 2);
    assert.deepEqual(orderBy, { id: "asc" });
    return [{ id: 3 }];
  });
  stub(t, prisma.author, "count", () => 3);
  await getAuthors({ valid: { query: authorQuerySchema.parse({ page: "2", limit: "2" }) } }, { json({ data, meta }) {
    assert.deepEqual(data, [{ id: 3 }]);
    assert.deepEqual(meta, { page: 2, limit: 2, total: 3, pages: 2, hasNext: false, hasPrev: true });
  } });
});
