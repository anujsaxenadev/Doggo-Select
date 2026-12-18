# Development guide

## Requirements

- Node.js 22.12 or newer
- npm 11 or newer

The app has no runtime dependencies. All packages in `package.json` are development tools.

## Setup

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The dev server binds to `127.0.0.1` by default.

You can also serve the repository root with any static file server. The source uses native ES modules and relative URLs.

## Scripts

| Command                | Purpose                                            |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Start the Vite development server.                 |
| `npm run build`        | Create a production build in `dist/`.              |
| `npm run preview`      | Preview the production build locally.              |
| `npm test`             | Run all Vitest tests once.                         |
| `npm run test:watch`   | Run tests in watch mode.                           |
| `npm run lint`         | Lint JavaScript with ESLint.                       |
| `npm run format`       | Format files with Prettier.                        |
| `npm run format:check` | Check formatting without writing files.            |
| `npm run security`     | Run `npm audit` at high severity or above.         |
| `npm run check`        | Run lint, format check, tests, and build in order. |

## Testing

Tests use Vitest with a `jsdom` environment. No test calls the real network.

- `tests/unit/http.test.js`: HTTP success, error, timeout, abort, and invalid JSON cases.
- `tests/unit/dog-api.test.js`: breed mapping, path validation, URL validation, count limits, and API errors.
- `tests/unit/comment-api.test.js`: payload trimming, validation, and error propagation.
- `tests/unit/errors.test.js`: mapping error codes to user messages.
- `tests/unit/lightbox.test.js`: open, navigation, keyboard controls, close, and single-image behavior.
- `tests/unit/theme.test.js`: saved choice, system preference, toggle, storage failure, and cleanup.
- `tests/integration/app.test.js`: full app flow with injected fake API clients, including breed changes, stale responses, lightbox, comments, and failure states.

The integration test loads the real `index.html` body, so markup changes that remove required IDs or data attributes cause a test failure.

## Linting and formatting

ESLint uses the flat config in `eslint.config.js`. It applies recommended rules plus browser globals for `src/` and Node plus browser globals for tests and config files. Prettier owns formatting, and `eslint-config-prettier` disables conflicting rules.

Formatting rules: single quotes, trailing commas, semicolons, and a 100-character print width.

## Build and deployment

`npm run build` writes static files to `dist/` with `base: './'`, so the build works under a sub-path such as GitHub Pages project sites.

To deploy:

1. Run `npm run check`.
2. Upload the contents of `dist/` to any static host.

The repository root also remains directly deployable because the source uses relative paths and has no runtime packages.

`_config.yml` keeps the existing GitHub Pages Jekyll theme and excludes development files.

## Security checks

- Run `npm run security` after dependency changes.
- Dependencies are development-only. No third-party script runs in the browser.
- User and API text is inserted with `textContent`, not `innerHTML`.
- Breed keys are validated and encoded. Image URLs are restricted to HTTP(S).
- External links use `rel="noopener noreferrer"`.

## Browser support

The app targets current versions of Chrome, Edge, Firefox, and Safari. It uses CSS custom properties, CSS Grid, `aspect-ratio`, `clamp()`, `<dialog>`, and native ES modules. The lightbox falls back to the `open` attribute if `showModal` is unavailable, but focus trapping then depends on the browser.
