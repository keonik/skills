# Handoff: rank harborview-bikes.example for "bike repair duluth"

Prepared 2026-12-17 for the coding agent or developer working on harborview-bikes.example.
References like [E1] point to the Evidence section at the end.
Tier: prospect. Search Console is not connected, so there are no impression,
click or index-status numbers [E6].

**This is a fictional example.** The shop, the site and every figure are
invented to show the shape of a report. None of it was measured.

## Goal

Retarget one existing page, `/services/`, at the phrase "bike repair duluth",
add a working inquiry form to it, link to it from the homepage and the
contact page, and fix the internal links that send every click through a
temporary redirect.

The phrase gets 90 searches a month at difficulty 8 [E1], and page one is two
shops with a dedicated page and a directory [E2]. The services page already
lists repairs but never names the phrase or the city in its title or H1 [E4].

## What we know about the codebase

Seen from the live HTML only; the repo was not inspected, so confirm before
editing.

- Static site generated from Markdown; assets under `/assets/` [E4]
- Titles end with ` | Harborview Bikes`
- Sitemap at `/sitemap.xml` with 12 URLs, all with a trailing slash;
  canonicals also use the slash [E4]
- Internal links are written without the slash (`/services`, `/contact`) [E4]
- The contact page has a `mailto:` link and no form [E4]
- No analytics script was visible in the homepage HTML [E4]

## Questions for the owner

Build with the default if there is no answer, and list what you defaulted in
the PR.

| #   | Question                                                  | Default                                                       |
| --- | --------------------------------------------------------- | ------------------------------------------------------------- |
| 1   | Where should inquiry form submissions be sent?            | The shop's existing address, through the form service in Task 1 |
| 2   | Does the shop price repairs? Which prices may be published? | Publish none; say "ask for a quote"                           |
| 3   | Is "Duluth" the whole service area?                       | Yes; name no other town                                       |
| 4   | Will you connect Search Console so the next report has first-party numbers? | Not connected; the recheck uses live search results only |

## Task 1: Retarget the services page (top priority)

**Route:** `/services/` (unchanged)

| Field            | Value                                                                           |
| ---------------- | ------------------------------------------------------------------------------- |
| Title            | `Bike Repair in Duluth: Tune-ups, Flats and Brakes | Harborview Bikes`          |
| Meta description | `Bike repair in Duluth for tune-ups, flat tires, brakes and gears. Ask for a quote.` |
| Canonical        | `https://harborview-bikes.example/services/` (unchanged)                        |
| H1               | `Bike repair in Duluth`                                                         |

Changes to the body, top to bottom:

- **Opening line.** One sentence naming the city and the repairs already listed
  on the page. Add no claim the page does not already make.
- **Headings.** Rename each H2 to carry the service: "Tune-ups", "Flat tire
  repair", "Brake and gear adjustment". Leave the text under them alone.
- **Inquiry form** at the foot of the page: name, phone or email, a one-line
  description of the bike and the problem. It posts to a server endpoint (a
  form service or the site's own handler) and shows a confirmation on success.
  Keep the existing `mailto:` link beside it as a convenience; it is not the
  capture, because it loses the request for anyone without a mail client.
- **Analytics event** on a successful submit: `repair_inquiry_submitted`.

## Task 2: Link to the page

| Location     | Change                                                                  |
| ------------ | ----------------------------------------------------------------------- |
| `/`          | Add one sentence to the intro linking to `/services/` with the anchor "bike repair in Duluth" |
| `/contact/`  | Add one sentence above the address linking with the anchor "repair services" |

The homepage matters most: it is the page the rest of the site links to [E4].

## Task 3: Fix internal URLs

Every internal link omits the trailing slash, and the host answers each one
with a 302 temporary redirect to the slashed URL [E4].

- Write internal links with the trailing slash: nav, footer, cards.
- Change the redirect from 302 to a permanent one (301 or 308).
- Confirm `/sitemap.xml` still answers 200.

## Do not do in this PR

- **Don't target "bike shop duluth".** 210 searches a month [E1], but a map
  pack and directories hold the top results [E2].
- **Don't expand the two thin pages** under `/blog/` [E4]. That is separate work.
- **Don't spend time on title or description length notes** beyond this page.

## Done when

- [ ] `/services/` returns 200 with one H1 and the new title
- [ ] The meta description is 160 characters or fewer
- [ ] The form posts to a server, shows a confirmation, and the owner receives the test submission
- [ ] `repair_inquiry_submitted` fires once per successful submit
- [ ] Both links in Task 2 are live and use the trailing slash
- [ ] No internal link on the homepage, services or contact page lacks the slash
- [ ] A slashless URL returns one permanent redirect
- [ ] The PR lists every default used from the questions table

**After deploy (owner):** request indexing for the page. After 60 to 90 days,
check where it ranks for "bike repair duluth".

**Expectation:** 90 searches a month is small. Expect a few inquiries, not
traffic. Nothing here promises a position.

## Evidence

All data pulled 2026-12-17. Provider: DataForSEO. Total paid: $0.04 of the
$0.05 budget. **Every number below is invented for this example.**

**[E1] Keyword metrics, United States, Duluth phrases.**

| Keyword             | Searches a month | Difficulty | Cost per click | Intent        |
| ------------------- | ---------------- | ---------- | -------------- | ------------- |
| bike repair duluth  | 90               | 8          | $4.10          | transactional |
| bike shop duluth    | 210              | 15         | $2.30          | navigational  |

**[E2] Live Google results for "bike repair duluth", top 30.**
harborview-bikes.example does not appear. Positions 1 to 3: two local shops
with a dedicated repair page and a directory.

**[E3] Ranked keywords for harborview-bikes.example.** Two in total, both brand
phrases at position 1.

**[E4] Live site review, fetched directly 2026-12-17.** Local audit script, 12
sitemap URLs, all 200 with a self-referencing canonical. `/services`,
`/contact` and `/blog` each return 302 to the slashed URL. Only the homepage
links to `/services/`.

**[E5] Authority.** Not pulled: see E6.

**[E6] Not measured.** Backlinks (over budget; the estimate of $0.07 did not
fit in the $0.05 budget). Search Console impressions, clicks and index status
(prospect tier; needs `GOOGLE_APPLICATION_CREDENTIALS`).
