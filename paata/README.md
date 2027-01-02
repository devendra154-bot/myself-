# Paata

A music player for the browser with full Telugu songs first and a new set every day. No account or key. It has its own name, design and code, and works like the streaming apps people already know.

## Run it

    python3 -m http.server 8000     # open http://localhost:8000/paata/

It also works on GitHub Pages and can be added to a phone's home screen.

## Where the music comes from

Everything is audio inside the app. It has no video and does not use YouTube.

- **Telugu songs** play from start to end from the [Internet Archive](https://archive.org): Annamayya keerthanalu, devotional, Christian and folk songs shared under open licences, and film songs from the 1930s. Some licences are for non-commercial use only. The song menu links to each recording.
- **Other songs** are full songs from [Audius](https://audius.co), where artists upload their own music.
- **Songs on this device** are files you own. They stay in the browser and need no internet.

Songs that have no cover show a real painting or old photograph that suits the kind of song, from the Cleveland Museum of Art's free collection (see `pics/CREDITS.md`). Your own music files show the cover stored inside them. 

Songs keep playing when another app is open or the phone is locked. The notification bar and lock screen show the picture, title, seek bar, and previous, pause and next buttons.

New film songs are not here, because full versions need a licence from the music labels. Add files you own under "Songs on this device" to play those.

## Daily update

`tools/update-telugu.mjs` writes `telugu.json`. The website's GitHub workflow runs it at about 00:13 and 12:13 India time and on every push to `main`. It picks up songs added to the collections, and each date gets its own 30. If a source does not answer, the last list stays. GitHub pauses scheduled workflows after 60 days without a commit; turn it on again from the Actions tab.

To refresh by hand: `node paata/tools/update-telugu.mjs`. To change the collections, edit `FULL` in that file. Tests: `node --test paata/test/telugu.test.mjs`.

## Functions

Home shelves, top songs, genres, search (songs, artists, playlists), liked songs, playlists, followed artists, history, queue with reorder, shuffle, repeat, similar songs when the queue ends, sleep timer, song links, lock-screen controls, keyboard keys (space, n, p, s, /), backup and restore.

Likes and playlists are saved in one browser only. Use "Download a backup" to move them.

Font: Gabarito, SIL Open Font License (`fonts/OFL.txt`).
