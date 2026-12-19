# Meta sync every 12 hours (about 8:45 AM and 8:45 PM IST) for the DevInventor dashboard

Dashboard artifact slug `1a1179a0-fa42-4edd-8dc3-0816e65a391a` (claude-artifacts db tools). Keep this run SHORT: no web search, no other work.

1. `git fetch origin claude/eloquent-gauss-27ecjw && git checkout -q claude/eloquent-gauss-27ecjw` (in the myself- repo).
2. Read, with `as_file: true`, in parallel:
   - `db_query` collection `queue` (limit 100) -> file Q
   - `db_get` `auto/settings` -> file S
   - `db_get` `ig/live` -> file L (note its `version`)
3. `python3 reelgen/auto/meta_sync.py Q S L reelgen/auto/.sync` (missing files are fine: pass the path anyway).
   It publishes ONLY reels the owner approved (queue/post_*), sends queued replies, auto-replies by the owner's rules, and reads followers/posts/comments.
4. `db_write_files` op `set` path `ig/live` file `reelgen/auto/.sync/live.json` with `ifVersion` = L's version (leave ifVersion out if ig/live did not exist).
5. If `reelgen/auto/.sync/done.json` is not `[]`: `db_write` with one `delete` op per entry (path + ifVersion = version).
6. Reply with the one-line JSON summary the script printed. Never post anything that is not in the queue.
