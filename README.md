# PanelPaw

PanelPaw is a manga and manhwa reading tracker. You search the public Kitsu catalog, open a title, save it to your library, and track its chapter progress and reading status. You can also group titles into custom lists and ask for five suggestions of what to read next.

The app uses Expo SDK 58, React Native 0.88, React 19, Expo Router and TanStack Query, in plain JavaScript. The same code runs on Android, iOS and the web.

Live site: https://panelpaw.vercel.app (the landing page). The tracker app is at https://panelpaw.vercel.app/app.

## Documentation

| Document | What it covers |
|---|---|
| [Project structure](docs/PROJECT_STRUCTURE.md) | What each folder holds, with a walkthrough of one request |
| [API flow](docs/API_FLOW.md) | Which button calls which API endpoint, and where each piece of data comes from |
| [System requirements](docs/SYSTEM_REQUIREMENTS.md) | Scope, user stories, use cases, functional and non-functional requirements |
| [System design](docs/DESIGN.md) | Architecture diagram, data fields, screens and design choices |
| [Testing results](docs/TESTING.md) | Automated test results and manual test cases on web and Android |
| [User guide](docs/USER_GUIDE.md) | How to use each feature |
| [API setup](docs/API_SETUP.md) | MockAPI setup, the full REST contract, and moving off the old demo endpoint |

## How the data flows

The app has no database of its own. It talks to three services:

| Data | Source | Access |
|---|---|---|
| Catalog: titles, covers, chapters, genres | Public Kitsu API (`https://kitsu.app/api/edge`) | Read only |
| Your library: saved titles, progress, status, custom lists | A MockAPI project you connect, with `/entries` and `/lists` | Read and write |
| What to read next | PanelPaw's own Vercel function at `/api/recommend`, which asks Google Gemini | Read only |

The device stores only the tracker URL you chose and your theme setting. Entries and lists always come from the tracker API. If the API fails, the app shows the error and never falls back to local copies.

The old anonymous Beeceptor demo endpoint passed its expected cleanup date of November 10, 2026, and may be gone. Use your own MockAPI project instead. The [API setup guide](docs/API_SETUP.md) has the steps.

## Run the app

Use Node.js 22.13+ (22.x), 24.3+ (24.x) or 26+, and npm. Stop any running Expo server first: on Windows it locks native files, and `npm ci` can fail halfway.

```powershell
cd panelpaw
npm ci
npm start
```

Scan the QR code with an Expo Go build that supports SDK 58, and keep the phone on the same network as the computer. To open one platform directly:

```powershell
npm run web
npm run android
npm run ios   # macOS with an iOS simulator only
```

The project uses the Expo managed workflow, so it has no `android/` or `ios/` folders. Catalog browsing works as soon as you are online. Saving titles needs a tracker connection; see below.

After you change dependencies or `.env`, restart with `npx expo start --clear`. If Metro reports a missing `react-native/asset-registry` module, run `npx expo install --check`, then `npx expo install --fix` to align the versions with the SDK.

## Connect your own tracker

1. Follow [API_SETUP.md](docs/API_SETUP.md) to create the `entries` and `lists` resources in a MockAPI project.
2. Open the app's Connection screen and paste the project's HTTPS base URL, without `/entries` or `/lists`.
3. Tap Test & connect. The app calls GET `/entries` and GET `/lists` and saves the URL only if both pass.
4. Save a title, then check the new record in your MockAPI dashboard.

To set a default URL for a fresh copy, create `.env` from the example:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Then set the variable to your project's URL:

```dotenv
EXPO_PUBLIC_TRACKER_API_URL=https://YOUR_PROJECT.mockapi.io/api/v1
```

The app rejects the literal placeholder. A URL saved on the Connection screen wins over this default, and so does an explicit disconnect. Changing URLs does not copy any records, so follow the [backup and cutover steps](docs/API_SETUP.md#migrate-the-existing-library) before you switch.

## Deploy to Vercel

One Vercel project serves everything from the repository root:

| Path | What it serves | Source |
|---|---|---|
| `/` | Landing page (Next.js static export) | `site/` |
| `/app` | The tracker app (Expo web export) | `app/`, `src/` |
| `/api/recommend` | AI suggestions (serverless function) | `api/` |

`vercel.json` sets `npm ci` as the install command, `npm run build:web` as the build command, and `dist` as the output folder. `scripts/build-web.mjs` builds the app into `dist/app` with the `/app` base URL, then builds `site/` and copies it to the root of `dist/`. `vercel.json` also rewrites `/app/*` to the app, so direct links and refreshes work, and redirects the old paths `/library`, `/connection` and `/title/:id` to their `/app` versions.

Set these environment variables in the Vercel project:

| Variable | Needed for | Notes |
|---|---|---|
| `EXPO_PUBLIC_TRACKER_API_URL` | A default tracker | Public. Expo puts it in the bundle at build time, so redeploy after you change it. |
| `GEMINI_API_KEY` | AI suggestions | Secret. Only the serverless function reads it; it never reaches the app. Without it, suggestions use the genre fallback. |

The landing page sends a returning browser straight to `/app`. The app sets the `panelpaw:used` flag in local storage after the first saved title. Open `/?landing` to see the landing page anyway.

## Features

### Discover

The Discover tab shows popular titles, then search results as you type. You can filter by All, Manga or Manhwa and by genre. Results load page by page, and each screen has loading, empty and retry states. The app spaces Kitsu requests about 1.05 seconds apart.

When you have saved titles, Discover also shows a "What to read next" panel. The app sends only the titles, statuses and formats in your library to `/api/recommend`. The function asks Gemini for five titles, and the app looks each one up on Kitsu. If the AI call fails, or fewer than three picks match Kitsu, the panel shows titles from your most common genre instead and says so.

### Title details

The details screen shows the cover, format, score, chapter count, genres and synopsis. From there you save the title, or edit its chapter progress, reading status and custom list.

### Library

The Library tab lists your saved titles with a progress bar. You can filter by status and custom list, sort them, and add one chapter with the +1 button. Before a +1 would reach the saved total, the app reads a fresh total from Kitsu. Reaching the last chapter marks the title Completed. You can also create, rename and delete custom lists. Deleting a list keeps its titles in the library.

### Look and feel

The palette is black, white and gray, with one hanko red accent for focus, progress, links and labels. Light and dark modes switch with a System, Light or Dark toggle on the Library and Connection screens. Text uses the bundled Geist Sans font. Motion uses Reanimated and respects the system's reduce motion setting. On Android and iOS, the +1 button gives haptic feedback.

## Data rules

| Stored value | Label |
|---|---|
| `reading` | Reading |
| `planned` | Want to read |
| `completed` | Completed |
| `on_hold` | On hold |
| `dropped` | Dropped |

Chapter progress is a whole number of 0 or more. When the total is known, progress cannot go past it. An unknown total stays `null`, so an ongoing title can keep gaining chapters. A title belongs to at most one custom list.

All tracker requests go through `src/api/tracker.js` and `src/api/http.js`. Reads may retry once after a temporary failure. Writes never retry, because a lost response can hide a write that succeeded. List deletion takes several requests and is not atomic on MockAPI. If it stops partway, refresh and try again.

## Project structure

[docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md) explains each folder in more detail.

```text
panelpaw/
|-- app/                          # Expo Router routes, each a one-line wrapper
|   |-- _layout.jsx               # Providers and the root stack
|   |-- (tabs)/                   # Discover (index.jsx) and Library (library.jsx) tabs
|   |-- title/[id].jsx            # Title details
|   `-- connection.jsx            # Tracker connection and settings
|-- src/
|   |-- screens/                  # Home, TitleDetails, Library and Connection screens
|   |-- api/                      # http.js, catalog.js (Kitsu), tracker.js (MockAPI), recommend.js
|   |-- hooks/                    # useCatalog.js, useTracker.js, useRecommend.js (TanStack Query)
|   |-- providers/                # Query cache, connection state, ThemeProvider (light and dark)
|   |-- components/               # ui.jsx primitives and RecommendPanel.jsx
|   |-- config.js                 # Tracker URL clean-up and default
|   |-- theme.js                  # Palettes, spacing and fonts
|   |-- types.js                  # Reading statuses and progress rules
|   |-- library.js                # Library sort and continue-reading
|   |-- increment.js              # The +1 chapter action
|   |-- recommend.js              # Genre fallback and pick helpers
|   |-- usage.js                  # Web flag that skips the landing page
|   `-- haptics.js                # Native haptic feedback
|-- api/                          # Vercel function for /api/recommend (_lib.js holds the helpers)
|-- site/                         # Next.js landing page, with its own package.json
|-- scripts/build-web.mjs         # Combined web build into dist/
|-- tests/                        # Node test runner tests
|-- docs/                         # Requirements, design, API, testing and user docs
|-- assets/                       # Logo, icons and Geist fonts
|-- .github/workflows/ci.yml      # Lint and tests on each pull request and push to main
|-- app.json, app.config.js       # Expo settings; app.config.js sets the /app base URL for the web build
|-- vercel.json                   # Vercel build, redirects, rewrites and security headers
`-- .env.example                  # EXPO_PUBLIC_TRACKER_API_URL placeholder
```

## Commands

| Command | What it does |
|---|---|
| `npm start` | Start the Expo dev server |
| `npm run web`, `npm run android`, `npm run ios` | Start Expo and open one platform |
| `npm test` | Run the tests in `tests/` |
| `npm run lint` | Run ESLint |
| `npm run export:web` | Build only the app into `dist/`, served at `/` |
| `npm run build:web` | Build the landing page at `/` and the app at `/app` into `dist/`, as Vercel does |
| `npm run site:dev` | Run the landing page dev server on port 3001 (run `npm --prefix site ci` first) |
| `npx expo install --check` | Check that dependency versions match SDK 58 |
| `npx expo-doctor` | Check the Expo project setup |

GitHub Actions runs `npm run lint` and `npm test` on every pull request and every push to `main`. The latest results, including manual tests on web and an Android phone, are in [docs/TESTING.md](docs/TESTING.md).

## Limits

The tracker is a MockAPI project, not a user account. Anyone with its URL can read and change it, so keep only test data there. The app checks form input and blocks ordinary duplicate saves. A real multi-user service would also need login, ownership checks, unique entries, safe concurrent updates and atomic list changes on the server.
