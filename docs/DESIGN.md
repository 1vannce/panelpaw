# System design

## Architecture

PanelPaw is a client app. It has no server or database of its own. It reads the catalog from Kitsu, stores the reader's library in a cloud REST store (MockAPI), and asks a small Vercel function for AI picks.

```mermaid
flowchart LR
  subgraph Client["PanelPaw app (Expo: web, Android, iOS)"]
    UI["Screens<br/>Discover, Title, Library, Connection"]
    Hooks["TanStack Query hooks<br/>cache, loading, errors"]
    APIs["src/api<br/>catalog.js, tracker.js, recommend.js, http.js"]
    UI --> Hooks --> APIs
  end
  APIs -- "GET /manga" --> Kitsu["Kitsu API<br/>public catalog"]
  APIs -- "GET, POST, PUT, DELETE<br/>/entries, /lists" --> Mock["MockAPI<br/>tracker REST store"]
  APIs -- "POST /api/recommend" --> Fn["Vercel function<br/>api/recommend.js"]
  Fn -- "generateContent<br/>(key on server)" --> Gemini["Google Gemini API"]
```

- **Screens** (`src/screens/`) show data and handle input. Routes in `app/` are thin wrappers.
- **Hooks** (`src/hooks/`) use TanStack Query to cache server data and track loading and error states. After each save they reload the data from the API.
- **API layer** (`src/api/`) is the only code that calls the network. `http.js` adds timeouts and safe retries (GET only). `tracker.js` validates every record before and after a write.
- **Hosting:** Vercel serves the landing site at `/`, the web app at `/app`, and the AI function at `/api/recommend`.

The full request list per button is in [API_FLOW.md](API_FLOW.md). The folder guide is in [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md).

## Data

The tracker is a cloud REST store with two resources. It is not a full database server: MockAPI stores JSON records and gives each one an ID.

### `entries` (saved titles)

| Field | Type | Notes |
|---|---|---|
| `id` | string | Set by MockAPI |
| `mangaId` | number | Kitsu manga ID. Unique in the library |
| `title` | string | Copied from Kitsu when saved |
| `imageUrl` | string | Cover URL from Kitsu |
| `format` | string | Manga, Manhwa, and so on |
| `totalChapters` | number or null | `null` when Kitsu does not know the total |
| `status` | string | `reading`, `planned`, `completed`, `on_hold`, `dropped` |
| `progress` | number | Whole number, 0 up to `totalChapters` |
| `listId` | string or null | The list it belongs to, `null` for Unfiled |
| `createdAt`, `updatedAt` | ISO date string | Set by the app |

### `lists` (reading lists)

| Field | Type | Notes |
|---|---|---|
| `id` | string | Set by MockAPI |
| `name` | string | 1 to 50 characters, unique (ignoring case) |
| `createdAt` | ISO date string | Set by the app |

Relationship: one list has many entries; an entry has zero or one list (`entries.listId` points to `lists.id`).

Catalog data (synopsis, rating, genres, chapter count) is not stored. It is read from Kitsu each time, so it stays current. Request and response examples: [API_SETUP.md](API_SETUP.md#rest-contract).

## Screens

| Screen | Route | Purpose |
|---|---|---|
| Discover | `/` (tab) | Popular titles, search, format and genre filters, Continue reading rail, AI "What to read next" |
| Title details | `/title/:id` | Full title info, add to library or update progress, status and list |
| My library | `/library` (tab) | Saved titles with +1, edit and remove; filters, sort, search; manage reading lists |
| Connection | `/connection` | Enter and test the tracker API URL, disconnect |

Every screen that loads data has a loading state (skeletons), an empty state, and an error state with a Try again button.

## Design choices

- **Look:** black, white and gray with one red accent (hanko red) for focus, progress, labels and the 完 ("complete") stamp. Geist Sans font. Light and dark theme.
- **Motion:** small screen fades, cover lift on hover, an animated progress bar and the Completed stamp. All motion turns off when the device asks for reduced motion.
- **Safety:** no automatic retry of writes, no fake local data, field checks on every API response, and short readable errors instead of raw responses.
