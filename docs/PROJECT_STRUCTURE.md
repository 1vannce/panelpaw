# Project Structure Guide

This guide explains what each folder in PanelPaw is for and how the parts connect. It is written for anyone browsing the code for the first time, including our instructor.

## The big picture

PanelPaw is a manga and manhwa tracker built with **Expo (React Native)** in plain JavaScript. The same code runs on Android, iOS, and the web. The web version is deployed on Vercel.

The app has no database of its own. It talks to three outside services:

| Data | Where it comes from | Read or write |
| --- | --- | --- |
| Catalog (titles, covers, chapters, genres) | Public Kitsu API (`https://kitsu.app/api/edge`) | Read only |
| Your library (saved titles, progress, status, custom lists) | A MockAPI project the user connects (`/entries` and `/lists`) | Read and write |
| "What to read next" picks | Our own Vercel function at `/api/recommend`, which asks Google Gemini | Read only |

```text
 Screen  ->  hook (TanStack Query)  ->  src/api/*.js  ->  Kitsu API            (catalog)
                                                     ->  MockAPI              (your library)
                                                     ->  /api/recommend       (AI picks)
                                                           ->  Google Gemini  (key stays on the server)
```

The Vercel project serves three things: the landing page at `/`, the tracker app at `/app`, and the AI function at `/api/recommend`.

## Folder map

```text
panelpaw/
├── app/                        # ROUTES. Expo Router turns each file here into a screen URL.
│   ├── _layout.jsx             # Root layout: wraps the whole app in providers and sets up the screen stack
│   ├── (tabs)/                 # The bottom tab bar. "(tabs)" is a group name, so it does not appear in the URL.
│   │   ├── _layout.jsx         # Defines the two tabs: Discover and My library
│   │   ├── index.jsx           # "/"          -> Discover (search the catalog)
│   │   └── library.jsx         # "/library"   -> My library
│   ├── title/[id].jsx          # "/title/123" -> Title details. [id] means the part of the URL is a variable.
│   └── connection.jsx          # "/connection" -> Pop-up screen for the tracker API URL and the theme
│
├── src/                        # APP CODE. The route files above are one line each; the real screens live here.
│   ├── screens/                # One file per screen
│   │   ├── HomeScreen.jsx          # Continue reading row, "What to read next", search, format and genre filters, catalog results
│   │   ├── TitleDetailsScreen.jsx  # Cover, synopsis, chapter progress, reading status, custom list
│   │   ├── LibraryScreen.jsx       # Saved titles with status and list filters, sorting, +1 chapter, custom lists
│   │   └── ConnectionScreen.jsx    # Enter, test, and save the MockAPI base URL; theme toggle
│   │
│   ├── api/                    # Talks to the internet. No React code here.
│   │   ├── http.js             # Shared fetch wrapper: JSON parsing, 15 s timeout, one retry for reads (never for writes), error messages
│   │   ├── catalog.js          # Kitsu requests. Turns Kitsu's response into the simple title objects the app uses.
│   │   ├── tracker.js          # MockAPI requests (GET/POST/PUT/DELETE on /entries and /lists) and input checks
│   │   └── recommend.js        # Sends the library's titles, statuses, and formats to /api/recommend
│   │
│   ├── hooks/                  # React hooks that connect screens to the api/ functions
│   │   ├── useCatalog.js       # Loads catalog pages (infinite scroll) and single titles, with caching
│   │   ├── useTracker.js       # Loads and saves library entries and lists, then refreshes the screen data
│   │   └── useRecommend.js     # Gets AI picks, matches them on Kitsu, and falls back to titles by genre
│   │
│   ├── providers/              # Wrappers that give every screen shared state
│   │   ├── AppProviders.jsx        # Loads fonts, creates the TanStack Query cache, adds safe-area support
│   │   ├── ConnectionProvider.jsx  # Picks the tracker API URL (saved choice, else EXPO_PUBLIC_TRACKER_API_URL) and remembers it
│   │   └── ThemeProvider.jsx       # Light or dark palette from the System/Light/Dark choice, saved on the device
│   │
│   ├── components/
│   │   ├── ui.jsx              # Reusable UI pieces: Button, Chip, Cover, ProgressBar, Notice, ThemeToggle, headings, motion
│   │   └── RecommendPanel.jsx  # The "What to read next" panel on Discover
│   │
│   ├── config.js               # Cleans up and checks the tracker URL and decides which URL to use by default
│   ├── theme.js                # Light and dark palettes (black, white, gray, and one hanko red accent), spacing, fonts
│   ├── types.js                # Reading statuses and the chapter progress rules
│   ├── library.js              # Library sort orders and the "continue reading" row on Discover
│   ├── increment.js            # The +1 chapter action (checks a fresh total from Kitsu first)
│   ├── recommend.js            # Small helpers for picks: genre counting, dropping titles you already have
│   ├── usage.js                # Web only: remembers that this browser saved a title, so the landing page can skip ahead
│   └── haptics.js              # Phone vibration on +1 (Android and iOS only)
│
├── api/                        # VERCEL FUNCTION. Runs on the server, not in the app.
│   ├── recommend.js            # POST /api/recommend: adds the Gemini key and asks Gemini for five titles
│   └── _lib.js                 # Its helpers: input clean-up, the prompt, reading the answer. "_" keeps it from being a URL.
│
├── site/                       # LANDING PAGE. A separate Next.js project with its own package.json.
│   ├── app/                    # The page, its layout (with the returning-user redirect), and styles
│   ├── components/             # Cat logo and the scroll motion (GSAP and Lenis)
│   ├── lib/site.js             # Sample titles and text shown on the page (no real covers)
│   └── public/                 # Share image
│
├── scripts/build-web.mjs       # Builds the app into dist/app and the landing page into dist/
│
├── assets/
│   ├── branding/               # PanelPaw cat logo (PNG and SVG)
│   ├── fonts/                  # Geist font files and their license
│   └── textures/               # Screentone pattern used in the UI
│
├── tests/                      # Automated tests (run with npm test)
│   ├── api.test.js             # API layer: response mapping, validation, error handling
│   ├── config.test.js          # URL clean-up and the default connection logic
│   ├── progress.test.js        # Chapter progress and status rules
│   ├── increment.test.js       # The +1 chapter action
│   ├── library.test.js         # Library sorting and the continue-reading row
│   ├── recommend.test.js       # Reading AI answers, the library payload, genre fallback helpers
│   ├── recommend-client.test.js   # The app side of the AI request
│   ├── recommend-handler.test.js  # The Vercel function: method check, missing key, rate limit, key never logged
│   ├── theme.test.js           # Theme choice and text contrast in both palettes
│   └── usage.test.js           # The landing-page skip flag
│
├── docs/
│   ├── API_FLOW.md             # Which button calls which API
│   ├── API_SETUP.md            # How to create the MockAPI project, data fields, and moving off the old demo API
│   ├── DESIGN.md               # Architecture diagram, data fields, screens
│   ├── SYSTEM_REQUIREMENTS.md  # Scope, user stories, requirements
│   ├── TESTING.md              # Test results on web and Android
│   ├── USER_GUIDE.md           # How to use each feature
│   ├── PROMPT_TEMPLATE.md      # Template for asking AI assistants for scoped changes
│   └── PROJECT_STRUCTURE.md    # This guide
│
├── .github/workflows/ci.yml    # Runs lint and tests on every pull request and push to main
├── .env.example                # EXPO_PUBLIC_TRACKER_API_URL: the default tracker URL (copy to .env)
├── app.json                    # Expo app settings: name, icon, Android/iOS IDs, web output
├── app.config.js               # Serves the app under /app for the combined web build
├── metro.config.cjs            # Keeps Expo's bundler out of site/
├── eslint.config.js            # Lint rules: unused variables, undefined names, React hook rules
├── package.json                # Dependencies and scripts (start, web, test, lint, build:web)
├── vercel.json                 # Vercel deploy: runs npm run build:web, serves dist/, redirects old app URLs to /app
├── .vercelignore               # Files Vercel should not upload
├── AGENTS.md, CLAUDE.md        # Rules for AI coding assistants used on this project
└── README.md                   # How to run, deploy, and connect your own tracker
```

On the web, the app's URLs above all sit under `/app`, for example `/app/library` and `/app/title/123`.

## Why `app/` and `src/screens/` are separate

Expo Router uses **file-based routing**: the file path inside `app/` becomes the screen's address. To keep routing easy to read, each route file only re-exports a screen:

```js
// app/(tabs)/index.jsx
export { default } from '../../src/screens/HomeScreen';
```

So `app/` answers "which screens exist and what are their URLs", and `src/screens/` answers "what does each screen do".

## Follow one action: updating chapter progress

1. The user opens a title. `app/title/[id].jsx` shows `src/screens/TitleDetailsScreen.jsx`.
2. The screen loads the title with `useTitle()` from `src/hooks/useCatalog.js`, which calls `src/api/catalog.js` (Kitsu).
3. The screen loads the saved entry with `useEntries()` from `src/hooks/useTracker.js`.
4. The user changes the chapter. `useTrackerMutations()` calls the API object made by `createTrackerApi(baseUrl)` in `src/api/tracker.js`.
5. `tracker.js` checks the value (chapter cannot go below 0 or past the total), then sends `PUT /entries/:id` through `src/api/http.js`.
6. When the save succeeds, TanStack Query refreshes the library data, so the Library tab is up to date too.

## Follow one action: "What to read next"

1. Discover shows `src/components/RecommendPanel.jsx` once the library has saved titles.
2. The user taps the button. `useRecommendations()` in `src/hooks/useRecommend.js` calls `src/api/recommend.js`.
3. That sends only the titles, statuses, and formats to `POST /api/recommend`.
4. `api/recommend.js` runs on Vercel. It adds the `GEMINI_API_KEY` from Vercel's settings and asks Gemini for five titles.
5. The hook looks up each title on Kitsu and drops titles already in the library.
6. If the AI call fails, or fewer than three titles match, the hook shows titles from the library's most common genre instead, and the panel says so.

## Where to find things

| I want to see... | Look in |
| --- | --- |
| The list of screens and URLs | `app/` |
| What a screen looks like and does | `src/screens/` |
| The calls to Kitsu | `src/api/catalog.js` |
| The calls that save my library | `src/api/tracker.js` |
| Error handling, timeouts, retries | `src/api/http.js` |
| Colors and fonts | `src/theme.js` |
| Light and dark mode | `src/providers/ThemeProvider.jsx` |
| The AI picks | `src/hooks/useRecommend.js`, `api/recommend.js` |
| The landing page | `site/` |
| Tests | `tests/` |
| How to set up the tracker API | `docs/API_SETUP.md` |
| Deployment settings | `vercel.json`, `scripts/build-web.mjs` |

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server (scan the QR code with Expo Go) |
| `npm run web` | Run the app in a browser |
| `npm test` | Run the tests in `tests/` |
| `npm run lint` | Check the code with ESLint |
| `npm run export:web` | Build only the app into `dist/` |
| `npm run build:web` | Build the landing page at `/` and the app at `/app` into `dist/` (Vercel runs this) |
| `npm run site:dev` | Run the landing page on port 3001 (run `npm --prefix site ci` first) |
