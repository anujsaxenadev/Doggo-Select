# Architecture

Doggo Select is a static single-page app with no runtime dependencies. The browser loads native ES modules from `src/`.

## Layers

| Layer            | Location          | Responsibility                                                                  |
| ---------------- | ----------------- | ------------------------------------------------------------------------------- |
| Entry            | `src/main.js`     | Starts the app.                                                                 |
| App controller   | `src/app.js`      | Coordinates state, requests, and UI events.                                     |
| API clients      | `src/api/`        | Build requests, validate responses, and map data for the UI.                    |
| Shared libraries | `src/lib/`        | HTTP client with timeout and abort support, and user-facing error messages.     |
| UI components    | `src/ui/`         | Render DOM and handle local interactions. Components do not call APIs directly. |
| Theme            | `src/ui/theme.js` | Light and dark mode, saved choice, and system preference fallback.              |
| Styles           | `src/styles/`     | Design tokens, layout, components, and lightbox styles.                         |
| Config           | `src/config.js`   | API URLs, timeouts, and gallery size.                                           |

## Data flow

1. `createApp()` finds the required page elements and creates the UI components.
2. The app requests the breed list from the Dog API.
3. The first breed is selected. The app requests one random photo and a gallery of photos for it in parallel.
4. The UI renders the result with safe DOM APIs (`textContent`, element properties). It does not inject API data with `innerHTML`.
5. When the user changes the breed or clicks the featured card, the app starts a new request. It aborts the previous request and ignores stale responses with a request counter.
6. Gallery items open the native `<dialog>` lightbox. The lightbox supports previous/next buttons, arrow keys, `Home`, `End`, `Escape`, and backdrop clicks.
7. The comment form validates input, disables the button while posting, posts to JSONPlaceholder, and shows a success or error message in an `aria-live` region.

## Design decisions

- **Separation of concerns:** API details stay in `src/api/`. The app controller owns orchestration and state. UI components own rendering and local events.
- **Single responsibility:** Each UI component has one job, such as the breed selector, dog card, gallery, lightbox, form, or status message.
- **Open/closed and dependency injection:** `createApp`, `createDogApi`, `createCommentApi`, and `createLightbox` accept injected dependencies. Tests replace the network and DOM pieces without changing production code.
- **Error handling:** The HTTP client throws typed `HttpError` values with codes such as `TIMEOUT`, `NETWORK`, `ABORTED`, and `HTTP_STATUS`. UI code maps them to clear messages.
- **Security:** Breed path segments are validated and URL-encoded. Image URLs must use `http` or `https`. All external text uses `textContent`.
- **Concurrency:** One `AbortController` cancels the previous breed request. A counter prevents older responses from overwriting newer ones.
- **Accessibility:** Semantic landmarks, a skip link, visible focus styles, labelled controls, native buttons, keyboard support in the lightbox, status messages, and reduced-motion support.
- **Theme:** CSS custom properties define both light and dark palettes. An inline head script sets the theme before first paint to avoid a flash. The theme toggle saves the user choice in `localStorage` under `doggo-select-theme`. Without a saved choice, the app follows `prefers-color-scheme` and reacts to system changes.
- **Progressive enhancement:** Source files work as native ES modules. Vite is only a development server and optional build tool.

## State

The app controller keeps three pieces of state:

- `currentBreed`: the selected `{ value, label }` object.
- `requestCounter`: a number used to reject stale responses.
- `activeController`: the `AbortController` for the active breed request.

Breed values use the Dog API format: `breed` or `breed/subBreed`.

## Failure behavior

- Breed list failure: the selector shows an error state, and the card, gallery, and message area explain the problem.
- Featured photo failure: the card shows a retry hint. The gallery can still render if it succeeds.
- Gallery failure: the gallery shows a message. Clicking the card reloads both photo requests.
- Comment failure: the form keeps the user input and shows an error message.
