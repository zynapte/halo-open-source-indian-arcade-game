#!/usr/bin/env python3
"""Split games/word-drop/assets/words.json into sorted parts (words-0.json ... words-N.json).

The game loads the parts in parallel (each is its own small chunk) instead of one 1.4 MB file.
Run it again after editing words.json:  python3 scripts/split-words.py
"""
import json
from pathlib import Path

PARTS = 8
root = Path(__file__).resolve().parent.parent / "games" / "word-drop" / "assets"
words = sorted({w.upper() for w in json.loads((root / "words.json").read_text())})
size = -(-len(words) // PARTS)
for old in root.glob("words-*.json"):
    old.unlink()
for i in range(PARTS):
    part = words[i * size : (i + 1) * size]
    (root / f"words-{i}.json").write_text(json.dumps(part, separators=(",", ":")))
print(f"{len(words)} words in {PARTS} parts of up to {size}")
