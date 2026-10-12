#!/usr/bin/env python3
import json
import re
import sys
from pathlib import Path

root = Path('/home/ed/.local/state/red-tod-deck')
strip = re.compile(r'\b(?:tell|show|give|send|paste|describe) me\b')
about = re.compile(r'\b(me|my|us|our|we)\b')
ok = True
for arg in sys.argv[1:]:
	level = int(arg)
	cards = json.loads((root / f'L{level}.json').read_text())
	hits = {'b': 0, 'r': 0}
	for card in cards:
		if card['k'] != 't':
			continue
		if about.search(strip.sub('', card['x'].lower())):
			hits[card['c']] += 1
	print(f"L{level} bt {hits['b']} rt {hits['r']}")
	if hits['b'] < 7 or (level <= 4 and hits['r'] < 4):
		ok = False
sys.exit(0 if ok else 1)
