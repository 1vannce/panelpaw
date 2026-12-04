# System requirements

PanelPaw is a manga and manhwa reading tracker. A reader searches the public Kitsu catalog, saves titles to a library, tracks chapter progress and reading status, sorts titles into reading lists, and asks an AI for what to read next.

## Scope

In scope:

- Browse and search the Kitsu manga and manhwa catalog, and filter it by format and genre.
- Save a title, update its chapter progress and reading status, remove it.
- Create, rename and delete reading lists. A title belongs to at most one list.
- AI "What to read next" suggestions, with a genre fallback.
- Light and dark theme. Web, Android and iOS from one codebase.

Out of scope:

- User accounts and login. One tracker endpoint holds one library.
- Reading the manga itself. PanelPaw links to Kitsu but does not host chapters.
- Offline saving. If the API cannot be reached, the app shows an error instead of saving locally.

## Users

- **Reader:** a person who reads manga or manhwa and wants to remember where they stopped.

## User stories

1. As a reader, I want to search for a title, so that I can find a series I am reading.
2. As a reader, I want to filter by manga or manhwa and by genre, so that I can discover new series.
3. As a reader, I want to save a title with a status and chapter, so that I remember where I stopped.
4. As a reader, I want a "+1 chapter" button, so that I can update my progress in one tap after reading.
5. As a reader, I want my title marked Completed when I reach the last chapter, so that I do not have to do it by hand.
6. As a reader, I want to group titles into my own lists, so that I can organize my library.
7. As a reader, I want to filter and sort my library, so that I can find a saved title fast.
8. As a reader, I want suggestions based on my library, so that I know what to read next.
9. As a reader, I want clear messages when something fails, so that I know my progress was not saved.

## Use cases

| Use case | Actor | Main flow | Result |
|---|---|---|---|
| UC1 Connect tracker | Reader | Open Connection, paste the MockAPI base URL, press Test & connect | The app checks `/entries` and `/lists`, then saves the URL on the device |
| UC2 Find a title | Reader | Type in Discover search or pick format and genre chips | Matching titles from Kitsu |
| UC3 Save a title | Reader | Open a title, choose status, chapter and list, press Add to my library | A new entry in the tracker API |
| UC4 Update progress | Reader | Press +1 chapter, or Edit and Save progress | The entry is updated; reaching the last chapter sets Completed |
| UC5 Remove a title | Reader | Press the trash icon, confirm Remove | The entry is deleted |
| UC6 Manage lists | Reader | Library, Manage, then create, rename or delete a list | Lists are saved; deleting a list keeps its titles as Unfiled |
| UC7 Get suggestions | Reader | Discover, press Suggest what to read next | Five AI picks, or similar titles by genre if the AI is unavailable |
| UC8 Change theme | Reader | Press the theme toggle | System, Light or Dark theme |

## Functional requirements

| ID | Requirement |
|---|---|
| FR1 | The system shall load popular manga and manhwa from Kitsu on the Discover screen. |
| FR2 | The system shall search the catalog by text and filter it by format and genre, 12 titles per page, with Load more. |
| FR3 | The system shall show a title's cover, synopsis, rating, chapter count, publication status and genres. |
| FR4 | The system shall save a title to the tracker API with a status, chapter progress and optional list, using POST. |
| FR5 | The system shall reject a second save of the same title. |
| FR6 | The system shall update progress, status and list of a saved title, using PUT. |
| FR7 | The system shall keep progress a whole number from 0 up to the total chapters when the total is known. |
| FR8 | The system shall set the status to Completed when progress reaches the last known chapter, and move Want to read to Reading on the first +1. |
| FR9 | The system shall delete a saved title after confirmation, using DELETE. |
| FR10 | The system shall create, rename and delete reading lists, with names of 1 to 50 characters and no duplicates. |
| FR11 | When a list is deleted, the system shall first unassign its titles, so no title points to a missing list. |
| FR12 | The system shall filter the library by status and list, search it, and sort it. |
| FR13 | The system shall suggest titles with AI from the library, and fall back to genre picks when the AI fails. |
| FR14 | The system shall check a tracker URL before saving it as the connection. Only HTTPS URLs are accepted. |
| FR15 | The system shall show a clear error with a Try again action when an API call fails. |

## Non-functional requirements

| ID | Category | Requirement |
|---|---|---|
| NFR1 | Reliability | The app never retries a POST, PUT or DELETE on its own, so a save is never sent twice. Reads may retry once. |
| NFR2 | Reliability | Every request has a timeout: 15 seconds, or 12 seconds for AI picks. |
| NFR3 | Reliability | The app never pretends a save worked. API failures show an error, never local fake data. |
| NFR4 | Data quality | Every API response is validated field by field before it is shown. |
| NFR5 | Security | Only HTTPS tracker URLs are accepted. The Gemini API key stays on the server. The AI request sends only titles, statuses and formats. |
| NFR6 | Security | The web app sends basic security headers that stop other sites from framing it. |
| NFR7 | Performance | Catalog results are cached, search waits for typing to stop, and Kitsu requests are spaced about 1.05 s apart. |
| NFR8 | Usability | Light and dark themes with checked text contrast. Screen reader labels on buttons. Motion respects the reduce motion setting. |
| NFR9 | Portability | One JavaScript codebase runs on web, Android and iOS through Expo. |
| NFR10 | Maintainability | Automated tests and lint run in GitHub Actions on every pull request. |

## Hardware and software

To use the app:

- Web: a current Chrome, Edge, Firefox or Safari with internet access. Open https://panelpaw.vercel.app/app
- Android or iOS phone with Expo Go for SDK 58 and internet access.

To develop or run it:

- A computer that runs Node.js 22.13 or newer in 22.x, 24.3 or newer in 24.x, or 26 and newer, plus npm.
- Expo SDK 58, React Native 0.88 and React 19. `npm ci` installs them.
- A MockAPI project with `entries` and `lists` resources ([API_SETUP.md](API_SETUP.md)).
- For AI picks on your own deployment: a Vercel project with the `GEMINI_API_KEY` environment variable.
