# API integrations

Doggo Select uses two public APIs. It has no API keys and no backend.

## Dog API

Base URL: `https://dog.ceo/api`

| Purpose                | Endpoint                                   | Response `message`                                |
| ---------------------- | ------------------------------------------ | ------------------------------------------------- |
| Breed list             | `GET /breeds/list/all`                     | Object that maps breed names to sub-breed arrays. |
| One random photo       | `GET /breed/{breed}/images/random`         | Image URL string.                                 |
| Multiple random photos | `GET /breed/{breed}/images/random/{count}` | Array of image URL strings.                       |

For a sub-breed, use two path segments: `/breed/{breed}/{subBreed}/images/random`.

Example response:

```json
{
  "message": "https://images.dog.ceo/breeds/beagle/n02088364_1234.jpg",
  "status": "success"
}
```

Client behavior in `src/api/dog-api.js`:

- Maps each breed plus its sub-breeds to `{ value, label }` options. Top-level breeds remain selectable.
- Formats labels like `Beagle` and `Hound — Afghan`.
- Sorts options by label.
- Validates breed key segments with `^[a-z0-9-]+$` and encodes each segment.
- Requires image URLs to start with `http://` or `https://`.
- Limits the gallery count to 1–50. The app requests 8 images.
- Throws when `status` is not `success`.

## JSONPlaceholder

Endpoint: `POST https://jsonplaceholder.typicode.com/comments`

Request body:

```json
{
  "name": "Ada",
  "comment": "Nice dog!"
}
```

The app trims both fields and rejects empty values before sending the request. JSONPlaceholder is a fake REST API for testing. It returns a success response but does not store comments.

## HTTP client behavior

`src/lib/http.js` wraps `fetch`:

- Adds an `Accept: application/json` header.
- Aborts requests after 10 seconds by default (`CONFIG.requestTimeoutMs`).
- Accepts an external `AbortSignal` to cancel stale requests.
- Throws `HttpError` with a `code` for non-2xx responses, invalid JSON, timeouts, cancellation, and network failures.
- Returns `null` for `204 No Content` responses.

Error codes are mapped to user-facing text in `src/lib/errors.js`.

## Network requirements

The app needs internet access for:

- `dog.ceo` (breed list and photos)
- `jsonplaceholder.typicode.com` (comments)
- `fonts.googleapis.com` and `fonts.gstatic.com` (web fonts; the page falls back to system fonts if they fail)
