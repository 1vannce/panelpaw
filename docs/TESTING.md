# Testing results

## Automated tests

Run with `npm test` (Node test runner). The tests use controlled fake responses, so they never touch the real APIs. GitHub Actions runs the tests and lint on every pull request and on `main`.

Last run: 2026-12-04, Node 26, on `main` (commit `8a5e892`, after PR #22). Same results as the earlier run on `93121cc` with Node 22.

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

Web browser and version: Chromium 159.0.8154.6 (Playwright 1.65.2, headless) on Windows 10, run on 2026-12-04 at desktop width (1366 px) and phone width (390 px, mobile emulation). Every web case below passed at both widths, except T21, which was not run. T6 and T23 were run in a changed form; see the notes.

Android phone model and Android version: POCO M5 5G, HyperOS 4 (Android 17), with Expo Go for SDK 58, run on 2026-12-04. Every Android case below passed, except T21, which was not run, and T23, which was run before the fix in PR #22 and showed a different message; see the notes.

| ID | Test case | Steps | Expected result | Web | Android |
|---|---|---|---|---|---|
| T1 | Load Discover | Open the app | Popular titles appear with covers | Pass | Pass |
| T2 | Search | Type "solo leveling" | Matching titles appear | Pass | Pass |
| T3 | Filters | Pick Manhwa, then a genre | Only matching titles; Clear filters resets | Pass | Pass |
| T4 | Load more | Scroll down, press Load more titles | 12 more titles per format appear (24 on All titles) | Pass | Pass |
| T5 | Title details | Open a title | Cover, synopsis, rating, chapters, genres | Pass | Pass |
| T6 | Connect | Connection, paste the tracker URL, Test & connect | "Connected" message | Pass (default URL only) | Pass |
| T7 | Bad URL | Paste `http://example.com`, Test & connect | Error: HTTPS base URL needed; nothing saved | Pass | Pass |
| T8 | Add title | Title, pick Reading and chapter 3, Add to my library | "Saved to your library"; new record in MockAPI | Pass | Pass |
| T9 | Duplicate | Add the same title again from search | The title page shows Save progress, and no second record is made | Pass | Pass |
| T10 | +1 chapter | Library, +1 chapter | Progress goes up by one; MockAPI record updated | Pass | Pass |
| T11 | Auto complete | Edit progress to the last chapter, Save | Status becomes Completed, 完 stamp shows | Pass | Pass |
| T12 | Progress limit | Edit progress above the total, Save | Error: progress cannot exceed the total | Pass | Pass |
| T13 | Create list | Library, Manage, type a name, Create reading list | New list chip appears | Pass | Pass |
| T14 | Duplicate list | Create a list with the same name | Error: list already exists | Pass | Pass |
| T15 | Assign list | Edit a title, pick the list, Save | Title shows under that list chip | Pass | Pass |
| T16 | Rename list | Manage, rename, Save list name | Chip shows the new name | Pass | Pass |
| T17 | Delete list | Manage, delete the list, Remove | List gone; its titles stay as Unfiled | Pass | Pass |
| T18 | Remove title | Trash icon, Remove | Title gone after reload; MockAPI record deleted | Pass | Pass |
| T19 | Library filters | Status chips, list chips, sort, search | Library shows only matching titles | Pass | Pass |
| T20 | AI picks | Discover, Suggest what to read next | Five picks marked "Picked for you by AI" | Pass | Pass |
| T21 | AI fallback | Same, when AI is unavailable | Genre picks with "AI picks are unavailable right now" | Not run | Not run |
| T22 | No connection | Disconnect, open Library | "Connect your library" with a Connect button | Pass | Pass |
| T23 | Network error | Turn off internet, pull Library | "Could not load your library" with Try again; if titles were already loaded, "Could not refresh your library" and the titles stay ("Lists could not load" may show too) | Pass (tracker blocked only; refresh case checked after PR #22) | Changed before PR #22; not rechecked |
| T24 | Theme | Press the theme toggle | System, Light, Dark; text stays readable | Pass | Pass |
| T25 | Deep link | Refresh the browser on a title page | Same title opens again | Pass | n/a |

Notes:

- Web results (2026-12-04): no case failed. The test used one temporary title (Solo Leveling) and one list named "PanelPaw test"; both were deleted at the end, and the other saved titles and lists were checked unchanged.
- T4: on All titles, Load more adds 24 titles (12 manga and 12 manhwa). With Manga or Manhwa picked it adds 12.
- T6: connected with "Use configured default URL" on the Connection screen instead of pasting the URL. The paste path is checked in the Android run.
- T20: the picks were marked "Picked for you by AI" at both widths, so the Gemini key in Vercel is working.
- T21: not run. The fallback cannot be forced on production, and it did not appear by itself.
- T23: the browser's offline mode also blocks the app's code files, so the test blocked only the tracker requests in the browser. Try again loaded the library once they were allowed. The Android airplane-mode run covered only the case where the library had already loaded; see the T23 Android note.
- Android results (2026-12-04): no case was marked Fail. T6 was run by pasting the tracker URL by hand. T20 showed "Picked for you by AI". The temporary test title and the "PanelPaw test" list were deleted at the end.
- T23 on Android: with the library already loaded, airplane mode and a pull to refresh kept the saved titles on screen and showed "Lists could not load" with Retry lists. "Could not load your library" with Try again appears only when no titles have loaded yet, which is the case the web run covered. A fresh start in airplane mode cannot be tested in Expo Go, because the app code itself loads over the network. This run showed that a failed refresh with titles on screen gave no notice that the titles may be out of date. Fixed in PR #22: the Library now shows "Could not refresh your library" with Try again and keeps the titles on screen. Checked separately from the table run, in a browser with Playwright at 390 px on 2026-12-04 (tracker blocked after the library loaded: notice shown, titles kept, notice gone after Try again). Not rechecked on the Android phone yet.
- Live bundle: "AIza" was not found in the loaded JavaScript.
- Routes: `/` returns the landing page (status 200) for a new visitor; after a title is saved it goes to the app, and `/?landing` still shows the landing page. `/app` loads the tracker.
- iOS was not tested. The app is built with Expo for iOS too, but no iPhone was available.
- Write "Pass", "Fail", "Changed", or "Not run" in each cell, with a short qualifier when a case was run in a changed form. For a fail, add the issue number or a short note below the table.
