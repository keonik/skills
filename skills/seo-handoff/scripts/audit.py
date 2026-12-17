#!/usr/bin/env python3
"""Crawl one site and report SEO issues. Standard library only.

usage: audit.py https://example.com [--max-pages 200] [--delay 0.2] [--json out.json]
"""
import argparse
import collections
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

UA = "seo-handoff-audit/1.0"
THIN_WORDS = 120
TITLE_RANGE = (10, 60)
DESCRIPTION_RANGE = (70, 160)
SKIP_TEXT = {"script", "style", "noscript", "template", "svg"}
CHROME = {"nav", "header", "footer"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


OPENER = urllib.request.build_opener(NoRedirect)


def fetch(url, timeout=20):
    request = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,*/*"})
    try:
        with OPENER.open(request, timeout=timeout) as response:
            return response.status, {k.lower(): v for k, v in response.headers.items()}, response.read(3_000_000)
    except urllib.error.HTTPError as error:
        return error.code, {k.lower(): v for k, v in error.headers.items()}, b""
    except Exception as error:
        return 0, {"x-error": str(error)}, b""


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = None
        self.description = None
        self.canonical = None
        self.robots = ""
        self.headings = []
        self.links = []
        self.images_without_alt = 0
        self.words = 0
        self.main_words = 0
        self.has_main = False
        self._stack = []
        self._capture = None
        self._buffer = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag not in VOID:
            self._stack.append(tag)
        if tag == "main":
            self.has_main = True
        if tag == "title" and self.title is None and "svg" not in self._stack:
            self._capture, self._buffer = "title", []
        elif re.fullmatch(r"h[1-6]", tag):
            self._capture, self._buffer = tag, []
        elif tag == "meta":
            name = (a.get("name") or "").lower()
            if name == "description" and self.description is None:
                self.description = (a.get("content") or "").strip()
            elif name == "robots":
                self.robots = (a.get("content") or "").lower()
        elif tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canonical = a.get("href")
        elif tag == "a" and a.get("href"):
            self.links.append((a["href"], "nofollow" in (a.get("rel") or "").lower()))
        elif tag == "img" and a.get("alt") is None:
            self.images_without_alt += 1

    def handle_endtag(self, tag):
        if self._capture == tag:
            text = " ".join("".join(self._buffer).split())
            if tag == "title":
                self.title = text
            else:
                self.headings.append((int(tag[1]), text))
            self._capture = None
        for index in range(len(self._stack) - 1, -1, -1):
            if self._stack[index] == tag:
                del self._stack[index:]
                break

    def handle_data(self, data):
        if self._capture:
            self._buffer.append(data)
        if SKIP_TEXT.intersection(self._stack) or "body" not in self._stack:
            return
        count = len(data.split())
        if not CHROME.intersection(self._stack):
            self.words += count
            if "main" in self._stack:
                self.main_words += count


def robots_rules(text):
    groups, agents, rules, in_rules = {}, [], [], False
    for line in text.splitlines():
        field, _, value = line.split("#")[0].partition(":")
        field, value = field.strip().lower(), value.strip()
        if field == "user-agent":
            if in_rules:
                agents, rules, in_rules = [], [], False
            agents.append(value.lower())
            groups[value.lower()] = rules
        elif field in ("allow", "disallow") and agents:
            in_rules = True
            if value:
                rules.append((field == "allow", value))
    return groups.get(UA.split("/")[0].lower(), groups.get("*", []))


def allowed(rules, url):
    parts = urllib.parse.urlsplit(url)
    path = parts.path + ("?" + parts.query if parts.query else "")
    best = (0, True)
    for allow, pattern in rules:
        regex = re.escape(pattern).replace(r"\*", ".*")
        regex = regex[:-2] + "$" if regex.endswith(r"\$") else regex
        if re.match(regex, path) and (len(pattern), allow) > best:
            best = (len(pattern), allow)
    return best[1]


def normalise(base, href):
    url = urllib.parse.urljoin(base, href.strip())
    parts = urllib.parse.urlsplit(url)
    if parts.scheme not in ("http", "https"):
        return None
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc.lower(), parts.path or "/", parts.query, ""))


def sitemap_urls(root):
    found, queue, seen = [], [root + "/sitemap.xml", root + "/sitemap-index.xml"], set()
    status, _, body = fetch(root + "/robots.txt")
    if status == 200:
        queue = re.findall(r"(?im)^sitemap:\s*(\S+)", body.decode("utf-8", "replace")) or queue
    while queue and len(seen) < 50:
        url = queue.pop()
        if url in seen:
            continue
        seen.add(url)
        status, _, body = fetch(url)
        if status != 200:
            continue
        locs = re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", body.decode("utf-8", "replace"))
        if b"<sitemapindex" in body:
            queue.extend(locs)
        else:
            found.extend(locs)
    return found


def audit(start, max_pages, delay):
    parts = urllib.parse.urlsplit(start)
    root = f"{parts.scheme}://{parts.netloc}"
    status, _, body = fetch(root + "/robots.txt")
    rules = robots_rules(body.decode("utf-8", "replace")) if status == 200 else []
    in_sitemap = {normalise(root, u) for u in sitemap_urls(root)} - {None}
    start = normalise(root, parts.path or "/")
    queue = collections.deque([start] + sorted(in_sitemap - {start}))
    queued, pages, redirects, inbound, errors = set(queue), {}, {}, collections.defaultdict(set), {}
    blocked, unread = [], 0

    while queue:
        if len(pages) + len(redirects) + len(errors) >= max_pages:
            unread = len(queue)
            break
        url = queue.popleft()
        if urllib.parse.urlsplit(url).path.startswith("/cdn-cgi/"):
            continue
        if not allowed(rules, url):
            blocked.append(url)
            continue
        status, headers, body = fetch(url)
        time.sleep(delay)
        if status in (301, 302, 303, 307, 308):
            target = normalise(url, headers.get("Location") or headers.get("location") or "")
            redirects[url] = (status, target)
            if target and target.startswith(root) and target not in queued:
                queued.add(target)
                queue.append(target)
            continue
        if status != 200:
            errors[url] = status
            continue
        if "html" not in (headers.get("Content-Type") or headers.get("content-type") or ""):
            continue
        page = Page()
        page.feed(body.decode("utf-8", "replace"))
        pages[url] = page
        for href, _nofollow in page.links:
            target = normalise(url, href)
            if not target or not target.startswith(root + "/") and target != root:
                continue
            inbound[target].add(url)
            if target not in queued:
                queued.add(target)
                queue.append(target)

    def final(url, hops=0):
        while url in redirects and hops < 10:
            url, hops = redirects[url][1], hops + 1
        return url, hops

    issues = collections.defaultdict(list)
    add = lambda kind, url, detail=None: issues[kind].append({"url": url, "detail": detail})

    for url, status in errors.items():
        kind = "server-error" if status >= 500 or status == 0 else "broken-page"
        add(kind, url, {"status": status, "linked_from": sorted(inbound[url])[:5]})
        if inbound[url]:
            add("broken-internal-link", url, {"status": status, "linked_from": sorted(inbound[url])[:5]})

    for url, (status, target) in redirects.items():
        _, hops = final(url)
        if hops > 1:
            add("redirect-chain", url, {"hops": hops})
        if inbound[url]:
            add("internal-link-redirects", url, {"status": status, "to": target, "linked_from": len(inbound[url]), "example": sorted(inbound[url])[0]})
            if status in (302, 303, 307):
                add("temporary-redirect", url, {"status": status, "to": target})

    titles, descriptions = collections.defaultdict(list), collections.defaultdict(list)
    for url, page in pages.items():
        words = page.main_words if page.has_main else page.words
        h1s = [text for level, text in page.headings if level == 1]
        canonical = normalise(url, page.canonical) if page.canonical else None
        if "noindex" in page.robots:
            add("noindex-page", url)
        if not page.title:
            add("missing-title", url)
        else:
            titles[page.title].append(url)
            if len(page.title) > TITLE_RANGE[1]:
                add("title-too-long", url, {"length": len(page.title)})
            elif len(page.title) < TITLE_RANGE[0]:
                add("title-too-short", url, {"length": len(page.title)})
        if not page.description:
            add("missing-meta-description", url)
        else:
            descriptions[page.description].append(url)
            if len(page.description) > DESCRIPTION_RANGE[1]:
                add("meta-description-too-long", url, {"length": len(page.description)})
            elif len(page.description) < DESCRIPTION_RANGE[0]:
                add("meta-description-too-short", url, {"length": len(page.description)})
        if not h1s:
            add("missing-h1", url)
        elif len(h1s) > 1:
            add("multiple-h1", url, {"count": len(h1s)})
        levels = [level for level, _ in page.headings]
        if any(b - a > 1 for a, b in zip(levels, levels[1:])):
            add("heading-order-skip", url)
        if words < THIN_WORDS:
            add("thin-content", url, {"words": words})
        if page.images_without_alt:
            add("images-missing-alt", url, {"count": page.images_without_alt})
        if not canonical:
            add("missing-canonical", url)
        elif canonical != url:
            add("canonicalized-page", url, {"canonical": canonical})
        sources = {s for s in inbound[url] if s != url}
        via_redirect = {s for r in redirects if final(r)[0] == url for s in inbound[r]}
        if url != start and not sources and not via_redirect:
            add("orphan-page", url, {"in_sitemap": url in in_sitemap})
        elif url != start and not sources:
            add("linked-only-through-redirect", url)
        if in_sitemap and url not in in_sitemap and "noindex" not in page.robots and canonical == url:
            add("not-in-sitemap", url)
    for title, urls in titles.items():
        if len(urls) > 1:
            add("duplicate-title", urls[0], {"title": title, "urls": urls})
    for description, urls in descriptions.items():
        if len(urls) > 1:
            add("duplicate-meta-description", urls[0], {"urls": urls})
    for url in sorted(in_sitemap):
        if url in redirects or url in errors:
            add("sitemap-url-not-200", url, {"status": redirects.get(url, (errors.get(url),))[0]})

    return {
        "start": start,
        "pages": len(pages),
        "redirects": len(redirects),
        "errors": len(errors),
        "sitemap_urls": len(in_sitemap),
        "blocked_by_robots": len(blocked),
        "urls_not_crawled": unread,
        "issues": issues,
        "page_facts": {
            url: {"title": p.title, "description": p.description, "h1": [t for l, t in p.headings if l == 1],
                  "words": p.main_words if p.has_main else p.words, "inbound": len(inbound[url])}
            for url, p in pages.items()
        },
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("url")
    parser.add_argument("--max-pages", type=int, default=200)
    parser.add_argument("--delay", type=float, default=0.2)
    parser.add_argument("--json")
    args = parser.parse_args()
    report = audit(args.url.rstrip("/"), args.max_pages, args.delay)
    if args.json:
        with open(args.json, "w") as handle:
            json.dump(report, handle, indent=2)
    print(f"{report['start']}: {report['pages']} pages, {report['redirects']} redirects, "
          f"{report['errors']} errors, {report['sitemap_urls']} sitemap URLs, "
          f"{report['blocked_by_robots']} blocked by robots.txt, {report['urls_not_crawled']} not crawled")
    for kind, rows in sorted(report["issues"].items(), key=lambda item: -len(item[1])):
        print(f"{len(rows):4d}  {kind}")
        for row in rows[:3]:
            detail = f"  {json.dumps(row['detail'])}" if row["detail"] else ""
            print(f"        {row['url']}{detail[:150]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
