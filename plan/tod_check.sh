#!/usr/bin/env bash
# svelte-check carries 48 errors on a clean tree (4 of them in the room page), so the gate is
# "no worse overall, and nothing at all in the files this plan touches"; the untracked tests/
# folder belongs to other work and its error count moves on its own, so it is left out
set -uo pipefail
cd "$(dirname "$0")/.."
out=$(pnpm exec svelte-kit sync && pnpm exec svelte-check --tsconfig ./tsconfig.json --output machine 2>&1)
line=$(printf '%s\n' "$out" | grep ' COMPLETED ' | tail -1)
if [ -z "$line" ]; then
	printf '%s\n' "$out" | tail -20
	echo "tod_check: svelte-check printed no COMPLETED line"
	exit 1
fi
errors=$(printf '%s\n' "$out" | grep ' ERROR ' | grep -v ' ERROR "tests/')
total=$(printf '%s\n' "$errors" | grep -c ' ERROR ')
room=$(printf '%s\n' "$errors" | grep -c '~\[handle\]/+page.svelte')
mine=$(printf '%s\n' "$errors" | grep -E 'src/lib/tod\.ts|tod_client|src/lib/seat|seat_client|TodPanel|SeatBar|MessageRow|ChatThread|routes/d/|api/tod|api/seat|server/(tod|seat|chat|group|msg_relay)\.ts|src/lib/types\.ts')
ws=$(pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module ESNext \
	--moduleResolution bundler --types @cloudflare/workers-types --lib ES2022 --allowImportingTsExtensions \
	ws/src/tod_store.ts ws/src/hub.ts ws/src/room.ts 2>&1 | grep -E '^(ws/src/|src/lib/tod|src/lib/seat)')
echo "tod_check: svelte-check $total errors outside tests/ (max 48), room page $room (max 4)"
fail=0
if [ -n "$mine" ]; then
	printf '%s\n' "$mine"
	echo "tod_check: errors in files this plan touches"
	fail=1
fi
if [ -n "$ws" ]; then
	printf '%s\n' "$ws"
	echo "tod_check: ws type errors in game files"
	fail=1
fi
if [ "$total" -gt 48 ] || [ "$room" -gt 4 ]; then
	echo "tod_check: over the baseline"
	fail=1
fi
exit $fail
