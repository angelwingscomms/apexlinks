# red — marketing plan

Written 2026-10-17 by the planner session, for Ed and for any agent that makes red's videos,
posts and launches. Read `docs/like-minds.md` first: it holds the product decisions and the
research this plan leans on. Every claim in red's marketing must stay inside what that research
supports (see "Claims we may and may not make").

## 1. The one sentence

**red: meet people who get you.**

Not "omegle with AI", not a dating app, not "find your tribe". red is the place you go to meet
someone who sees things the way you do, right now, and keep them.

## 2. The idea only red can own: the red thread

There is an old East Asian story of the red thread of fate: an invisible red cord ties together
people who are meant to meet, and it can stretch or tangle but never break. red's name and its
colour are that thread. Every film, still and screen can carry one red line that runs from one
person to another across the world, and lands on the word red. It is ownable (cover the logo and
the line still says red), it explains the product without a word (a line between two people who
match), and it turns "random chat" into "the person you were always going to meet".

Brand line: **you were always going to meet them. red makes it tonight.**

Use the thread for friendship, never romance: two friends, two strangers laughing at the same
thing, a girl and a girl, a guy and a guy, a 19-year-old in Lagos and a 23-year-old in Lisbon.

## 3. Who it is for, in order

1. **"nobody gets me" people, 18-30, anywhere.** Introverts, deep thinkers, people who hate small
   talk, people who feel lonely in full rooms. Biggest group, strongest emotion.
2. **Omegle people.** They miss one-tap chats with strangers and already search for alternatives.
   red is that, without the luck and with a free gender filter.
3. **Girls who want to talk to girls** (and guys who want to talk to guys, and everyone who wants
   to choose). Other apps charge for this; red does not.
4. **People starting over:** moved city, new at university, working remotely, just out of a long
   relationship.
5. **Worldview tribes:** people who want someone who thinks like them about faith, philosophy,
   ambition, art, freedom, family, the future.

## 4. What we say (pillars)

| pillar              | the line                                                 | the proof we show                                  |
| ------------------- | -------------------------------------------------------- | -------------------------------------------------- |
| gets you            | red matches how you see things, not just a list of likes | the match line that says why two people met        |
| now                 | one tap, one real person, voice or video                 | the start button and a real connection             |
| free filter         | meet girls, guys or anyone, free                         | the "meet: anyone · girls · guys" tap              |
| it gets to know you | talk to red and it writes who you are                    | the description writing itself while someone talks |
| no small talk       | questions and games that go deeper                       | a closer card and two honest answers               |
| say it anonymously  | post what you feel, find who feels the same              | "posts like me" turning up a stranger's words      |

## 5. Claims we may and may not make

From the research notes (2026-10-17). Breaking these makes red look like every other app.

- May: "loneliness is linked to over 871,000 deaths a year" (WHO Commission on Social Connection,
  2025). "About 1 in 4 people feel lonely" (Gallup and Meta, 2023, 142 countries: 24%).
- May: "people enjoy deep talks with strangers more than they expect" (Kardas, Kumar & Epley,
  2022: twelve experiments, 1,800+ people). "We like people who see things like we do" (decades
  of similarity research; Byrne; Montoya et al. 2008).
- May: "it can take around 90 hours to turn a stranger into a friend" only as "around 94 hours for
  adults to become casual friends" (Hall 2019), and never as a precise promise.
- May not: "science says worldview matters more than interests" (no head-to-head evidence).
- May not: invent users, quotes, reviews, match rates or stories presented as real. Dramatised
  scenes are fine when they are plainly scenes.
- May not: imply red is safe from every bad actor. Say what is true: incoming video is veiled
  until you tap, report means you never meet them again.

## 6. Voice

Ed's voice, always: all lowercase, short lines, line breaks used as punctuation, no emoji, no
hype adjectives, no corporate talk. Two modes:

- **aphorism:** "luck is a terrible matchmaker." "you're not weird. you're rare."
- **diagnosis:** name the real thing under the surface and end on a question. "you don't need more
  friends. you need one person who gets it. when did you last talk to them?"

Never: "unlock", "meet X", "the future of", "not just X, it's Y", three one-word sentences in a
row, exclamation marks.

## 7. How it looks and sounds

- Colour: red `#e11d2e` on near-black `#0b0b0c`, warm off-white ink `#ece7dd` (the app's own
  tokens). One accent with one meaning: red is the thread, the connection.
- Type: the app's Space Grotesk for every word. No serifs. The one emphasised word is set in
  red, not italic (the app already does this: "who _gets it_").
- Real UI as proof (screen captures from the live app with QA accounts, never mock-ups shown as
  real), magnified through a camera, not small cards on a void.
- Motion: decelerating arrivals, cuts on motion, no fades between scenes, endings smaller and
  quieter (motionmaxxing rules). Ed likes the Spider-Verse look: bold, graphic, a little
  hand-made. Use that energy for the launch film, not for every post.
- Sound: `~/sfx` first; music only through the `yue2` skill; voice through the `elevenlabs` skill.
  Voice at least 10 LU over music; deliver at -14 LUFS for TikTok, true peak at most -1 dBTP.
  Trending sounds are added inside TikTok at upload, not baked into the file.

## 8. Where, and how often

Zero budget, one person plus agents, so every channel must be cheap to feed.

1. **TikTok (main channel).** One account at launch, 2-3 posts a day, every day for the first 30
   days. A second account after two weeks to test the second-best segment. Formats, in order of
   cost: emotional still slideshows (the `still-tok` skill: words built into the scene), real
   screen demos (talk, the companion writing the description, closer cards), and one or two
   motion films (the launch film below). Post in a tight window so viewers arrive together: the
   queue only feels alive when people are in it at the same time.
2. **Reddit.** Honest, rule-following, value first. Launch posts where self-promotion is allowed
   (r/SideProject, r/InternetIsBeautiful if it fits their rules). Elsewhere, answer people who ask
   for "sites like omegle" or "how do i make friends online" with a real answer that mentions red
   once (the `reddit-hunt` skill drafts these for Ed's approval). Read each subreddit's rules
   before every post.
3. **X.** Build in public in Ed's voice: what shipped today, a screen clip, one honest number. Reply
   to threads about loneliness and omegle (the `x-hunt` skill drafts, Ed approves).
4. **Search.** The blog already has nine guides (rename x2 to red, `plan/lm_core.docs_and_blog`).
   Target "omegle alternative", "talk to strangers", "random video chat with gender filter free",
   "make friends online". The old `plan/seo_domination.plan.json` is stale: rewrite it before
   running it.
5. **Launch days.** Product Hunt and a Show HN once talk video, the companion and posts are live.
   The Show HN story is technical and true: low-bitrate talking-head video tuned for bad networks,
   matching on what people write about themselves, a voice companion that writes your profile.
6. **People Ed knows.** Before any public push, get 50 friends to write their description and do
   one talk in the same evening, so strangers who arrive find people waiting. WhatsApp status
   (`whatsapp-status` skill) with a short clip and one line.

## 9. Growth that lives in the product

- **The match line** ("you both...") is the most shareable thing red makes: a card with the two
  first names, the line, and red.apexlinks.org.
- **"how alike are we?"**: every profile shows "you're NN% alike" to a signed-in viewer
  (`plan/lm_posts.pair_ai_free`). Sharing your profile link becomes a dare to compare.
- **Dare links** (`/d/username`, already live): "i dared you on red".
- **Park and notify** (already live): people who leave are woken in pairs when someone is around.
- Idea for later, not in any plan yet: a nightly **talk hour** (same local time everywhere) so the
  queue is full at least once a day, and every post can say "tonight at 9".

## 10. What we measure

- Activation: a description of 140+ characters, or 3+ minutes with the companion; then a first
  talk.
- Connection (the real goal): a talk that turns into a dm where both people send 9+ messages
  within a week.
- Retention: comes back the next day; comes back in a week.
- Per channel: arrivals by `?ref=` (tiktok, reddit, x, ph, hn, wa). Adding a tiny ref capture on
  arrival is the one tracking change worth making before launch.

## 11. Launch sequence

Day 0 is the day `lm_core` (talk video, filter, description, homepage) is live.

- Days -3 to 0: seed with friends; record real screen captures with the QA accounts; make the
  launch film and the first nine posts.
- Days 1-7: TikTok 2-3 a day, X daily, r/SideProject on day 2. Fix whatever breaks the first talk.
- Days 8-14: Product Hunt and Show HN once the companion and posts ship; second TikTok account;
  keep what the numbers say works.
- Days 15-30: double down on the best format and segment; publish the renamed guides; start the
  talk hour if the queue still feels empty at peak.

## 12. Copy bank

### Homepage

- title: red — meet people who get you
- description: one tap to a voice or video talk with someone picked by how you see things. tell
  red who you are, or let it get to know you. free gender filter, no signup.
- hero: meet people _who get you_.
- under the button: the more you tell red, the closer your match.

### Taglines

1. meet people who get you.
2. you were always going to meet them. red makes it tonight.
3. luck is a terrible matchmaker.
4. someone out there sees it the way you do.
5. skip a thousand small talks.

### Hooks (first line on screen, first second of a video)

1. you're not weird. you're rare. here's where the rare ones are.
2. pov: you finally talk to someone who gets your humour.
3. the friend you need is awake right now. they just don't know you exist.
4. this app made me write who i am, and then found someone like me.
5. omegle is gone. this is what it should have been.
6. girls: you can choose to only meet girls. it's free.
7. i told an ai who i am for ten minutes. it found my people.
8. you don't hate people. you hate small talk.
9. lonely in a full room? read this.
10. two people can like all the same things and still not get each other.
11. what if you didn't have to bump into your best friend by luck.
12. the question that made a stranger tell me everything.
13. i posted how i felt, anonymously. someone felt the same.
14. never have i ever met someone who thinks exactly like me. until.
15. tell me you overthink without telling me you overthink.
16. this is how long it takes to make a friend. (then the number, cited)
17. you moved cities. your people didn't come with you.
18. stop waiting for the right party.
19. a voice that asks about you and actually listens.
20. 1 in 4 people feel lonely. you're in good company.
21. the internet was supposed to help us find our people.
22. same playlist. different planet.
23. what do you believe that most people around you don't?
24. press one button. talk to someone who thinks like you.
25. this is for the people who always end up the listener.
26. you don't need more followers. you need one person.
27. i asked a stranger the deepest question i know.
28. free gender filter. no catch.
29. the red thread is real. it just needed a website.

### Captions (TikTok, under 125 characters first line, then the link)

- meet people who get you. one tap, voice or video. red.apexlinks.org
- tell it who you are. it finds people like you. free. red.apexlinks.org
- girls, guys or anyone. free filter. red.apexlinks.org

### Reddit (r/SideProject), draft

title: i built a free omegle alternative that matches you by what you write about yourself

body: omegle is gone, and the alternatives either charge for a gender filter or match you at
random. red pairs you with whoever is waiting and closest to you, by what you wrote about how you
see things (or what a voice companion learned talking to you). voice or video, free gender filter,
no signup. it's early and i'd love to know what breaks. red.apexlinks.org

### Product Hunt

- name: red
- tagline: meet people who get you
- description: one tap to a voice or video talk with someone who sees things like you. tell red
  who you are, or talk to it and let it write your description. free gender filter. anonymous
  posts you can search by feeling. games that go deeper than small talk.

### Show HN

Show HN: red — random talk that matches on what you write about yourself

### X, first nine posts (Ed's voice)

1. built a place to meet people who get you. one button, voice or video, matched on how you see
   things. red.apexlinks.org
2. the gender filter is free. it should always have been free.
3. you can talk to red for ten minutes and it writes who you are. then it finds people like that.
4. friendship by luck is a broken system. you only meet who happens to be near you.
5. today: incoming video starts blurred until you tap. small thing. matters.
6. people enjoy deep talks with strangers more than they expect. so red starts with a real
   question, not "hey".
7. posts on red are anonymous by default. search them by feeling. "moved cities". "feel unseen".
8. what's one thing you believe that most people around you don't? that's what red matches on.
9. one person who gets you beats a thousand followers. go find them.

## 13. Videos: nine scripts

Each is 9:16, 1080x1920, 30 fps, captions burned in for muted viewing unless noted. "Real UI"
means a capture from the live app with the QA accounts in `docs/tod-qa-context.md`.

1. **the red thread (launch film, 18 s, motion graphics).** A single red line enters from frame
   left, runs across a dark world map of tiny lit windows, threads through two of them on
   opposite sides, pulls them gently together until two phone screens sit side by side showing
   the real match line, then tightens into the word red. Text, at speech pace: "somewhere, someone
   sees it exactly like you." / "you were always going to meet them." / "red makes it tonight."
   End: red.apexlinks.org, held under 1.4 s. Sound: a low string pluck as the thread enters, a soft
   tick for each window, one warm hit when the screens meet, silence before the name.
2. **you're not weird, you're rare (still-tok, 16 s).** Four stills, words built into the scene:
   condensation on a bus window "you laugh at things nobody else gets"; pressed into wet sand "you
   think about things at 3am"; carved in a bench "you'd rather talk about why than what"; light
   through blinds "there are people exactly like that". Card: red. meet people who get you.
3. **omegle, but it gets you (real UI, 15 s).** Hook text 5. Thumb taps start; the match line
   appears; two people laugh (dramatised, labelled scene). Text: "it tells you why you matched."
4. **girls who want to talk to girls (real UI, 9 s).** Hook text 6. One tap on "girls", start,
   connected. Text: "free. always."
5. **it wrote me better than i could (real UI, 21 s).** Screen split: someone talking to the
   companion (voice waveform, captions), and their description filling in, line by line, live.
   Text: "talk for a bit. red writes who you are. then finds people like that."
6. **same playlist, different planet (motion, 12 s).** Two identical interest lists side by side;
   the red thread refuses to join them; it finds a third person with different likes and the same
   answer to "what do you believe that most people around you don't?". No claim beyond: "red
   asks more than what you like."
7. **skip the small talk (real UI, 15 s).** A closer card arrives in a dm: "what do you believe
   that most people around you don't?" Two honest answers appear. Text: "games that go deeper."
8. **post it anonymously (real UI, 15 s).** Someone posts "moved here three months ago and i still
   eat alone". Cut to another person tapping "posts like me" and finding it. A private reply: "same.
   want to talk?" Text: "say what you feel. find who feels the same."
9. **luck is a terrible matchmaker (still-tok, 16 s).** Four stills: "1 in 4 people feel lonely"
   (Gallup and Meta, 2023); "loneliness is linked to over 871,000 deaths a year" (WHO, 2025);
   "people enjoy deep talks with strangers more than they expect"; "your people are awake right
   now". Card: red. Sources named in the caption.

## 14. How an agent makes these videos

Read before making anything, in this order: `~/.agents/skills/creative/SKILL.md`, `viral-video`
(the router), `motionmaxxing` (films, with its gates), `still-tok` (slideshows), `video-edit`,
`sound-design`, `sfx-pack` and `sfx-gen`, `elevenlabs`, `yue2` (the only music source),
`graphic-design`, and their research files in `~/search/` (`creativity-first-principles.md`,
`video-edit-first-principles.md`, `sound-design-first-principles.md`,
`graphic-design-first-principles.md`, `aesthetics-motion-color-shape.md`,
`motion-design-fundamentals.md`, `launch-videos-first-principles.md`,
`opus55-motion-graphics-prompts.md`, `opus55-motion-graphics-x-saves.md`). Open Design is at
`/home/ed/src/open-design`: read `skills/motion-design/SKILL.md`,
`design-templates/hyperframes/SKILL.md`, `design-templates/hyperframes/house-style.md` and
`craft/anti-ai-slop.md` before building there (memory: its default agent needs sign-in, use
claude; HyperFrames: bundle fonts, and gsap.from opacity plus CSS opacity:0 is an error). A
9-second red launch clip already exists at `~/videos/red-launch` (about rooms and the seat game);
these new films replace it as the lead.

Rules: capture real UI only after the feature is live; check the OpenRouter balance before every
paid render (CLAUDE.md, the video key is for video only and never goes into `~/.agents`); keyframes
through `gpt-image-2.5-sunburst`; run `look.py` and `lint.mjs` on every film and quote the numbers in
its `NOTE.md`; Ed reviews before anything is posted (`buffer-post` posts it).

## 15. Research still to run (agents return 2026-10-20)

The growth and competitor research agents stopped at the weekly limit before reporting. When they
are back, resume them (SendMessage to the same agents) to verify: each subreddit's current
self-promotion rule, which omegle alternatives charge for a gender filter today, current TikTok
app-promotion playbooks and posting volumes, and Product Hunt and Show HN timing. Update sections 8
and 11 with what they find.
