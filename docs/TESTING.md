# Testing results

## Automated tests

Run with `npm test` (Node test runner). The tests use controlled fake responses, so they never touch the real APIs. GitHub Actions runs the tests and lint on every pull request and on `main`.

Last run: 2026-12-04, Node 22, on `main` (commit `93121cc`).

| Test file | What it checks | Tests | Result |
|---|---|---|---|
| `tests/api.test.js` | Tracker CRUD, request methods and bodies, validation, duplicate checks, list deletion, timeouts, no write retry | 23 | Pass |
| `tests/config.test.js` | Tracker URL rules (HTTPS only, no query, old demo URL ignored) | 6 | Pass |
| `tests/progress.test.js` | Progress and status rules (+1, auto Completed, Want to read to Reading) | 12 | Pass |
| `tests/increment.test.js` | +1 checks the fresh Kitsu total before reaching the saved total | 5 | Pass |
| `tests/library.test.js` | Library sorting and Continue reading | 5 | Pass |
| `tests/recommend.test.js` | AI pick parsing, library payload, genre fallback helpers | 28 | Pass |
| `tests/recommend-client.test.js` | App side of the AI request | 5 | Pass |
| `tests/recommend-handler.test.js` | Vercel function: method check, missing key, rate limit, timeout, key never logged | 9 | Pass |
| `tests/theme.test.js` | Text contrast in light and dark themes | 5 | Pass |
| `tests/usage.test.js` | Returning-user flag for the landing page | 4 | Pass |
| **Total** | | **102** | **102 pass, 0 fail** |

Other checks on the same run:

| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` | 0 errors and 1 warning, a React hook dependency note in `TitleDetailsScreen.jsx` |
| Web build | `npm run export:web` | Builds `dist/` with no errors |

## Manual test cases

Run these on the live web app at https://panelpaw.vercel.app/app and on a real Android phone with Expo Go. Fill in the result columns when each case is run.

Web browser and version: ________

Android phone model and Android version: ________, with Expo Go for SDK 58.

| ID | Test case | Steps | Expected result | Web | Android |
|---|---|---|---|---|---|
| T1 | Load Discover | Open the app | Popular titles appear with covers | | |
| T2 | Search | Type "solo leveling" | Matching titles appear | | |
| T3 | Filters | Pick Manhwa, then a genre | Only matching titles; Clear filters resets | | |
| T4 | Load more | Scroll down, press Load more titles | 12 more titles appear | | |
| T5 | Title details | Open a title | Cover, synopsis, rating, chapters, genres | | |
| T6 | Connect | Connection, paste the tracker URL, Test & connect | "Connected" message | | |
| T7 | Bad URL | Paste `http://example.com`, Test & connect | Error: HTTPS base URL needed; nothing saved | | |
| T8 | Add title | Title, pick Reading and chapter 3, Add to my library | "Saved to your library"; new record in MockAPI | | |
| T9 | Duplicate | Add the same title again from search | The title page shows Save progress, and no second record is made | | |
| T10 | +1 chapter | Library, +1 chapter | Progress goes up by one; MockAPI record updated | | |
| T11 | Auto complete | Edit progress to the last chapter, Save | Status becomes Completed, 完 stamp shows | | |
| T12 | Progress limit | Edit progress above the total, Save | Error: progress cannot exceed the total | | |
| T13 | Create list | Library, Manage, type a name, Create reading list | New list chip appears | | |
| T14 | Duplicate list | Create a list with the same name | Error: list already exists | | |
| T15 | Assign list | Edit a title, pick the list, Save | Title shows under that list chip | | |
| T16 | Rename list | Manage, rename, Save list name | Chip shows the new name | | |
| T17 | Delete list | Manage, delete the list, Remove | List gone; its titles stay as Unfiled | | |
| T18 | Remove title | Trash icon, Remove | Title gone after reload; MockAPI record deleted | | |
| T19 | Library filters | Status chips, list chips, sort, search | Library shows only matching titles | | |
| T20 | AI picks | Discover, Suggest what to read next | Five picks marked "Picked for you by AI" | | |
| T21 | AI fallback | Same, when AI is unavailable | Genre picks with "AI picks are unavailable right now" | | |
| T22 | No connection | Disconnect, open Library | "Connect your library" with a Connect button | | |
| T23 | Network error | Turn off internet, pull Library | "Could not load your library" with Try again | | |
| T24 | Theme | Press the theme toggle | System, Light, Dark; text stays readable | | |
| T25 | Deep link | Refresh the browser on a title page | Same title opens again | | n/a |

Notes:

- iOS was not tested. The app is built with Expo for iOS too, but no iPhone was available.
- Write "Pass" or "Fail" in each cell. For a fail, add the issue number or a short note below the table.
