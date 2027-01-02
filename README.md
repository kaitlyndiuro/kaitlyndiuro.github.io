# kaitlyndiuro.github.io

My resume website: **[kaitlyndiuro.github.io](https://kaitlyndiuro.github.io/)**

A small site built with React, TypeScript and Vite, hosted on GitHub Pages. React is the only runtime dependency.

## Highlights

- **Accessibility:** semantic landmarks, a skip link, visible focus states, managed dialog focus, and support for reduced-motion preferences.
- **Privacy-conscious analytics:** Microsoft Clarity loads only after every check passes, and any failure leaves it off.
- **Responsive and printable:** layouts from small phones to desktop, plus a print stylesheet.
- **Tested before every deploy:** linting, tests, the build, browser checks (including links and accessibility) and screenshot comparisons must all pass before the site is published.

## How analytics work

Before loading Clarity, the site checks that:

1. The browser isn't sending a [Global Privacy Control](https://globalprivacycontrol.org/) signal.
2. The visitor hasn't opted out in the Privacy & Analytics dialog.
3. The URL has no query string or unrecognized fragment, since those could contain unexpected data.
4. A small Cloudflare Worker confirms that the visitor is in the United States. It returns only a yes or no.

Opting out takes effect immediately, clears the cookies Clarity set on this site and is remembered on that browser.

## Project structure

| Path                                                  | Contents                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------- |
| `src/main.tsx`                                        | Home page layout and sections                                 |
| `playground/index.html`, `src/playground.tsx`         | Playground page                                               |
| `src/projects.ts`                                     | Projects shown on the Playground page                         |
| `src/SiteParts.tsx`                                   | Footer and links shared by both pages                         |
| `src/copy.ts`, `src/resume.ts`, `src/testimonials.ts` | Most site content, kept separate from components              |
| `src/TestimonialCarousel.tsx`                         | Testimonial carousel with button and swipe navigation         |
| `src/PrivacyPreferences.tsx`                          | Privacy dialog                                                |
| `src/analytics.ts`                                    | Analytics eligibility, consent and events                     |
| `analytics/worker.mjs`                                | Cloudflare Worker for the location check, deployed separately |
| `public/`                                             | Resume PDF and images                                         |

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
npm run test:checks  # check links, navigation, the carousel and accessibility
```

Jest tests the components (with React Testing Library), the analytics logic and the Worker.

On every pull request, and again before each deploy, Playwright checks links, navigation, the carousel and accessibility in a browser, and compares full-page screenshots. The screenshot baselines are made on GitHub's Linux runners, so those tests may fail on other systems even when nothing has changed. To run them locally, first install the browser with `npx playwright install chromium`. To accept an intended visual change, add the `update-visual-baselines` label to the pull request.

## Deployment

Merging to `main` runs lint, tests and the build, plus the Playwright browser checks and screenshot comparisons. Only if all of them pass, it publishes `dist` to GitHub Pages through [GitHub Actions](.github/workflows/deploy.yml). A dead external link (404 or 410) also stops publishing, and the current site stays up.
