# Paata

A music player for the browser: full songs, no ads, no account, no key. It has its own name, design and code, and works like the streaming apps people already know.

## Run it

    python3 -m http.server 8000     # open http://localhost:8000/paata/

It also works on GitHub Pages and can be added to a phone's home screen.

## Where the music comes from

Songs stream from [Audius](https://audius.co), an open network where artists upload their own music. Film songs and major-label hits are mostly not there. For those, use "Songs on this device" to add files you own. They stay in the browser and need no internet to play.

## Daily update

Each date gets its own mix of 30 songs, one per artist, with nothing repeated from your last three mixes while there are enough songs. Charts and new releases refresh hourly. No server or schedule is needed: the page checks when it opens, and every minute while it stays open.

## Functions

Home shelves, top songs, genres, search (songs, artists, playlists), liked songs, playlists, followed artists, history, queue with reorder, shuffle, repeat, similar songs when the queue ends, sleep timer, song links, lock-screen controls, keyboard keys (space, n, p, s, /), backup and restore.

Likes and playlists are saved in one browser only. Use "Download a backup" to move them.

Font: Gabarito, SIL Open Font License (`fonts/OFL.txt`).
