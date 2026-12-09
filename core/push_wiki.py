"""Save a built set to the wiki as the page BenangMerah:<name>.

Usage: BM_USER=... BM_PASS=... python core/push_wiki.py http://localhost:8765 out.json "Waste 2026"

Use a bot password (Special:BotPasswords) with edit rights only. The page is an
ordinary wiki page, so every rebuild shows up in its history and can be undone.
Human changes live in BenangMerah:<name>/edits and are never overwritten here.
"""
import os
import sys

import requests


def main():
    base, path, name = sys.argv[1].rstrip("/"), sys.argv[2], sys.argv[3]
    api = base + "/api.php"
    s = requests.Session()
    s.headers["User-Agent"] = "BenangMerah/0.1"
    token = s.get(api, params={"action": "query", "meta": "tokens", "type": "login", "format": "json"}).json()
    r = s.post(api, data={"action": "login", "lgname": os.environ["BM_USER"], "lgpassword": os.environ["BM_PASS"],
                          "lgtoken": token["query"]["tokens"]["logintoken"], "format": "json"}).json()
    if r["login"]["result"] != "Success":
        sys.exit("login failed: " + r["login"].get("reason", r["login"]["result"]))
    csrf = s.get(api, params={"action": "query", "meta": "tokens", "format": "json"}).json()["query"]["tokens"]["csrftoken"]
    r = s.post(api, data={"action": "edit", "title": "BenangMerah:" + name, "text": open(path, encoding="utf8").read(),
                          "contentmodel": "json", "summary": "Rebuild groups (machine pass)", "bot": 1,
                          "token": csrf, "format": "json"}).json()
    print(r.get("edit", r))


if __name__ == "__main__":
    main()
