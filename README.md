# BookCart E2E

Standalone Playwright and TypeScript regression suite for the [BookCart demo](https://bookcart.azurewebsites.net/). The workflow and selectors follow the [published BookCart application](https://github.com/AnkitSharma-007/BookCart).

Project brief: [E2E testing for an e-commerce app on roadmap.sh](https://roadmap.sh/projects/e2e-test-ecommerce-app).

## Coverage

| Area | Scenario | Evidence |
| --- | --- | --- |
| Registration | Creates a unique customer through the UI, then signs in | Username availability, registration and login responses, URLs and account label |
| Login | Signs in with a test-owned customer and rejects invalid credentials | Login API, signed-in menu and guest session on rejection |
| Search | Selects the exact title from autocomplete and opens its details | Search query, title link, book API, details URL, title and category |
| Category | Filters the catalog by a category | Category query, matching title visible and unrelated title removed |
| Cart | Adds a book, increases and decreases its quantity, then removes it | Exact cart API state, displayed quantity, line totals and empty-cart message |
| Checkout | Places a demo order and verifies the matching book in order history | Checkout API and payload, order history record and UI, cleared cart |

## Run locally

Use Node.js 22 or later.

```sh
npm ci
npx playwright install chromium
npm run typecheck
npm test
npm run report
```

The default target is `https://bookcart.azurewebsites.net`. Set `BOOKCART_BASE_URL` to run against another authorized installation of the same demo. For example, in PowerShell:

```powershell
$env:BOOKCART_BASE_URL = 'http://localhost:5000'
npm test
```

The optional browser matrix uses Chromium, Firefox and WebKit.

```sh
npx playwright install chromium firefox webkit
npm run test:cross-browser
```

The HTML report is in `playwright-report/index.html`. The JUnit report is in `test-results/junit.xml`. Playwright saves traces and screenshots for failed tests. `npm run test:list` checks test discovery without opening the site.

## Isolation and data

- Each test has a fresh browser context. Tests that need a customer create a unique, synthetic account. The test for registration creates its own account in the UI.
- Catalog fixtures read available books at runtime and use unique titles in two different categories. The suite expects at least two categories with a positively priced book in each.
- Cart and checkout tests clear only the cart owned by their test account in fixture teardown. BookCart exposes demo order creation but the published API has no customer or order deletion endpoint. Test accounts and orders remain in the demo database.
- Checkout uses a fictional shipping address. The published demo records an order through its checkout endpoint and has no payment form. Use a demo or disposable test deployment for the suite.

## Verification status

The specified Azure host returned `NXDOMAIN` in public DNS and Chromium could not navigate to it. The tests were implemented against the published application. A green browser run requires the demo to resolve or an authorized deployment at `BOOKCART_BASE_URL`.

See the [DNS blocker evidence](evidence/dns-block.md) for the checked hostname, Playwright output and reproduction commands.
