#!/usr/bin/env bash
# exit 0 only when the newest Workers Builds run of HEAD succeeded for both red workers
set -uo pipefail
cd "$(dirname "$0")/.."
head=$(git rev-parse --short HEAD)
fail=0
for tag in 691c488ddb124e4e89c6788eeb6fcfab 8b64bbc47fbc4f2daac28148dbdecd31; do
	state=$(timeout 60 cf builds list --external-script-id "$tag" 2>/dev/null | python3 -c '
import json, sys
text = sys.stdin.read()
start = text.find("[")
builds = json.loads(text[start:]) if start >= 0 else []
mine = [b for b in builds if (b.get("build_trigger_metadata") or {}).get("commit_hash", "").startswith(sys.argv[1])]
mine.sort(key=lambda b: b.get("created_on") or "", reverse=True)
print(" ".join(str(mine[0].get(k)) for k in ("status", "build_outcome")) if mine else "none")
' "$head")
	echo "builds_ok: $tag $head $state"
	[ "$state" = "stopped success" ] || fail=1
done
exit $fail
