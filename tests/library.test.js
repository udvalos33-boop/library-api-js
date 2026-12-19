import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

// Жинхэнэ HTTP хүсэлтээр middleware, route, controller-ийг хамтад нь шалгана.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

test("Library API — нэвтрэлт, эрх, зохиолч, ном", {
  skip: !testDatabaseUrl && "Set TEST_DATABASE_URL to a migrated and seeded test database"
}, async (t) => {
  const child = spawn(process.execPath, ["dist/app.js"], {
    env: { ...process.env, PORT: "0", DATABASE_URL: testDatabaseUrl, JWT_SECRET: randomBytes(32).toString("hex") },
    stdio: ["ignore", "pipe", "pipe"]
  });
  t.after(async () => {
    if (child.exitCode === null) {
      const exited = once(child, "exit");
      child.kill();
      await exited;
    }
  });
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Server startup timed out")), 5000);
    child.once("error", (error) => { clearTimeout(timer); reject(error); });
    child.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Server exited: ${code}`)); });
    child.stdout.on("data", (chunk) => {
      const match = String(chunk).match(/Server running on port (\d+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
  });
  const send = (path, options = {}, token) => fetch(`http://127.0.0.1:${port}${path}`, {
    ...options,
    headers: { ...options.headers, ...(token && { Authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(3000)
  });
  const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const db = new PrismaClient({ datasourceUrl: testDatabaseUrl });
  const userIds = [];
  t.after(async () => {
    try {
      await db.user.deleteMany({ where: { id: { in: userIds } } });
    } finally {
      await db.$disconnect();
    }
  });

  const register = async (name) => {
    const email = `${name}-${randomBytes(8).toString("hex")}@ufe.mn`;
    const password = randomBytes(16).toString("hex");
    const res = await send("/auth/register", json("POST", { name, email, password }));
    assert.equal(res.status, 201);
    const user = await res.json();
    userIds.push(user.id);
    assert.deepEqual(user, { id: user.id, email, name });
    return { user, credentials: { email, password } };
  };
  const login = async (credentials) => {
    const res = await send("/auth/login", json("POST", credentials));
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.deepEqual(Object.keys(data), ["token"]);
    assert.equal(typeof data.token, "string");
    return data.token;
  };

  const { user, credentials } = await register("user");
  const userToken = await login(credentials);
  const admin = await register("admin");
  await db.user.update({ where: { id: admin.user.id }, data: { role: "ADMIN" } });
  const adminToken = await login(admin.credentials);

  await t.test("Семинар 15 — бүртгэл, нэвтрэлт, хэрэглэгчийн мэдээлэл", async () => {
    const saved = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.match(saved.passwordHash, /^\$2b\$10\$/);
    assert.ok(await bcrypt.compare(credentials.password, saved.passwordHash));
    const body = { ...credentials, name: user.name };
    const post = (data) => send("/auth/register", json("POST", data));
    assert.equal((await post({ ...body, email: user.email.toUpperCase() })).status, 409);
    assert.equal((await post({ ...body, role: "ADMIN" })).status, 400);
    assert.equal((await post({ ...body, password: "short" })).status, 400);

    for (const input of [{ ...credentials, password: "wrong" }, { ...credentials, email: "missing-" + user.email }]) {
      const res = await send("/auth/login", json("POST", input));
      assert.equal(res.status, 401);
      assert.deepEqual(await res.json(), { message: "Имэйл эсвэл нууц үг буруу" });
    }
    assert.equal((await send("/auth/me")).status, 401);
    assert.equal((await send("/auth/me", {}, "invalid")).status, 401);
    const me = await send("/auth/me", {}, userToken);
    assert.equal(me.status, 200);
    assert.deepEqual(await me.json(), { ...user, role: "USER" });
  });

  await t.test("Семинар 15 — нэвтрээгүй бол 401, устгах эрхгүй бол 403", async () => {
    for (const path of ["/books", "/authors", "/authors/1/books"]) {
      assert.equal((await send(path, json("POST", {}))).status, 401);
    }
    for (const path of ["/books/1", "/authors/1"]) {
      assert.equal((await send(path, json("PATCH", {}))).status, 401);
      assert.equal((await send(path, { method: "DELETE" })).status, 401);
      assert.equal((await send(path, { method: "DELETE" }, userToken)).status, 403);
    }
  });

  const request = (path, options = {}) => {
    if (options.method === "DELETE") return send(path, options, adminToken);
    if (options.method === "POST" || options.method === "PATCH") return send(path, options, userToken);
    return send(path, options);
  };
  let createdId;
  await t.test("1. GET /books -> 200", async () => {
    const res = await request("/books");
    assert.equal(res.status, 200);
    const { data, meta } = await res.json();
    assert.equal(meta.total, 9);
    assert.equal(data.length, 9);
    assert.deepEqual(data.filter((book) => book.id <= 3).sort((a, b) => a.id - b.id)
      .map((book) => book.author.name), ["Бат", "Бат", "Сараа"]);
  });
  await t.test("2. GET /books/1 -> 200; numeric ID conversion", async () => {
    const res = await request("/books/1");
    assert.equal(res.status, 200);
    assert.equal((await res.json()).title, "Node.js Basics");
  });
  await t.test("3. GET /books/search?q=node -> 200; before /:id", async () => {
    const res = await request("/books/search?q=node");
    assert.equal(res.status, 200);
    const { data, meta } = await res.json();
    assert.equal(meta.total, 3);
    assert.deepEqual(data.map((book) => book.title), ["Node.js Basics", "Node.js Testing", "Node Streams"]);
    const upper = await request("/books/search?q=NODE");
    assert.equal((await upper.json()).meta.total, 3);
    const empty = await request("/books/search?q=missing");
    const page = await empty.json();
    assert.equal(page.meta.total, 0);
    assert.deepEqual(page.data, []);
  });
  await t.test("Семинар 14 — алдаа ба хуудаслалт", async () => {
    const missing = await request("/books/999");
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { message: "Ном олдсонгүй" });

    const books = await request("/books?page=2&limit=5");
    assert.equal(books.status, 200);
    const { data, meta } = await books.json();
    assert.equal(data.length, 4);
    assert.deepEqual(meta, { page: 2, limit: 5, total: 9, pages: 2, hasNext: false, hasPrev: true });

    const book = { title: "Node", price: 5000, authorId: 1 };
    const price = await request("/books", json("POST", { ...book, price: "abc" }));
    assert.equal(price.status, 400);
    assert.equal((await price.json()).field, "price");

    const author = await request("/books", json("POST", { ...book, authorId: 999 }));
    assert.equal(author.status, 400);
    assert.equal((await author.json()).field, "authorId");

    const patch = await request("/books/999", json("PATCH", { price: 5000 }));
    assert.equal(patch.status, 404);
    assert.deepEqual(await patch.json(), { message: "Олдсонгүй" });

    const remove = await request("/authors/1", { method: "DELETE" });
    assert.equal(remove.status, 409);
    assert.deepEqual(await remove.json(), { message: "Номтой зохиолчийг устгахгүй" });
  });
  await t.test("4. POST /books with an existing author -> 201", async () => {
    const res = await request("/books", json("POST", { title: "Go", price: 25000, authorId: 2 }));
    assert.equal(res.status, 201);
    const book = await res.json();
    createdId = book.id;
    assert.equal(book.title, "Go");
    assert.equal(book.isAvailable, true);
    assert.equal(book.authorId, 2);
  });
  await t.test("Author routes and foreign key errors", async () => {
    const authors = await request("/authors");
    assert.equal(authors.status, 200);
    assert.deepEqual((await authors.json()).data.map(({ name, _count }) => [name, _count.books]), [
      ["Бат", 3], ["Сараа", 4], ["Болд", 3]
    ]);

    const author = await request("/authors/1");
    assert.equal(author.status, 200);
    assert.equal((await author.json()).name, "Бат");

    const books = await request("/authors/1/books");
    assert.equal(books.status, 200);
    assert.deepEqual((await books.json()).data.map((book) => book.title), [
      "Node.js Basics", "Express in Action", "Node.js Testing"
    ]);

    assert.equal((await request("/authors/99/books")).status, 404);

    const badBook = await request("/books", json("POST", {
      title: "Missing author", price: 25000, authorId: 99
    }));
    assert.equal(badBook.status, 400);
    assert.deepEqual(await badBook.json(), { message: "Зохиолч олдсонгүй", field: "authorId" });

    const duplicate = await request("/authors", json("POST", {
      name: "Бат", email: "bat@mail.mn"
    }));
    assert.equal(duplicate.status, 409);

    const created = await request("/authors", json("POST", {
      name: "Дорж", email: "dorj@example.com"
    }));
    assert.equal(created.status, 201);
    const { id } = await created.json();
    const empty = await request(`/authors/${id}/books`);
    assert.equal(empty.status, 200);
    const page = await empty.json();
    assert.deepEqual(page.data, []);
    assert.equal(page.meta.total, 0);

    const nested = await request(`/authors/${id}/books`, json("POST", {
      title: "Nested book", price: 9000, authorId: 1
    }));
    assert.equal(nested.status, 201);
    const nestedBook = await nested.json();
    assert.equal(nestedBook.authorId, id);
    assert.equal((await request("/authors/99/books", json("POST", {
      title: "Missing author", price: 9000
    }))).status, 400);

    const deleteAuthor = () => request(`/authors/${id}`, { method: "DELETE" });
    assert.equal((await deleteAuthor()).status, 409);
    assert.equal((await request(`/books/${nestedBook.id}`, { method: "DELETE" })).status, 204);
    assert.equal((await deleteAuthor()).status, 204);
    assert.equal((await deleteAuthor()).status, 404);
  });
  await t.test("5. POST /books {} -> 400; return prevents insertion", async () => {
    const before = await (await request("/books")).json();
    const res = await request("/books", json("POST", {}));
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { message: "Required", field: "title" });
    const after = await (await request("/books")).json();
    assert.equal(after.meta.total, before.meta.total);
  });
  await t.test("6. GET /unknown -> 404", async () => {
    const res = await request("/unknown");
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { message: "Route not found" });
  });
  await t.test("Seminar 3 PATCH and DELETE still work", async () => {
    const patched = await request(`/books/${createdId}`, json("PATCH", { price: 99000 }));
    assert.equal(patched.status, 200);
    assert.equal((await patched.json()).price, 99000);
    const removed = await request(`/books/${createdId}`, { method: "DELETE" });
    assert.equal(removed.status, 204);
    assert.equal(await removed.text(), "");
    const missing = await request(`/books/${createdId}`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { message: "Ном олдсонгүй" });
    assert.equal((await request(`/books/${createdId}`, { method: "DELETE" })).status, 404);
  });
  await t.test("Malformed JSON -> 400; server continues responding", async () => {
    const res = await request("/books", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" });
    assert.equal(res.status, 400);
    assert.equal((await request("/books")).status, 200);
  });
});
