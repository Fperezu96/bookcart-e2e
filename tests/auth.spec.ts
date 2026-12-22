import { test, expect } from './support/fixtures';
import { login, newCustomer, submitAndObserve, submitLogin } from './support/bookcart';

test('registers a new customer from the sign-in page', async ({ page }) => {
  const customer = newCustomer();
  await page.goto('/');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === '/login');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === '/register');
  await expect(page.getByText('User Registration', { exact: true })).toBeVisible();

  const form = page.locator('form').filter({ has: page.getByPlaceholder('First name', { exact: true }) });
  await form.getByPlaceholder('First name', { exact: true }).fill(customer.firstName);
  await form.getByPlaceholder('Last Name', { exact: true }).fill(customer.lastName);
  const available = await submitAndObserve(page, 'GET', `/api/user/validateUserName/${customer.username}`, () =>
    form.getByPlaceholder('User name', { exact: true }).fill(customer.username));
  expect(available.status()).toBe(200);
  expect(await available.json()).toBe(true);
  await form.getByPlaceholder('Password', { exact: true }).fill(customer.password);
  await form.getByPlaceholder('Confirm Password', { exact: true }).fill(customer.password);
  await form.getByText(customer.gender, { exact: true }).click();
  await expect(form.getByRole('radio', { name: customer.gender, exact: true })).toBeChecked();
  await expect(form).toHaveClass(/\bng-valid\b/);

  const registered = await submitAndObserve(page, 'POST', '/api/user', () =>
    form.getByRole('button', { name: 'Register', exact: true }).click());
  expect(registered.status()).toBe(200);
  await expect(page).toHaveURL(url => url.pathname === '/login');
  await expect(page.getByPlaceholder('Username', { exact: true })).toBeVisible();
  await login(page, customer);
});

test('signs in with an independently registered customer', async ({ page, customer }) => {
  await login(page, customer);
  await page.locator('mat-toolbar').getByText(customer.username, { exact: true }).click();
  await expect(page.getByRole('menuitem', { name: 'My Orders', exact: true })).toBeVisible();
});

test('rejects invalid credentials and keeps the user on sign-in', async ({ page, customer }) => {
  const rejected = await submitLogin(page, { username: customer.username, password: newCustomer().password });
  expect(rejected.status()).toBe(401);
  await expect(page).toHaveURL(url => url.pathname === '/login');
  await expect(page.locator('mat-toolbar').getByRole('button', { name: 'Login', exact: true })).toBeVisible();
});
