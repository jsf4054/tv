#!/usr/bin/env python3
"""Convert a TVBox-style name,url list into a standard M3U playlist.

Source format:
    CategoryName,#genre#[,DE=3]
    Channel Name,http://.../stream.m3u8
    Channel Name,http://...,239.1.2.3:1234   (optional multicast field)

Usage:
    python3 convert_yiyifafa.py [source.txt] [output_dir]
"""

from __future__ import annotations

import sys
from pathlib import Path

SRC_DEFAULT = Path("/tmp/yiyifafa_src.txt")
OUT_DEFAULT = Path(__file__).resolve().parent

HEADER = "#EXTM3U"


def is_url(value: str) -> bool:
    v = value.strip()
    return v.startswith(("http://", "https://", "udp://", "rtp://", "rtmp://"))


def convert(src: Path, out_dir: Path) -> tuple[Path, dict]:
    text = src.read_text(encoding="utf-8", errors="replace")

    lines: list[str] = [HEADER]
    stats = {"entries": 0, "genres": 0, "skipped": 0, "multicast": 0}
    group = "默认"

    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue

        if "#genre#" in line:
            group = line.split(",", 1)[0].strip() or "默认"
            stats["genres"] += 1
            lines.append(f"#EXTGRP:{group}")
            continue

        if "," not in line:
            # Junk / comment / promotional lines without a URL field.
            stats["skipped"] += 1
            continue

        name, *rest = (part.strip() for part in line.split(","))
        url = next((part for part in rest if is_url(part)), None)
        if not url or not name:
            stats["skipped"] += 1
            continue

        if len(rest) > 1:
            stats["multicast"] += 1

        safe_name = name.replace(",", "，")
        lines.append(f'#EXTINF:-1 group-title="{group}",{safe_name}')
        lines.append(url)
        stats["entries"] += 1

    out_dir.mkdir(parents=True, exist_ok=True)
    output = out_dir / "yiyifafa.m3u"
    output.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return output, stats


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else SRC_DEFAULT
    out_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else OUT_DEFAULT
    output, s = convert(src, out_dir)
    print(f"source: {src}")
    print(f"entries: {s['entries']}  genres: {s['genres']}  "
          f"skipped: {s['skipped']}  multicast-ish: {s['multicast']}")
    print(f"output: {output}  ({output.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
