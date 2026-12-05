#!/usr/bin/env python3
"""Specfaro live counters: read nginx access logs, write /opt/api-agent/web/deadline/stats.json.

Counts since launch (5 Dec 2026), skipping our own QA (src=internal-qa) and bots:
  repos    distinct public repos scanned (scan page links with ?repo=, plus scan pings carrying r=)
  scans    scan pings, plus scan-page links opened before the first ping existed
  problems lines flagged in counted tiers (breaks/upcoming/eol/reroute), from scan pings
  breaks   of those, lines that fail by Friday or already fail
Scan pings are GET /deadline/beacon.txt?f=files&h=hits&b=breaks&src=..&r=owner/repo (r only for public scans).
Run from cron every 2 minutes. ponytail: rereads all logs each run (a few MB); keep a state file if they grow.
"""
import glob, gzip, json, os, re
from datetime import datetime, timezone
from urllib.parse import urlsplit, parse_qs

SINCE = datetime(2026, 12, 5, tzinfo=timezone.utc)
OUT = "/opt/api-agent/web/deadline/stats.json"
LINE = re.compile(r'\[([^\]]+)\] "GET (\S+) [^"]*" (\d{3}) \S+ "[^"]*" "([^"]*)"')
BOT = re.compile(r"bot|crawl|spider|whatsapp|preview|curl|python|headless|facebookexternalhit|slack|discord|telegram", re.I)
REPO = re.compile(r"^(?:https?://)?(?:www\.)?(?:github\.com/)?([\w-]+/[\w.-]+?)(?:\.git)?/?$", re.I)


def log_lines():
    for f in sorted(glob.glob("/var/log/nginx/access.log*")):
        with (gzip.open if f.endswith(".gz") else open)(f, "rt", errors="replace") as fh:
            yield from fh


def stats(lines):
    repos, pings, loads = set(), [], []
    for line in lines:
        m = LINE.search(line)
        if not m or m.group(3) not in ("200", "304") or BOT.search(m.group(4)):
            continue
        t = datetime.strptime(m.group(1), "%d/%b/%Y:%H:%M:%S %z")
        u = urlsplit(m.group(2))
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        if t < SINCE or q.get("src") == "internal-qa":
            continue
        repo = REPO.match(q.get("r") or q.get("repo") or "")
        if u.path == "/deadline/beacon.txt":
            pings.append((t, q))
        elif u.path in ("/deadline/", "/deadline/index.html") and q.get("repo"):
            loads.append(t)
        else:
            continue
        if repo:
            repos.add(repo.group(1).lower())
    first = min((t for t, _ in pings), default=None)
    num = lambda q, k: int(q[k]) if q.get(k, "").isdigit() else 0
    return {
        "repos": len(repos),
        "scans": len(pings) + sum(1 for t in loads if first is None or t < first),
        "files": sum(num(q, "f") for _, q in pings),
        "problems": sum(num(q, "h") for _, q in pings),
        "breaks": sum(num(q, "b") for _, q in pings),
        "since": SINCE.date().isoformat(),
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }


if __name__ == "__main__":
    import sys
    if sys.argv[1:] == ["--self-check"]:
        ua = '"https://x/" "Mozilla/5.0 Chrome/158"'
        demo = [
            f'1.2.3.4 - - [05/Dec/2026:14:00:00 +0000] "GET /deadline/?repo=Foo/Bar&src=x HTTP/2.0" 200 1 {ua}',
            f'1.2.3.4 - - [05/Dec/2026:15:00:00 +0000] "GET /deadline/beacon.txt?f=40&h=3&b=1&src=x&r=foo/bar HTTP/2.0" 200 0 {ua}',
            f'1.2.3.4 - - [05/Dec/2026:15:01:00 +0000] "GET /deadline/beacon.txt?f=9&h=2&b=0&src=x HTTP/2.0" 200 0 {ua}',
            f'1.2.3.4 - - [05/Dec/2026:15:02:00 +0000] "GET /deadline/beacon.txt?f=9&h=7&b=7&src=internal-qa&r=a/b HTTP/2.0" 200 0 {ua}',
            '1.2.3.4 - - [05/Dec/2026:15:03:00 +0000] "GET /deadline/?repo=c/d HTTP/2.0" 200 1 "-" "WhatsApp/2.2"',
            f'1.2.3.4 - - [04/Dec/2026:15:03:00 +0000] "GET /deadline/?repo=e/f HTTP/2.0" 200 1 {ua}',
        ]
        s = stats(demo)
        assert (s["repos"], s["scans"], s["files"], s["problems"], s["breaks"]) == (1, 3, 49, 5, 1), s
        print("stats self-check ok", s)
    else:
        s = stats(log_lines())
        tmp = OUT + ".tmp"
        with open(tmp, "w") as fh:
            json.dump(s, fh)
        os.replace(tmp, OUT)
