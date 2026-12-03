# apexlinks growth plan

Zero budget, one person plus agents. Every channel has to be cheap to feed and must point at
something a stranger can use the moment they land: a search box, a listing, a room.

## What we are selling (one sentence)

**apexlinks: find what you need from a real person, near you or anywhere, and message them
directly. list what you make or offer for free.**

Not "a marketplace", not "a social network". The promise is the direct message to a real person
with no platform fee in between.

## The things only apexlinks can show

- A listing page with a real person behind it, and a message button.
- A search that understands plain words ("someone to fix my bike").
- Free listing, no commission: the seller keeps everything.
- Rooms and people by interest, so the site is not only transactions.

Every post, video or reply should end on one of those, not on a slogan.

## Channels, in order of cost

### 1. Search (the compounding one)

The site now speaks the language crawlers and agents want: server-rendered text, a Markdown
variant of every page, sitemap, RSS, llms.txt, JSON-LD, an About page, and a named-robots file.
What is left is content and links:

- one guide per real question, written from the query, not from the feature. Existing guides:
  local services, selling what you make, chat rooms, making friends, safety, interests.
- next guides worth writing, each a real search: "how to hire a freelancer without a platform",
  "where to sell handmade things online with no fees", "how to price a service you offer",
  "how to ask for a repair quote", "how to spot a fake seller".
- every guide links to the product page it is about (products, services, rooms, find) and to one
  or two sibling guides.
- listings are the long tail: every seller who lists something adds a page with their words in
  it. The best SEO investment is getting sellers to write specific descriptions.

### 2. The sellers and providers themselves (supply is the flywheel)

Every listing is a shareable page its owner wants to send to their own customers.

- the listing share link is the seller's own marketing; make it their first move ("your link is
  live, send it to a customer").
- when a listing gets its first message, the seller tells someone.
- a "send this to whoever asked" flow (the tell action) turns a waiting buyer into a message.

### 3. Short video (TikTok, Reels, Shorts)

Real screens, real people, one idea per clip, 15-30s.

- "i typed 'someone to fix my bike' and this person answered".
- seller stories: a maker's face, their hands, their listing.
- "free to list, no commission" is the hook that markets itself.

### 4. Communities where the question is already being asked

Reddit, Discord, WhatsApp groups, Facebook groups for small businesses and crafts.

- answer the question fully first, mention apexlinks once, only where the rules allow it.
- r/SideProject, r/smallbusiness, r/handmade, r/Entrepreneur, local city subs, r/InternetIsBeautiful.

### 5. X / Bluesky / LinkedIn, build in public

One honest line a day: what shipped, a screenshot, a number. Reply to people asking "where do I
find X" with a real answer that mentions the site once.

### 6. Launch days

Product Hunt, Show HN ("a free marketplace where search is plain words and the seller keeps
100%"), Indie Hackers. Time them after the first 50 real listings exist, so arrivals find
something.

### 7. Agents and AI answers (new, and cheap)

People increasingly ask an assistant instead of a search box. Being readable by agents is the
same work as SEO here (done in the repo), plus:

- llms.txt with a real "when to use this" section (done).
- being cited in listicles and comparison pages that assistants quote: "free alternatives to
  Fiverr / Etsy / Facebook Marketplace with no fees".
- an is-agentic.com score above 80 once the Cloudflare bot challenge is removed.

## What we measure

- listings created per week, and how many get a first message
- searches per visitor, and the share of searches with a result
- arrivals by channel (a `?ref=` capture on landing is the one tracking change worth making)
- indexation: pages in the sitemap vs pages Google actually holds

## The first 30 days

1. Fix the Cloudflare bot challenge so crawlers and agents are not blocked (see the is-agentic
   report). Nothing below matters if the front door is shut for machines.
2. Seed 20 real listings from people Ed knows, each with a photo and a specific description.
3. Submit the sitemap in Google Search Console and Bing Webmaster Tools; run `pnpm indexnow`
   after every deploy.
4. Publish one guide a week, each linking to the product pages it is about.
5. Post one clip a day for 30 days, every clip ending on a real listing.
6. Launch on Product Hunt and Show HN in week three.
