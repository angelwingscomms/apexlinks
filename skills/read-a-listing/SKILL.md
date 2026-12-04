---
name: read-a-listing
description: Read one apexlinks listing page for its full description, price, place and owner handle, then summarize it or hand the user the link. Use when the user has an apexlinks URL or wants details about a product or service found on the site.
---

# read a listing

A listing lives at `https://apexlinks.org/products/<id>` or `https://apexlinks.org/services/<id>`. Each page is server-rendered text, so no browser is needed.

## How to read one

Fetch the URL with a normal GET, or ask for markdown:

```
GET https://apexlinks.org/services/<id>
Accept: text/markdown
```

The page carries the title, the full description, the price (or "ask price"), the place, and the owner's handle. The owner is messageable at `https://apexlinks.org/@{handle}`.

## What to report

- the title and what is actually offered
- the price exactly as listed, or say "ask price"
- the place, or that it is remote or ships
- the owner handle and the listing URL
- any caveats the description states

## What not to do

- Do not invent availability, condition or delivery terms that the page does not state.
- Do not message the owner; that needs the signed-in human in a browser.
- Do not treat a listing as verified: prices and claims are set by the seller.

## Docs

- API: https://apexlinks.org/docs
- Agent guide: https://apexlinks.org/llms.txt
