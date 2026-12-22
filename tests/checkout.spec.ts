import { test, expect } from './support/fixtures';
import { addFromSearch, formatPrice, openCart, submitAndObserve, type CartItem } from './support/bookcart';

type Order = { orderId: string; cartTotal: number; orderDetails: CartItem[] };

test('places a demo order and verifies the matching book in order history', async ({
  page, request, catalog: { book }, signedIn: { userId },
}) => {
  await addFromSearch(page, book, userId);
  await openCart(page);
  await page.getByRole('button', { name: 'CheckOut', exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === '/checkout');
  await expect(page.getByText('Shipping address', { exact: true })).toBeVisible();
  const summary = page.getByRole('row').filter({ has: page.getByRole('cell', { name: book.title, exact: true }) });
  await expect(summary.getByRole('cell').nth(1)).toHaveText('1');
  await expect(summary.getByRole('cell').last()).toHaveText(formatPrice(book.price));

  const shipping = {
    Name: 'BookCart Test Customer',
    'Address Line 1': '100 Demo Street',
    'Address Line 2': 'Test Suite 1',
    Pincode: '560001',
    State: 'Karnataka',
  };
  for (const [placeholder, value] of Object.entries(shipping)) {
    await page.getByPlaceholder(placeholder, { exact: true }).fill(value);
  }
  const placeOrder = page.getByRole('button', { name: 'Place Order', exact: true });
  const submitted = await submitAndObserve(page, 'POST', `/api/checkout/${userId}`, () => placeOrder.click());
  expect(submitted.status()).toBe(200);
  expect(submitted.request().postDataJSON()).toMatchObject({
    cartTotal: book.price,
    orderDetails: [{ book: { bookId: book.bookId }, quantity: 1 }],
  });
  await expect(page).toHaveURL(url => url.pathname === '/myorders');
  await expect(page.getByText('My Orders', { exact: true })).toBeVisible();

  const history = await request.get(`/api/order/${userId}`);
  await expect(history).toBeOK();
  const orders = await history.json() as Order[];
  expect(orders).toHaveLength(1);
  const [order] = orders;
  expect(order.orderId).toEqual(expect.any(String));
  expect(order.cartTotal).toBe(book.price);
  expect(order.orderDetails).toMatchObject([{ book: { bookId: book.bookId, title: book.title }, quantity: 1 }]);
  await page.getByRole('cell', { name: order.orderId, exact: true }).click();
  await expect(page.getByRole('link', { name: book.title, exact: true })).toBeVisible();
  await openCart(page);
  await expect(page.getByText('Your shopping cart is empty.', { exact: true })).toBeVisible();
});
