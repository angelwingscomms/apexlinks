---
name: apexlinks-search
description: Find products, services and people on apexlinks by plain words, then hand the user a real page or contact. Use when someone needs a local service, something handmade to buy, or a person who shares their interests.
---

# apexlinks search

apexlinks is a free marketplace and chat site: people list products and services, and visitors message them directly. No fee is taken from a sale.

## When to use it

- the user needs a service (repair, design, tutoring, photography, cleaning, coding)
- the user wants to buy something handmade or small-batch
- the user wants to find a person by interest or join a topic room
- the user asks "where can I find someone who..." and a real person is the answer

## How to search

Prefer the MCP tool `search_apexlinks` when the host provides it. Otherwise:

```
GET https://apexlinks.org/ask?q=<what the user needs>&limit=10
```

It returns JSON: `results[]` with `name`, `url`, `kind`, `description`, `price`, `place`, `handle`.

- Use the user's own words, not keywords: "someone to fix a cracked phone screen" works.
- Results are ranked by meaning; if nothing matches, say so and suggest the closest words.
- Give the user the `url` of anything you recommend, not just the name.

## What not to do

- Do not post a listing or message anyone. Those need the signed-in human in a browser.
- Do not invent prices or availability: quote the listing, or say "ask price".
- Do not scrape contact details; the listing page has the owner's handle.
- Do not promise a deal is safe. apexlinks is not a party to it.

## Docs

- API: https://apexlinks.org/docs
- Agent guide: https://apexlinks.org/llms.txt
- Auth: https://apexlinks.org/auth.md
