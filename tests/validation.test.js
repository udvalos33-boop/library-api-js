import test from "node:test";
import assert from "node:assert/strict";
import { validate } from "../dist/middlewares/validate.js";
import { createBookSchema, updateBookSchema, idParams, listQuerySchema } from "../dist/schemas/book.js";
import { createAuthorSchema, updateAuthorSchema } from "../dist/schemas/author.js";
import { reviewSchema } from "../dist/schemas/review.js";

const book = { title: " Node ", price: 100, authorId: 1 };

for (const [name, schema, source, value, field] of [
  ["Хоосон нэр", createBookSchema, "body", { ...book, title: " " }, "title"],
  ["Текст үнэ", createBookSchema, "body", { ...book, price: "abc" }, "price"],
  ["Сөрөг үнэ", createBookSchema, "body", { ...book, price: -5 }, "price"],
  ["Илүү талбар", createBookSchema, "body", { ...book, id: 5 }, ""],
  ["PATCH буруу үнэ", updateBookSchema, "body", { price: "x" }, "price"],
  ["Буруу id", idParams, "params", { id: "abc" }, "id"],
  ["Хэт их limit", listQuerySchema, "query", { limit: "100" }, "limit"],
  ["Буруу page", listQuerySchema, "query", { page: "abc" }, "page"],
  ["Буруу sort", listQuerySchema, "query", { sort: "other" }, "sort"],
  ["Нэр дутуу", createAuthorSchema, "body", { email: "a@example.com" }, "name"],
  ["Имэйл буруу", updateAuthorSchema, "body", { email: "abc" }, "email"],
  ["Үнэлгээ 6", reviewSchema, "body", { rating: 6 }, "rating"],
  ["Үнэлгээ 0", reviewSchema, "body", { rating: 0 }, "rating"]
]) {
  test(name, () => {
    let result;
    const res = {
      status(code) { assert.equal(code, 400); return this; },
      json(error) { result = error; }
    };
    validate(schema, source)({ [source]: value }, res, assert.fail);
    assert.equal(result.field, field);
    assert.ok(result.message);
  });
}

test("POST /books", () => {
  assert.deepEqual(createBookSchema.parse(book), { ...book, title: "Node" });
});

test("PATCH /books/1", () => {
  const req = { params: { id: "1" }, body: { price: 50000 } };
  validate(idParams, "params")(req, {}, () => {
    validate(updateBookSchema)(req, {}, () => {});
  });
  assert.deepEqual(req.valid, { params: { id: 1 }, body: { price: 50000 } });
});
