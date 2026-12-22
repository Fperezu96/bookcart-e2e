# BookCart demo · DNS blocker

| Field | Observed |
| --- | --- |
| Date | 2026-12-22 |
| Target | `https://bookcart.azurewebsites.net/` |
| Browser and runner | Chromium, Playwright 1.63.0, Node.js 22.18.0 |
| Static verification | TypeScript check passed and Playwright discovered seven tests in four files |
| Public DNS | Google Public DNS returned status `3` (NXDOMAIN), with no address answers |
| Browser verification | The first case stopped at its initial navigation. Six cases did not run because this command stopped at the first failure. |

## Public DNS response

The relevant fields from the response to the [public A-record lookup](https://dns.google/resolve?name=bookcart.azurewebsites.net&type=A) were:

```json
{
  "Status": 3,
  "Answer": null
}
```

## Playwright output

The local run used the default URL and reported:

```text
Running 7 tests using 1 worker
Testing stopped early after 1 maximum allowed failures.

Error: page.goto: net::ERR_NAME_NOT_RESOLVED at https://bookcart.azurewebsites.net/

1 failed
6 did not run
```

This run confirms a DNS blocker. The application flows await browser verification against a reachable BookCart deployment.

## Reproduce

```sh
npm ci
npx playwright install chromium
npm run typecheck
npm run test:list
npm test -- --max-failures=1
```

The HTML report, trace and JUnit XML are generated locally. The checked-in evidence contains the relevant output without machine-specific paths.
