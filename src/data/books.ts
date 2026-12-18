type Book = {
  id: number;
  title: string;
  price: number;
  isAvailable: boolean;
};

export const books: Book[] = [
  {
    id: 1,
    title: "JavaScript",
    price: 35000,
    isAvailable: true
  },
  {
    id: 2,
    title: "Node.js",
    price: 45000,
    isAvailable: true
  },
  {
    id: 3,
    title: "React",
    price: 50000,
    isAvailable: false
  }
];

let nextId = 4;

export function findBookById(id: number) {
  return books.find((book) => book.id === id);
}

export function addBook(input: Pick<Book, "title" | "price">) {
  const book = {
    ...input,
    id: nextId++,
    isAvailable: true
  };

  books.push(book);

  return book;
}

export function updateBook(id: number, changes: Partial<Omit<Book, "id">>) {
  const book = findBookById(id);

  if (!book) {
    return null;
  }

  Object.assign(book, changes);

  return book;
}

export function removeBook(id: number) {
  const index = books.findIndex((book) => book.id === id);

  if (index === -1) {
    return false;
  }

  books.splice(index, 1);

  return true;
}
// Семинар 2-ын filter + case-insensitive хайлтыг үргэлжлүүлэв.
export function searchByTitle(keyword: string) {
  return books.filter((book) =>
    book.title.toLowerCase().includes(keyword.toLowerCase())
  );
}
