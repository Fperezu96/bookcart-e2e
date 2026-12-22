import { test, expect } from './support/fixtures';
import { addFromSearch, expectCartItems, formatPrice, openCart, submitAndObserve } from './support/bookcart';

test('adds a book, adjusts its quantity in both directions and removes it', async ({
  page, catalog: { book }, signedIn: { userId },
}) => {
  await addFromSearch(page, book, userId);
  await openCart(page);

  const row = page.getByRole('row').filter({ has: page.getByRole('link', { name: book.title, exact: true }) });
  const quantity = row.getByRole('cell').nth(3);
  const lineTotal = row.getByRole('cell').nth(4);
  const increase = quantity.getByRole('button').filter({ hasText: 'add_circle' });
  const decrease = quantity.getByRole('button').filter({ hasText: 'remove_circle' });
  await expect(quantity.getByText('1', { exact: true })).toBeVisible();
  await expect(lineTotal).toHaveText(formatPrice(book.price));
  await expect(decrease).toBeDisabled();

  const incremented = await submitAndObserve(page, 'POST', `/api/shoppingcart/addToCart/${userId}/${book.bookId}`, () =>
    increase.click());
  await expectCartItems(incremented, [{ bookId: book.bookId, quantity: 2 }]);
  await expect(quantity.getByText('2', { exact: true })).toBeVisible();
  await expect(lineTotal).toHaveText(formatPrice(book.price * 2));

  const itemUrl = `/api/shoppingcart/${userId}/${book.bookId}`;
  const decremented = await submitAndObserve(page, 'PUT', itemUrl, () => decrease.click());
  await expectCartItems(decremented, [{ bookId: book.bookId, quantity: 1 }]);
  await expect(quantity.getByText('1', { exact: true })).toBeVisible();
  await expect(lineTotal).toHaveText(formatPrice(book.price));

  const removed = await submitAndObserve(page, 'DELETE', itemUrl, () =>
    row.getByRole('button').filter({ hasText: /delete/i }).click());
  await expectCartItems(removed, []);
  await expect(row).toHaveCount(0);
  await expect(page.getByText('Your shopping cart is empty.', { exact: true })).toBeVisible();
});
