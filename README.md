# kaitlyndiuro.github.io

My resume website: **[kaitlyndiuro.github.io](https://kaitlyndiuro.github.io/)**

A single-page site built with React, TypeScript and Vite, hosted on GitHub Pages. React is the only runtime dependency.

## Highlights

- **Accessibility:** semantic landmarks, a skip link, visible focus states, managed dialog focus, and support for reduced-motion preferences.
- **Privacy-conscious analytics:** Microsoft Clarity loads only after every check passes, and any failure leaves it off.
- **Responsive and printable:** layouts from small phones to desktop, plus a print stylesheet.
- **Tested before every deploy:** linting, tests and the build must pass before the site is published. Pull requests also get screenshot comparisons.

## How analytics work

Before loading Clarity, the site checks that:

1. The browser isn't sending a [Global Privacy Control](https://globalprivacycontrol.org/) signal.
2. The visitor hasn't opted out in the Privacy & Analytics dialog.
3. The URL has no query string or unrecognized fragment, since those could contain unexpected data.
4. A small Cloudflare Worker confirms that the visitor is in the United States. It returns only a yes or no.

Opting out takes effect immediately and is remembered on that browser. If Clarity has already loaded on the page, the cookies it set on this site are cleared too.

## Project structure

| Path                                                  | Contents                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------- |
| `src/main.tsx`                                        | Page layout and sections                                      |
| `src/copy.ts`, `src/resume.ts`, `src/testimonials.ts` | Most site content, kept separate from components              |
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
npm test             # run the Jest tests
npm run build        # type-check and build the site
npm run test:visual  # compare full-page screenshots at five widths
```

Jest tests the components (with React Testing Library), the analytics logic and the Worker.

Playwright compares full-page screenshots on every pull request. The baselines are made on GitHub's Linux runners, so the tests may fail on other systems even when nothing has changed. To run them locally, first install the browser with `npx playwright install chromium`. To accept an intended visual change, add the `update-visual-baselines` label to the pull request.

## Deployment

Merging to `main` runs lint, tests and the build, then publishes `dist` to GitHub Pages through [GitHub Actions](.github/workflows/deploy.yml). Screenshot tests run only on pull requests.
