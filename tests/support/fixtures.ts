import { test as base, expect } from '@playwright/test';
import { login, newCustomer, type Book, type Customer } from './bookcart';

type BookCartFixtures = {
  customer: Customer;
  signedIn: { userId: number };
  catalog: { book: Book; otherCategoryBook: Book };
};

export const test = base.extend<BookCartFixtures>({
  customer: async ({ request }, use) => {
    const customer = newCustomer();
    const response = await request.post('/api/user/', { data: customer });
    await expect(response).toBeOK();
    await use(customer);
  },
  signedIn: async ({ page, request, customer }, use) => {
    const userId = await login(page, customer);
    const cartUrl = `/api/shoppingcart/${userId}`;
    try {
      const initialCart = await request.get(cartUrl);
      await expect(initialCart).toBeOK();
      expect(await initialCart.json()).toEqual([]);
      await use({ userId });
    } finally {
      // The ID belongs to the synthetic account created for this test.
      const cleanup = await request.delete(cartUrl);
      await expect(cleanup).toBeOK();
    }
  },
  catalog: async ({ request }, use) => {
    const response = await request.get('/api/book');
    await expect(response).toBeOK();
    const books = await response.json() as Book[];
    expect(Array.isArray(books)).toBe(true);
    const usable = books.filter(book =>
      book.title?.trim() && book.category?.trim() && book.price > 0
      && books.filter(item => item.title?.toLowerCase() === book.title.toLowerCase()).length === 1);
    const book = usable[0];
    if (!book) throw new Error('BookCart must contain an available title with a unique name and price.');
    const otherCategoryBook = usable.find(item => item.category.toLowerCase() !== book.category.toLowerCase());
    if (!otherCategoryBook) throw new Error('BookCart must contain uniquely named books in at least two categories.');
    await use({ book, otherCategoryBook });
  },
});

export { expect };
