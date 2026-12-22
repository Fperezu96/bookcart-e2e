import { test, expect } from './support/fixtures';
import { openTitleSearch, submitAndObserve } from './support/bookcart';

test('finds a book by title and opens its details', async ({ page, catalog: { book } }) => {
  const title = await openTitleSearch(page, book);
  const details = await submitAndObserve(page, 'GET', `/api/book/${book.bookId}`, () => title.click());
  expect(details.status()).toBe(200);
  expect(await details.json()).toMatchObject({ bookId: book.bookId, title: book.title, category: book.category });
  await expect(page).toHaveURL(url => url.pathname === `/books/details/${book.bookId}`);
  await expect(page.getByText('Book Details', { exact: true })).toBeVisible();
  const info = page.getByRole('table').filter({ has: page.getByRole('cell', { name: 'Category', exact: true }) });
  await expect(info.getByRole('cell', { name: book.title, exact: true })).toBeVisible();
  await expect(info.getByRole('cell', { name: book.category, exact: true })).toBeVisible();
});

test('filters the catalog by category', async ({ page, catalog: { book, otherCategoryBook } }) => {
  await page.goto('/');
  const matched = page.getByRole('link', { name: book.title, exact: true });
  const unrelated = page.getByRole('link', { name: otherCategoryBook.title, exact: true });
  await expect(matched).toBeVisible();
  await expect(unrelated).toBeVisible();
  await page.getByText(book.category, { exact: true }).click();
  await expect(page).toHaveURL(url =>
    url.pathname === '/filter' && url.searchParams.get('category') === book.category.toLowerCase());
  await expect(matched).toBeVisible();
  await expect(unrelated).toHaveCount(0);
});
