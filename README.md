# kaitlyndiuro.github.io

My resume website: **[kaitlyndiuro.github.io](https://kaitlyndiuro.github.io/)**

A single-page site built with React, TypeScript and Vite, hosted on GitHub Pages. React is the only runtime dependency.

## Highlights

- **Accessibility:** semantic landmarks, a skip link, visible focus states, managed dialog focus, and support for reduced-motion preferences.
- **Privacy-conscious analytics:** Microsoft Clarity loads only after every check passes, and any failure leaves it off.
- **Responsive and printable:** layouts from small phones to desktop, plus a print stylesheet.
- **Tested before every deploy:** pull requests are linted and run the full suite, and any failure stops the release.

## How analytics work

Before loading Clarity, the site checks that:

1. The browser isn't sending a [Global Privacy Control](https://globalprivacycontrol.org/) signal.
2. The visitor hasn't opted out in the Privacy & Analytics dialog.
3. The URL has no query string or unrecognized fragment, so unexpected data is never recorded.
4. A small Cloudflare Worker confirms that the visitor is in the United States. It returns only a yes or no.

Opting out takes effect immediately, clears Clarity's cookies and is remembered on that browser.

## Project structure

| Path                                                  | Contents                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------- |
| `src/main.tsx`                                        | Page layout and sections                                      |
| `src/copy.ts`, `src/resume.ts`, `src/testimonials.ts` | Site content, kept separate from components                   |
| `src/TestimonialCarousel.tsx`                         | Testimonial carousel with button and swipe navigation         |
| `src/PrivacyPreferences.tsx`                          | Privacy dialog                                                |
| `src/analytics.ts`                                    | Analytics eligibility, consent and events                     |
| `analytics/worker.mjs`                                | Cloudflare Worker for the location check, deployed separately |
| `public/`                                             | Resume PDF and portrait                                       |

## Development

Requires Node.js 22.18 or later in the 22.x line.

```sh
npm ci
npm run dev          # local development server
npm run lint         # ESLint and Prettier checks
npm run format       # apply Prettier formatting
npm test             # lint, type-check, build and run all tests
npm run test:visual  # compare full-page screenshots at five widths
```

Component tests use React Testing Library and Jest. The analytics logic, Worker and build output are tested with Node's built-in test runner.

Playwright compares full-page screenshots on every pull request. The baselines are made on GitHub's Linux runners, so local results can differ slightly. To accept an intended visual change, add the `update-visual-baselines` label to the pull request.

## Deployment

Merging to `main` runs the same checks and publishes `dist` to GitHub Pages through [GitHub Actions](.github/workflows/deploy.yml).
