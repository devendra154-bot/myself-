#!/usr/bin/env python3
"""Meta (official Instagram API) sync for the DevInventor dashboard.

Run by the hourly cloud task. The token is never stored here: the network
proxy adds it to requests to graph.facebook.com.

Usage: meta_sync.py QUEUE_FILE SETTINGS_FILE LIVE_FILE OUT_DIR
  QUEUE_FILE    db_query as_file output of the `queue` collection (may be empty/missing)
  SETTINGS_FILE db_get as_file output of auto/settings (may be missing)
  LIVE_FILE     db_get as_file output of ig/live (may be missing)
Writes OUT_DIR/live.json (the new ig/live document) and OUT_DIR/done.json
(queue documents to delete: [{"path","version"}]).

Safety: a reel is published ONLY when the owner approved it in the dashboard
(a queue/post_* document). Nothing else here ever posts.
"""
import json, os, sys, time, urllib.parse, urllib.request, urllib.error

G = 'https://graph.facebook.com/v21.0'
IG = '17841438668007868'
OWN = 'devinventor2010'
LOG = []


def api(path, params=None, method='GET'):
    url, data = G + path, None
    if params and method == 'GET':
        url += '?' + urllib.parse.urlencode(params)
    elif params:
        data = urllib.parse.urlencode(params).encode()
    req = urllib.request.Request(url, data=data, method=method)
    try:
        with urllib.request.urlopen(req, timeout=90) as f:
            return json.load(f)
    except urllib.error.HTTPError as e:
        try:
            return json.loads(e.read() or b'{}')
        except Exception:
            return {'error': {'message': f'HTTP {e.code}'}}
    except Exception as e:  # network
        return {'error': {'message': str(e)}}


def err(r):
    return (r.get('error') or {}).get('message') if isinstance(r, dict) and r.get('error') else None


def rows(path):
    """Read an as_file export: one JSON object per line with id/data/version."""
    out = []
    if not path or not os.path.exists(path):
        return out
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line.startswith('{'):
            continue
        try:
            o = json.loads(line)
        except Exception:
            continue
        if isinstance(o.get('data'), dict):
            out.append(o)
    return out


def publish(item):
    """Create a Reels container, wait for processing, publish. Returns (media_id, permalink)."""
    p = {'media_type': 'REELS', 'video_url': item['url'], 'caption': item.get('cap') or '', 'share_to_feed': 'true'}
    if str(item.get('cover') or '').startswith('https://'):
        p['cover_url'] = item['cover']
    r = api(f'/{IG}/media', p, 'POST')
    if err(r):
        raise RuntimeError(err(r))
    cid = r['id']
    for _ in range(60):  # up to ~10 minutes
        time.sleep(10)
        s = api(f'/{cid}', {'fields': 'status_code,status'})
        code = s.get('status_code')
        if code == 'FINISHED':
            break
        if code in ('ERROR', 'EXPIRED'):
            raise RuntimeError('Instagram could not process the video: ' + str(s.get('status')))
    else:
        raise RuntimeError('Instagram is still processing the video; approve again later')
    r = api(f'/{IG}/media_publish', {'creation_id': cid}, 'POST')
    if err(r):
        raise RuntimeError(err(r))
    mid = r['id']
    link = api(f'/{mid}', {'fields': 'permalink'}).get('permalink', '')
    return mid, link


def rule_for(text, rules):
    t = (text or '').lower()
    for r in rules:
        kw = str(r.get('kw') or '').strip().lower()
        if kw and kw != '*' and kw in t:
            return r
    for r in rules:  # "*" = reply to every comment
        if str(r.get('kw') or '').strip() == '*':
            return r
    return None


def main():
    qf, sf, lf, out = sys.argv[1:5]
    os.makedirs(out, exist_ok=True)
    queue = rows(qf)
    st = (rows(sf) or [{'data': {}}])[0]['data']
    prev = (rows(lf) or [{'data': {}}])[0]['data']
    now = int(time.time() * 1000)
    posted = {k: v for k, v in (prev.get('posted') or {}).items() if now - (v.get('at') or 0) < 14 * 864e5}
    errors = {k: v for k, v in (prev.get('errors') or {}).items() if now - (v.get('at') or 0) < 3 * 864e5}
    done, replied = [], []

    # 1) owner-approved actions from the dashboard
    for q in queue:
        d, path = q['data'], 'queue/' + q['id']
        if d.get('type') == 'post' and d.get('key') and str(d.get('url', '')).startswith('https://'):
            k = d['key']
            if k in posted:
                done.append({'path': path, 'version': q['version']}); continue
            try:
                mid, link = publish(d)
                posted[k] = {'at': int(time.time() * 1000), 'id': mid, 'link': link}
                errors.pop(k, None)
                LOG.append(f'posted {k} -> {mid}')
            except Exception as e:
                errors[k] = {'at': now, 'msg': str(e)[:300]}
                LOG.append(f'post failed {k}: {e}')
            done.append({'path': path, 'version': q['version']})
        elif d.get('type') == 'reply' and d.get('cid') and str(d.get('msg', '')).strip():
            r = api(f"/{d['cid']}/replies", {'message': d['msg'].strip()[:2000]}, 'POST')
            if err(r):
                LOG.append(f"reply failed {d['cid']}: {err(r)}")
            else:
                replied.append(d['cid'])
            done.append({'path': path, 'version': q['version']})
        else:
            done.append({'path': path, 'version': q['version']})

    # 2) account + recent media + comments
    acc = api(f'/{IG}', {'fields': 'followers_count,follows_count,media_count'})
    if err(acc):
        raise SystemExit('Meta API error: ' + err(acc))
    m = api(f'/{IG}/media', {'fields': 'id,caption,permalink,timestamp,like_count,comments_count,media_product_type', 'limit': 12})
    media = []
    for x in m.get('data', []):
        media.append({'id': x['id'], 'date': x.get('timestamp', '')[:10], 'cap': (x.get('caption') or '')[:120], 'link': x.get('permalink', ''),
                      'likes': x.get('like_count', 0), 'comments': x.get('comments_count', 0), 'views': None, 'reach': None})

    # insights need the instagram_manage_insights permission; skip quietly if missing
    insights = True
    for x in media[:6]:
        r = api(f"/{x['id']}/insights", {'metric': 'reach,views'})
        if err(r):
            insights = False; break
        for v in r.get('data', []):
            x[v['name']] = (v.get('values') or [{}])[0].get('value')
    days = []
    if insights:
        r = api(f'/{IG}/insights', {'metric': 'reach', 'period': 'day', 'since': int(time.time()) - 29 * 86400, 'until': int(time.time())})
        for v in (r.get('data') or [{}])[0].get('values', []) if not err(r) else []:
            days.append({'date': v.get('end_time', '')[:10], 'reach': v.get('value', 0)})

    rules = [r for r in (st.get('rules') or []) if str(r.get('kw') or '').strip() and str(r.get('reply') or '').strip()]
    auto = st.get('aReply') is True and rules  # owner replies to comments manually unless aReply is on
    comments, auto_n = [], 0
    for x in media[:10]:
        if not x['comments']:
            continue
        r = api(f"/{x['id']}/comments", {'fields': 'id,text,username,timestamp,replies{username}', 'limit': 50})
        for c in r.get('data', []):
            if c.get('username') == OWN:
                continue
            mine = any(y.get('username') == OWN for y in (c.get('replies') or {}).get('data', [])) or c['id'] in replied
            fresh = c.get('timestamp', '') >= time.strftime('%Y-%m-%d', time.gmtime(time.time() - 7 * 86400))
            if auto and not mine and fresh and auto_n < 25:
                ru = rule_for(c.get('text'), rules)
                if ru:
                    rr = api(f"/{c['id']}/replies", {'message': ru['reply'][:2000]}, 'POST')
                    if not err(rr):
                        mine = True; auto_n += 1; replied.append(c['id'])
            comments.append({'id': c['id'], 'mid': x['id'], 'mcap': x['cap'][:40], 'user': c.get('username', ''), 'text': c.get('text', ''),
                             'ts': c.get('timestamp', ''), 'replied': mine})
    comments.sort(key=lambda c: c['ts'], reverse=True)
    if auto_n:
        LOG.append(f'auto-replied to {auto_n} comment(s)')

    # daily follower history for the dashboard graph (kept here so it grows even when the page is closed)
    today = time.strftime('%Y-%m-%d', time.gmtime(time.time() + 19800))  # Asia/Kolkata
    hist = [h for h in (prev.get('hist') or []) if h.get('date') != today]
    hist.append({'date': today, 'f': acc.get('followers_count', 0), 'posts': acc.get('media_count', 0)})
    hist = sorted(hist, key=lambda h: h['date'])[-90:]
    live = {'hist': hist, 'at': int(time.time() * 1000), 'src': 'meta', 'f': acc.get('followers_count', 0), 'fw': acc.get('follows_count', 0),
            'posts': acc.get('media_count', 0), 'media': media, 'comments': comments[:30], 'days': days, 'insights': insights,
            'posted': posted, 'errors': errors, 'log': LOG[-10:]}
    json.dump(live, open(os.path.join(out, 'live.json'), 'w'), ensure_ascii=False)
    json.dump(done, open(os.path.join(out, 'done.json'), 'w'))
    print(json.dumps({'f': live['f'], 'posts': live['posts'], 'comments': len(comments), 'done': len(done), 'log': LOG}, ensure_ascii=False))


if __name__ == '__main__':
    main()
