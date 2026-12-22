import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { expect, type Page, type Response } from '@playwright/test';

export type Book = { bookId: number; title: string; category: string; price: number };
export type CartItem = { book: Book; quantity: number };

export function newCustomer() {
  const suffix = randomUUID().replaceAll('-', '');
  const uppercase = String.fromCharCode(randomInt(65, 91));
  const lowercase = String.fromCharCode(randomInt(97, 123));
  const digit = randomInt(10);
  const password = `${uppercase}${lowercase}${digit}${randomBytes(16).toString('hex')}`;
  return {
    firstName: 'BookCart',
    lastName: 'Test',
    username: `qa${suffix.slice(0, 16)}`,
    password,
    gender: 'Female',
  };
}

export type Customer = ReturnType<typeof newCustomer>;

export async function submitAndObserve(
  page: Page,
  method: string,
  pathname: string,
  action: () => Promise<void>,
): Promise<Response> {
  const expectedUrl = new URL(pathname, page.url());
  const [response] = await Promise.all([
    page.waitForResponse(response => {
      const actualUrl = new URL(response.url());
      return response.request().method() === method
        && actualUrl.origin === expectedUrl.origin
        && actualUrl.pathname.replace(/\/$/, '').toLowerCase() === expectedUrl.pathname.replace(/\/$/, '').toLowerCase();
    }),
    action(),
  ]);
  return response;
}

export async function submitLogin(page: Page, credentials: Pick<Customer, 'username' | 'password'>) {
  await page.goto('/login');
  const form = page.locator('form').filter({ has: page.getByPlaceholder('Username', { exact: true }) });
  await form.getByPlaceholder('Username', { exact: true }).fill(credentials.username);
  await form.getByPlaceholder('Password', { exact: true }).fill(credentials.password);
  return submitAndObserve(page, 'POST', '/api/login', () =>
    form.getByRole('button', { name: 'Login', exact: true }).click());
}

export async function login(page: Page, customer: Customer): Promise<number> {
  const response = await submitLogin(page, customer);
  expect(response.status()).toBe(200);
  const { userDetails } = await response.json() as { userDetails: { username: string; userId: number } };
  expect(userDetails.username).toBe(customer.username);
  expect(userDetails.userId).toBeGreaterThan(0);
  await expect(page).toHaveURL(url => url.pathname === '/');
  await expect(page.locator('mat-toolbar').getByText(customer.username, { exact: true })).toBeVisible();
  return userDetails.userId;
}

export async function openTitleSearch(page: Page, book: Book) {
  await page.goto('/');
  const search = page.getByPlaceholder('Search books or authors');
  await search.fill(book.title);
  await page.getByRole('option', { name: book.title, exact: true }).click();
  await expect(page).toHaveURL(url =>
    url.pathname === '/search' && url.searchParams.get('item') === book.title.toLowerCase());
  const title = page.getByRole('link', { name: book.title, exact: true });
  await expect(title).toBeVisible();
  return title;
}

export async function addFromSearch(page: Page, book: Book, userId: number) {
  const title = await openTitleSearch(page, book);
  const card = page.locator('mat-card').filter({ has: title });
  const added = await submitAndObserve(page, 'POST', `/api/shoppingcart/addToCart/${userId}/${book.bookId}`, () =>
    card.getByRole('button', { name: /add to cart/i }).click());
  await expectCartItems(added, [{ bookId: book.bookId, quantity: 1 }]);
}

export async function openCart(page: Page) {
  await page.locator('mat-toolbar').getByRole('button').filter({ hasText: 'shopping_cart' }).click();
  await expect(page).toHaveURL(url => url.pathname === '/shopping-cart');
  await expect(page.getByText('Shopping cart', { exact: true })).toBeVisible();
}

export async function expectCartItems(response: Response, expected: { bookId: number; quantity: number }[]) {
  expect(response.status()).toBe(200);
  const items = await response.json() as CartItem[];
  expect(items.map(({ book, quantity }) => ({ bookId: book.bookId, quantity }))).toEqual(expected);
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'INR' }).format(price);
}
