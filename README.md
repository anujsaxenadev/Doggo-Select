# Doggo Select

A static web app for open-source dog photos. Select a breed to see a random photo, browse more photos in a gallery, and post a comment.

[Live app](https://anujsaxenadev.github.io/Doggo-Select/)

![Doggo Select](docs/assets/doggo-select.png)

## Features

- Breed selector built from the Dog API breed list, including sub-breeds.
- Random featured photo with a click-to-refresh action.
- Gallery of 8 extra photos. Click a photo to open an accessible lightbox.
- Lightbox supports previous/next buttons, arrow keys, `Home`, `End`, `Escape`, and backdrop clicks.
- Comment form with validation, loading state, and success or error messages.
- Light and dark mode with a header toggle. The app saves the choice and uses the system preference by default.
- Responsive layout, keyboard access, visible focus styles, skip link, and reduced-motion support.
- Safe rendering with DOM APIs and no `innerHTML` for external data.
- Request timeout, cancellation of stale breed requests, and clear error states.

![Gallery and lightbox](docs/assets/gallery.png)

## Tech stack

- HTML5 and modern CSS3 (custom properties, Grid, Flexbox, `clamp()`)
- Vanilla JavaScript with native ES modules. No runtime dependencies.
- [Dog API](https://dog.ceo/dog-api/) for breeds and photos
- [JSONPlaceholder](https://jsonplaceholder.typicode.com/) for comment posts
- [Vite](https://vite.dev/) for development and production builds
- [Vitest](https://vitest.dev/) with `jsdom` for unit and integration tests
- [ESLint](https://eslint.org/) and [Prettier](https://prettier.io/) for code quality

## Getting started

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Scripts

| Command                | Description                                |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Start the Vite dev server.                 |
| `npm run build`        | Build static files into `dist/`.           |
| `npm run preview`      | Preview the built app locally.             |
| `npm test`             | Run unit and integration tests.            |
| `npm run test:watch`   | Run tests in watch mode.                   |
| `npm run lint`         | Run ESLint.                                |
| `npm run format`       | Format with Prettier.                      |
| `npm run format:check` | Check formatting.                          |
| `npm run security`     | Run `npm audit` at high severity or above. |
| `npm run check`        | Run lint, format check, tests, and build.  |

## Project structure

```text
.
├── index.html                  # Page markup and dialog
├── src/
│   ├── main.js                 # Entry point
│   ├── app.js                  # App controller and state
│   ├── config.js               # API URLs and limits
│   ├── api/
│   │   ├── dog-api.js          # Dog API client and breed mapping
│   │   └── comment-api.js      # Comment API client
│   ├── lib/
│   │   ├── http.js             # fetch wrapper with timeout and abort
│   │   └── errors.js           # User-facing error messages
│   ├── ui/
│   │   ├── breed-select.js
│   │   ├── comment-form.js
│   │   ├── dog-card.js
│   │   ├── gallery.js
│   │   ├── lightbox.js
│   │   ├── message.js
│   │   └── theme.js
│   ├── styles/
│   │   ├── main.css
│   │   ├── base.css
│   │   ├── components.css
│   │   └── lightbox.css
│   └── assets/
│       └── logo.svg
├── tests/
│   ├── unit/
│   └── integration/
├── docs/
│   ├── architecture.md
│   ├── api.md
│   ├── development.md
│   └── assets/
└── package.json
```

## How it works

1. The app loads `/breeds/list/all` from the Dog API and builds breed and sub-breed options.
2. For the selected breed, it requests one random image and 8 random images in parallel.
3. Changing the breed aborts the previous request and ignores stale responses.
4. Gallery photos open a native `<dialog>` lightbox.
5. The comment form posts `{ name, comment }` to JSONPlaceholder. JSONPlaceholder does not store data; it only returns a mock response.

## Testing

```bash
npm test
```

Unit tests cover the HTTP client, Dog API mapping and validation, comment API payloads, error messages, and lightbox behavior. Integration tests load the real `index.html` and verify breed loading, breed changes, stale response handling, lightbox navigation, comment posting, and failure states with mocked APIs.

## Build and deploy

```bash
npm run check
npm run build
```

The build uses a relative base path, so it works on GitHub Pages or any sub-path. Upload `dist/` to a static host. The repository root also works directly as a static site.

## Documentation

- [Architecture](docs/architecture.md)
- [API integrations](docs/api.md)
- [Development guide](docs/development.md)

Images come from [Dog API](https://dog.ceo/dog-api/). Created by [Anuj Saxena](https://github.com/anujsaxenadev).
