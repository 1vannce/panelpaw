# User guide

PanelPaw helps you remember where you stopped in every manga and manhwa you read.

## 1. Open the app

- **Web:** go to https://panelpaw.vercel.app and press the button to open the app, or go straight to https://panelpaw.vercel.app/app
- **Android or iOS:** install Expo Go (SDK 58) and scan the QR code from `npm start` (see the [README](../README.md)).

The app has two tabs at the bottom: **Discover** and **My library**.

## 2. Connect your library

You can browse titles right away. To save titles, connect a tracker first.

1. Press the settings icon at the top of Discover or My library.
2. Paste the tracker API base URL (for example `https://your-project.mockapi.io/api/v1`).
3. Press **Test & connect**. When you see "Connected", press **Open my library**.

The URL is saved on this device only. To set up your own tracker, see [API_SETUP.md](API_SETUP.md).

## 3. Find a title

- Type a name in the search box on **Discover**. On the web, press `/` to jump to search.
- Use the format chips (All titles, Manga, Manhwa) and **Genres** to filter. **Clear filters** resets them.
- Press **Load more titles** at the bottom for more results.
- Press a cover to open its details: synopsis, rating, chapters, publication status and genres.

## 4. Save a title

On the title page:

1. Pick a **Reading status**: Reading, Want to read, Completed, On hold or Dropped.
2. Set your **Chapter progress** with the - and + buttons, or type the number.
3. Pick a **Reading list**, or leave it Unfiled.
4. Press **Add to my library**.

If the title is already saved, the button says **Save progress** instead.

## 5. Track your progress

- Press **+1 chapter** on a title in **My library**, or in the **Continue reading** row on Discover.
- The first +1 on a Want to read title moves it to Reading.
- When you reach the last chapter, the title becomes **Completed** and gets the red 完 ("complete") stamp.
- To change the chapter, status or list by hand, press the pencil icon, then **Save progress**.
- To remove a title, press the trash icon, then **Remove**.

## 6. Organize your library

- Use the status chips, list chips, **Sort by** (Recent, A–Z, Most read) and the search box to find a saved title.
- Press **Manage** next to Reading lists to create, rename or delete a list. Deleting a list keeps its titles; they become Unfiled.

## 7. Get suggestions

On **Discover**, once you have saved at least one title, press **Suggest what to read next**. PanelPaw asks an AI for five titles based on your library and shows them with covers. If the AI is busy, it shows similar titles from your favorite genre instead. Press **Suggest again** for new picks.

## 8. Change the theme

Press the theme button (on Discover and My library) to switch between System, Light and Dark.

## When something goes wrong

| You see | What to do |
|---|---|
| "Connect your library" | Connect a tracker (step 2). |
| "Could not load your library" | Check your internet and press **Try again**, or **Check connection settings**. |
| "Change not saved" | The API did not confirm the change. Press **Try again** after a moment. |
| "Could not load titles" | Kitsu could not be reached. Press **Try again**. |
| "AI picks are unavailable right now" | The genre picks shown still work. Try again later for AI picks. |
