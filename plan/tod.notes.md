# tod planning notes

- 2026-10-09: Ed requested the plan skill, a complete rewrite reflecting half-done steps, accurate completed substeps, and stopping immediately after the rewrite. No implementation was performed in this rewrite.
- Completion marks were imported from direct source inspection and previous recorded checks, not newly run implementation gates. Steps1–2 are committed; completed later leaves are uncommitted. Parent groups derive status from all children.
- The original plan remains represented by all11 groups, but mixed steps are split into complete implementation leaves and unfinished fixes/proof. Initial d=1 imports preserve completed work rather than rerun it.
- Latest saved build passed. Saved app check47 errors64 warnings includes one subsequently fixed ChatThread diagnostic and unrelated e2e work; do not use historical counts as final verification.
- Known code issues: delete-all excludes initiating uid from relay; archive later succeeds without new history hint; accept clears drafts on turn change; canonical uid_by_username swallows failures; local grade inputs not disposed/progress per chunk; notification seen marker precedes fallible push.
- Model policy is provisional, local automatic grade is not server-verifiable, download ~590MB, no completed supported-device runtime/accuracy evaluation.
- 2026-10-09 editorial_finish complete:1080 unique prompts,270 per kind/category,43–130 chars; preserved version1 and all ids. Audit docs/tod-content-review.md; types/lint gate passed. No browser/model proof claimed.

- 2026-10-09: unfinished work rebalanced from17 broad leaves to40 bounded leaves, each targeting~8000 agent tokens (estimated6000–10000 at the same model/effort/context). All17 completed leaf objects and historical log entries preserved. Original unfinished parent ids retained as groups. Shared QA setup/evidence avoids repeat work; no feature implementation ran.
- 2026-10-09 qa_pair_setup: a localhost7227 uid7471722f..., b IPv6 loopback7227 uid0bff725a..., a2 shares a; local ws8787 confirmed; invite/accept smoke revision1 scores9/9. Reuse docs/tod-qa-context.md. Cold proxy lock cleared on sequential warmup; no reset.
