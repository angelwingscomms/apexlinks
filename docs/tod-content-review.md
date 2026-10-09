# truth or dare content review

date: 2026-10-09. completed substep: `prompt_bank.editorial_finish`.

## inventory

| property                                   | observed value                                                 |
| ------------------------------------------ | -------------------------------------------------------------- |
| bank version                               | 1                                                              |
| total prompts                              | 1080                                                           |
| truths / dares                             | 540 / 540                                                      |
| platonic truths / explicit truths          | 270 / 270                                                      |
| platonic dares / explicit dares            | 270 / 270                                                      |
| unique ids / unique texts                  | 1080 / 1080                                                    |
| javascript text length, minimum / maximum  | 43 / 130                                                       |
| limit violations / unexpanded placeholders | 0 / 0                                                          |
| requirement                                | all 1080 use `a`: actual written answer/output                 |
| retained id ranges                         | tp-001..tp-270, te-001..te-270, dp-001..dp-270, de-001..de-270 |

sha256 of `JSON.stringify(tod_prompts)`, in export order: `6bbc13e31922fff1177d33a4bb4e040c44d99601c2c692f023f28b0ee783114e`.

## full-bank editorial audit

all 1080 generated prompt texts were inspected, covering every topic/frame combination in all four banks; affected combinations were inspected again after wording fixes. This is an editorial source review, not a browser or Julia inference evaluation.

| reviewed range | content and outcome                                                                                                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| tp-001..tp-270 | 27 everyday topics with 10 conversational questions each; food, music, games, movies, hobbies, humor and ambitions replace repeated reflective worksheets. Noun phrases fit every frame. |
| te-001..te-270 | 27 adult topics with 10 questions each; sexual attraction, desire, kissing, touch, fantasies, sexting and intimacy are direct but non-graphic. No graphic descriptions are requested.    |
| dp-001..dp-270 | 27 playful scenarios with 10 written challenges each; invented headlines, six-word stories, slogans, poems, movie pitches, dialogue, mock reviews, commentary, excuses and invitations.  |
| de-001..de-270 | 27 fictional/consenting-adult scenarios with 10 non-graphic written challenges each; no real-world sexual act, media, proof or third-party participation is required.                    |

corrections made:

- replaced embedded what/how clauses with noun topics and removed nested conversation-about-conversation constructions.
- replaced preference/ideal-version questions that were awkward with fears or mistakes with topic-neutral questions about stories, standout details and misconceptions.
- separated platonic and explicit dare frames so playful reviews/headlines do not turn intimacy boundaries into negative reviews.
- every dare specifies written output; `done` alone does not supply it. Line/word constraints are clear and feasible within the 1800-character answer limit.
- adult dare topics expressly name fictional adults or consenting adults; childhood topics occur only in the platonic bank.
- no prompt asks for private images, identifying third-party details, contact with others, purchases, public posting or physical proof. Truth responses can honestly state lack of experience or preference; the content does not require a fabricated confession.
- all identifiers, kinds, category slots, version and output requirements remain stable. Active games retain their stored locked prompt; wording is polished before the feature release, without resetting decks.

## provenance and limits

original project text drafted and revised by Codex for this feature from the agreed specification; no external prompt list was copied. No external content dataset or third-party prompt attribution is required by this authored bank. This is a provenance statement, not a new license grant for the repository.

27 topics × 10 frames per bank deliberately reuse formats. The 1080 texts are distinct; the review does not claim 1080 unrelated question structures. Explicit category means adult sexual subject matter, with non-graphic wording as agreed in the build plan.

judging checks relevance/completeness, never honesty or proof of an action. Neither prompt feasibility nor this editorial review establishes Julia accuracy for word counts, poetry, short answers or adult topics. That evaluation remains the separate unfinished model substep. There are no completion-report dares in this bank.

## checks

inventory was inspected by importing `src/lib/data/tod_prompts.ts` with Node's TypeScript support and computing exact counts, id coverage, text uniqueness, lengths, requirements and the digest above. No unit or integration suite was added or run.

completion gate is run by `plan tod prompt_bank.editorial_finish`: review-document existence/inventory, strict standalone TypeScript, and scoped eslint. Scoped prettier formatting/check and git whitespace review accompany this substep. Browser/model/release gates belong to later substeps.
