#!/usr/bin/env python3
"""Fetch yiyifafa.txt from fafa002/yf2025 via the GitHub API."""

import base64
import json
import os
import pathlib
import urllib.request

URL = "https://api.github.com/repos/fafa002/yf2025/contents/yiyifafa.txt"

req = urllib.request.Request(
    URL,
    headers={
        "Authorization": "Bearer " + os.environ["GH_TOKEN"],
        "Accept": "application/vnd.github+json",
        "User-Agent": "workbuddy",
    },
)
with urllib.request.urlopen(req, timeout=60) as response:
    data = json.load(response)

raw = base64.b64decode(data["content"])
pathlib.Path("yiyifafa_src.txt").write_bytes(raw)
print("fetched", data["size"], "bytes")
