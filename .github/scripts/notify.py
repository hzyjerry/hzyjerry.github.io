"""Announce only published Pages URLs changed by this push."""
import json
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET

HOST = "hzyjerry.github.io"
SITE = "https://" + HOST + "/"
FEED = "writing/feed.xml"
HUB = "https://pubsubhubbub.appspot.com/"
INDEXNOW = "https://api.indexnow.org/indexnow"


def changed_paths():
    before, after = os.environ["BASE_SHA"], os.environ["GITHUB_SHA"]
    if not all(re.fullmatch(r"[0-9a-f]{40}", s) for s in (before, after)):
        raise ValueError("Invalid revision")
    endpoint = f"https://api.github.com/repos/hzyjerry/{HOST}/compare/{before}...{after}"
    headers = {"Accept": "application/vnd.github+json"}
    if os.getenv("GH_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GH_TOKEN"]
    with urlopen(Request(endpoint, headers=headers), timeout=20) as response:
        files = json.load(response)["files"]
    return {f["filename"] for f in files if f["status"] != "removed"}


def published_pages():
    for loc in ET.parse("sitemap.xml").iterfind(".//{*}loc"):
        url = loc.text or ""
        if url.startswith(SITE):
            path = url[len(SITE):]
            if re.fullmatch(r"(?:writing/(?:[a-z0-9-]+/)?)?", path):
                yield path + "index.html", url


def live(url, expected):
    try:
        with urlopen(Request(url, headers={"Cache-Control": "no-cache"}), timeout=8) as response:
            return response.url == url and response.read(len(expected)+1) == expected
    except (HTTPError, URLError, TimeoutError):
        return False


def wait_for_pages(checks):
    # A push can start before Pages has deployed it. Never notify about stale files.
    deadline = time.monotonic() + 300
    while True:
        pending = [url for url, data in checks.items() if not live(url, data)]
        if not pending:
            return
        if time.monotonic() >= deadline:
            raise TimeoutError("Waiting for the public version of " + ", ".join(pending))
        time.sleep(30)


def publish(changed):
    pages = {url: Path(path).read_bytes() for path, url in published_pages() if path in changed}
    checks = pages.copy()
    requests = []
    if FEED in changed:
        feed = SITE + FEED
        checks[feed] = Path(FEED).read_bytes()
        body = urlencode({"hub.mode": "publish", "hub.url": feed}).encode()
        requests.append(("WebSub", Request(HUB, data=body)))
    if pages:
        keyfile, = [f for f in Path(".").glob("*.txt") if re.fullmatch(r"[0-9a-f]{32}", f.stem)]
        key = keyfile.stem
        if keyfile.read_text().strip() != key:
            raise ValueError("Invalid IndexNow key file")
        key_url = SITE + keyfile.name
        checks[key_url] = keyfile.read_bytes()
        payload = {"host": HOST, "key": key, "keyLocation": key_url, "urlList": list(pages)}
        requests.append(("IndexNow", Request(INDEXNOW, data=json.dumps(payload).encode(),
                                           headers={"Content-Type": "application/json; charset=utf-8"})))
    if not requests:
        print("No changed public pages or feed")
        return
    wait_for_pages(checks)
    print("Updated pages:", *pages)
    errors = []
    for name, request in requests:
        try:
            with urlopen(request, timeout=20) as response:
                print(name, response.status)
        except (URLError, TimeoutError) as exc:
            errors.append(f"{name}: {exc}")
    if errors:
        raise RuntimeError(", ".join(errors))


if __name__ == "__main__":
    publish(changed_paths())
