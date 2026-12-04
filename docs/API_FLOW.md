# API flow walkthrough

This page answers one question for every button in PanelPaw: when you press it, which API is called, and where does the data on screen come from?

PanelPaw talks to three APIs. It has no server or database of its own.

| API | What it holds | Who owns it | Code |
|---|---|---|---|
| Kitsu (`https://kitsu.app/api/edge`) | The manga and manhwa catalog: titles, covers, chapters, genres, ratings | Public, read only | `src/api/catalog.js` |
| Tracker REST API (MockAPI) | Your saved titles (`/entries`) and reading lists (`/lists`) | Our own MockAPI project | `src/api/tracker.js` |
| PanelPaw `/api/recommend` (Vercel function) | AI picks from Google Gemini | Our Vercel project, key kept on the server | `api/recommend.js`, `src/api/recommend.js` |

Every request goes through `src/api/http.js`, which adds a timeout and turns errors into short messages. Only GET requests may retry once. POST, PUT and DELETE never retry, so a slow save is never sent twice.

## Discover tab

| Action | Request | Data shown |
|---|---|---|
| Open the app | Kitsu GET `/manga?sort=-userCount&filter[subtype]=manga` (and `manhwa`) | Popular titles grid and the "Popular now" feature |
| Type in search | Kitsu GET `/manga?filter[text]=<words>` (waits until you stop typing) | Matching titles |
| Pick a format or genre chip | Kitsu GET `/manga?filter[subtype]=...&filter[categories]=<genre>` | Filtered titles |
| Load more titles | Kitsu GET `/manga?page[offset]=...` | The next 12 titles |
| Continue reading rail | Tracker GET `/entries` | Titles with status Reading |
| +1 chapter (on the rail) | Tracker GET `/entries/:id`, then PUT `/entries/:id` (with the same Kitsu total check as the Library +1 below) | New progress and status |
| Suggest what to read next | POST `/api/recommend`, then Kitsu GET `/manga?filter[text]=<title>` for each pick | Five AI picks with covers |

Kitsu requests are spaced about 1.05 seconds apart so we stay within its rate limit.

## Title details screen

| Action | Request | Data shown |
|---|---|---|
| Open a title | Kitsu GET `/manga/:id?include=categories` | Cover, synopsis, rating, chapters, publication status, genres |
| (same time) | Tracker GET `/entries` and GET `/lists` | Whether you saved it, its progress and list |
| Add to my library | Tracker GET `/entries` (duplicate check), GET `/lists/:id` (if a list is picked), then POST `/entries` | "Saved to your library" |
| Save progress | Tracker GET `/entries/:id`, then PUT `/entries/:id` | Updated status, chapter and list |
| View on Kitsu | No API call. Opens the Kitsu page in the browser | |

## My library tab

| Action | Request | Data shown |
|---|---|---|
| Open the tab | Tracker GET `/entries` and GET `/lists` | Your saved titles, newest first, and your list chips |
| Search, status chips, sort, list chips | No API call. Filters the data already loaded | |
| +1 chapter | Tracker GET `/entries/:id`, then PUT `/entries/:id`. If this would reach the saved total, Kitsu GET `/manga/:id` first, to check whether the series has grown | New progress |
| Edit, then Save progress | Tracker GET `/entries/:id`, GET `/lists/:id` (if the list changed), then PUT `/entries/:id` | Updated card |
| Remove a title, then Remove | Tracker DELETE `/entries/:id` | Card disappears |
| Manage, then Create reading list | Tracker GET `/lists` (duplicate name check), then POST `/lists` | New list chip |
| Rename a list, then Save list name | Tracker GET `/lists`, then PUT `/lists/:id` | Renamed chip |
| Delete a list, then Remove | Tracker GET `/entries`, then for each title in the list GET and PUT `/entries/:id` with `listId: null`, then DELETE `/lists/:id` | List gone, its titles stay saved as Unfiled |

After every save, the app reloads `/entries` (and `/lists` when needed), so the screen always shows what the API really stored.

## Connection screen

| Action | Request | Data shown |
|---|---|---|
| Test & connect | Tracker GET `/entries` and GET `/lists` on the URL you typed | "Connected" only if both return a valid list. Then the URL is saved on the device |
| Disconnect | No API call. Clears the saved URL | Library asks you to connect |
| Open MockAPI | No API call. Opens mockapi.io | |

## How the AI picks work

1. The app sends only the titles, statuses and formats in your library to POST `/api/recommend`. It never sends the tracker URL or any personal data.
2. The Vercel function adds the Gemini API key (stored in a Vercel environment variable, never in the app) and asks Gemini for five titles.
3. The app looks up each title on Kitsu, drops ones you already saved, and shows the rest with covers.
4. If the AI fails, times out, is rate limited, or finds fewer than three real titles, the app falls back to similar titles by your top genre from Kitsu and says so. The user never sees a raw error.

## What the user does not see

The app shows only what the user asked for. Raw JSON, record IDs, timestamps and API URLs are never shown on screen. Each response is checked field by field (`parseEntry`, `parseList`, `normalizeManga`) before it is used, and a bad record shows a short error instead of broken data.
