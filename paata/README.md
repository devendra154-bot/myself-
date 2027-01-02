# Paata

A music player for the browser for trending Telugu and Tamil songs, updated every day. No account or key. It has its own name, design and code, and works like the streaming apps people already know.

## Run it

    python3 -m http.server 8000     # open http://localhost:8000/paata/

It also works on GitHub Pages and can be added to a phone's home screen.

## Where the music comes from

It has no English or devotional songs, and it plays audio only. New film songs are 30-second clips. Many songs also have a **Play full song** button. Some are listed in `tools/youtube.mjs`; with a free YouTube Data API key saved as the repository secret `YOUTUBE_KEY`, each update searches for 45 more, chart songs first. Only after the button is pressed, YouTube's own player opens with the label's audio upload ("Topic": a still cover, no video). That player must stay visible, may show ads, and phones usually pause it when another app opens. Each daily update drops uploads that stopped playing.

- **Trending Telugu and Tamil songs** come from Apple's daily charts for India, with their own covers. Apple shares only 30-second clips freely, so that is what plays.
- **Search** by film name shows each matching film with all of its songs. It covers this list, your own files, and every Telugu and Tamil song in Apple's catalogue (the words you type are sent to Apple).
- **Old film and folk songs** in Telugu play from start to end from the [Internet Archive](https://archive.org): 1930s films, and folk songs shared under an open licence for non-commercial use.
- **Full Tamil indie songs** are by The PRIME8s, shared under CC BY 3.0 on the Internet Archive.
- **Songs on this device** are files you own. When one matches a clip (same title, and the same film or singer), that song plays in full inside Paata. They stay in the browser and need no internet.

Songs that have no cover show a real painting or old photograph that suits the kind of song, from the Cleveland Museum of Art's free collection (see `pics/CREDITS.md`). Your own music files show the cover stored inside them. 

Songs keep playing when another app is open or the phone is locked. The notification bar and lock screen show the picture, title, seek bar, and previous, pause and next buttons.

Full versions of new film songs need a licence from the music labels. Add files you own under "Songs on this device" to play those in full. Devotional songs are left out (`devotional` in `js/telugu.js`).

## Daily update

`tools/update-telugu.mjs` writes `telugu.json`. The website's GitHub workflow runs it at about 00:13 and 12:13 India time and on every push to `main`. It refreshes both charts, adds more popular songs, and each date gets its own picks. If a source does not answer, the last list stays. GitHub pauses scheduled workflows after 60 days without a commit; turn it on again from the Actions tab.

To refresh by hand: `node paata/tools/update-telugu.mjs`. To change the sources, edit `FULL` and `PEOPLE` in that file. Tests: `node --test paata/test/telugu.test.mjs`.

## Functions

Home shelves, Telugu and Tamil charts, search by song, film or singer, liked songs, playlists, followed artists, history, queue with reorder, shuffle, repeat, similar songs when the queue ends, sleep timer, song links, lock-screen controls, keyboard keys (space, n, p, s, /), backup and restore.

Likes and playlists are saved in one browser only. Use "Download a backup" to move them.

Font: Gabarito, SIL Open Font License (`fonts/OFL.txt`).

**Prabhas songs** and **PSPK songs** list each hero's film songs by film. The album lists are `PRABHAS` and `PSPK` in `js/telugu.js`; each daily update reads those albums again.
