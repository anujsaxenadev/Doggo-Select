# Doggo Select

A simple web app for dog photos. Pick a breed, browse photos, and leave a comment.

[Live app](https://anujsaxenadev.github.io/Doggo-Select/)

![Doggo Select home page](docs/assets/doggo-select.png)

![Photo viewer in dark mode](docs/assets/gallery.png)

## Features

- Pick a breed or sub-breed and see a random photo.
- Browse 8 more photos in a gallery.
- Open photos in a full-screen viewer with keyboard controls.
- Leave a comment.
- Switch between light and dark mode.
- Works on phones and computers.
- No runtime dependencies.

## Run locally

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

## Commands

| Command           | Description                               |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Start the local dev server.               |
| `npm run build`   | Build the app into `dist/`.               |
| `npm run preview` | Preview the built app.                    |
| `npm test`        | Run the tests.                            |
| `npm run check`   | Run lint, format check, tests, and build. |

## Docs

- [Architecture](docs/architecture.md)
- [API](docs/api.md)
- [Development](docs/development.md)

Photos come from [Dog API](https://dog.ceo/dog-api/). Created by [Anuj Saxena](https://github.com/anujsaxenadev).
