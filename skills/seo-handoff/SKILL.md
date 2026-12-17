---
name: seo-handoff
description: Research one website and write a client-ready SEO handoff, a single Markdown brief that names one page to build or fix, the links and site fixes that support it, and the evidence behind each claim, written so a coding agent or developer can carry it out. Use when asked for an SEO report, audit or opportunity brief for a client or prospect site. NOT for re-measuring a site after the work ships.
---

# SEO handoff

Produces one deliverable: `seo-handoff-<domain>-<YYYY-MM-DD>.md`, in the shape
of [TEMPLATE.md](TEMPLATE.md). The reader is the client's developer or coding
agent, and the client's owner, who answers the open questions.

The report recommends **one** page and the few changes that support it. A list
of fifty findings is an audit, and nobody acts on an audit.

## Inputs

Ask for whatever is missing before spending money:

- **Domain.**
- **Who the client sells to, and where** (for example "Ohio personal injury
  attorneys"). This picks the keyword and the market.
- **Tier**, which decides what evidence exists. The report says which it is.
  - **Prospect**: no access to their accounts. Everything comes from the live
    site and third-party data. No Search Console numbers, no index status.
  - **Client**: the owner has granted Search Console access to the credential
    in `GOOGLE_APPLICATION_CREDENTIALS`. First-party data is available.
- **Regulated field?** Legal, medical, financial and insurance marketing have
  advertising rules. If yes, the report needs a Rules section and an approver.
- **Budget** in USD, if there is one.

## Where the data comes from

Run every script from this skill's folder. Each prints compact JSON; the paid
ones include `cost_usd`. Pass `--ledger <scratch>/cost.jsonl` (or set
`SEO_COST_LEDGER`) so every paid call is totalled.

| Data                                          | Command                                                       | Needs                                      | Cost |
| --------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------ | ---- |
| Site audit, redirects, sitemap, pages         | `python3 -I scripts/audit.py https://<domain> --json <file>`, `curl` | nothing                              | free |
| Volume, difficulty, cost per click, intent    | `python3 scripts/keyword_metrics.py "<phrase>" ...`           | `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`  | paid |
| Who ranks for a phrase                        | `python3 scripts/serp.py "<phrase>" --depth 30`               | same                                       | paid |
| What a domain already ranks for               | `python3 scripts/ranked_keywords.py <domain> --limit 10`      | same                                       | paid |
| Referring domains                             | `python3 scripts/backlinks.py <domain>`                       | same                                       | paid |
| Impressions and clicks (client tier)          | `python3 scripts/search_console.py performance --site <property> --start <d> --end <d> --by page` (and `--by query`) | `GOOGLE_APPLICATION_CREDENTIALS` | free |
| Index status (client tier)                    | `python3 scripts/search_console.py inspect --site <property> <url> ...` | same                             | free |

The four paid scripts share one provider interface
([providers/__init__.py](scripts/providers/__init__.py)); the provider is
DataForSEO unless `SEO_PROVIDER` names another. `--location-code` and
`--language-code` default to the United States and English; set them to the
client's market. See [cost notes](#cost) for prices and terms.

**Credentials come from the environment and nowhere else.** Never ask the user
to paste a key, never print one, never write one into a file. A script with a
missing variable prints `{"error":"missing_credential","variable":"<NAME>"}`
and exits 3. Skip that step, carry on with everything that needs no
credential, and list the skipped data under "Not measured" with the variable
that would unlock it. If a script exits 4 (`provider_error`), do the same with
its message. Numbers never come from memory.

## Cost

Before any paid call, run `python3 scripts/estimate.py plan` with the counts you
intend (`--keywords`, `--serps`, `--depth`, `--ranked`, `--backlinks`, and
`--budget` if there is one). Tell the user the estimate. Given a budget, it
keeps steps in the order keywords, ranked, serps, backlinks and names what it
will skip; those go under "Not measured" and the run stays inside the budget.
After the run, `python3 scripts/estimate.py total <ledger>` gives the actual
spend for the Evidence section.

DataForSEO bills per call, from the figures read on its pricing pages on
2026-12-17: a Labs call (keyword metrics, ranked keywords) $0.012 plus
$0.00012 per item; a live Google search $0.002 per 10 results; a backlink
summary about $0.024. A full report with 30 phrases, three live searches at
depth 30 and three backlink summaries is about $0.14. The minimum top-up is $50
and the balance does not expire, so the deposit, not the report, is the real
cost; a prepaid account serves many reports.

**Terms.** DataForSEO's terms (12 June 2026) and its legal FAQ allow its output to be processed
into reports shown to paying clients. They grant no right to pass on the data
untransformed: no raw API responses, no database dumps, no data feed. So the
report carries the figures it argues from, in short tables, and never a pasted
response. Section 7.1 bars using search-result data to compete with the search
engine. Re-read both pages if a year has passed; they are the authority, not
this paragraph.

## Steps

1. **Read the site.** Fetch the pages yourself with `curl`; it is free. Read
   the sitemap and every page in it for a small site, or the homepage, the
   pricing or services page and up to six pages closest to the client's buyer
   for a large one. Check how a slashless URL answers and which pages link to
   the page you end up recommending. Note the title, H1 and H2s of each, the
   calls to action and where they go, and how the site is built as far as the
   HTML shows (framework, analytics, form backends). You have not seen the
   repo: write "seen from the live HTML only, confirm before editing".
2. **Audit.** Run `python3 -I scripts/audit.py https://<domain> --json
   <scratch>/audit.json`. It crawls within robots.txt, reads the sitemap, and
   prints issue counts with examples; the JSON has every URL. Keep only issues
   that affect the recommended page or that have one shared cause.
   `internal-link-redirects`, `temporary-redirect` and
   `linked-only-through-redirect` most often have a shared cause. Title and
   description length notes are never findings.
3. **Estimate** the spend (see Cost) and state what a budget would skip.
4. **Find the phrase.** `ranked_keywords.py` for the domain shows what already
   ranks. Then `keyword_metrics.py` on a shortlist you write from the site's own
   pages. Look for a phrase where the buyer's intent is commercial, the cost per
   click is high, the difficulty is low and no page on the client's site
   targets it. A local phrase with volume "too low to measure" is acceptable
   when its national parent has real demand; say that plainly and set the
   expectation as a few inquiries, not traffic.
5. **Check who ranks.** `serp.py` for the chosen phrase and one or two
   runners-up. If government sites, directories or lookup tools hold page one,
   the phrase is not winnable: record it under "Do not do" with the reason.
   Name the competitors with a dedicated page for the phrase.
6. **Compare authority.** `backlinks.py` for the client and the two closest
   competitors. Report referring domains and say when the comparison is rough.
7. **Client tier only.** `search_console.py performance` for the last three
   months by page and by query; `inspect` for the key pages. Find the page that
   already earns impressions, because links from it matter most.
8. **Build or retarget.** If an existing page already answers the phrase but
   does not name it, the recommendation is to retarget that page: keep its URL,
   and write the new title, description, H1, headings and any summary table
   from facts already on the page. Otherwise it is a new page.
9. **Write the page.** Draft the title, meta description, canonical, H1, every
   H2 and the body copy, a form or call to action, and an analytics event name.
   Draft copy only from what the client's own site already claims.
10. **Write the rest** from the template: the supporting links (which page,
    which sentence, which anchor), the site fixes, the owner questions with a
    default for each, what not to do, and the checklist that defines done.
11. **Close the Evidence section** with the total spend from the ledger, the
    pull date, the provider, and a "Not measured" entry for everything skipped.

## Rules for the report

- **Every claim cites evidence.** A number without an `[E#]` reference is
  removed. Evidence entries say where the number came from and when.
- **Never invent client facts.** No prices, customer counts, testimonials or
  results. Where the copy needs one, it becomes an owner question with a
  default that avoids the claim.
- **Contradictions on the client's site are findings.** If two pages give
  different numbers for the same thing, ask the owner which is right and tell
  the developer to leave it alone until answered.
- **Regulated fields get a Rules section.** State each advertising rule the
  copy has to respect, cite the primary source, and say how it was checked. If
  you read search excerpts and not the rule itself, say that. Name an approver
  as an owner question, with the default "open the PR, do not merge".
- **You are not giving legal advice, and the report says so** wherever it
  restates a rule.
- **No rank promises.** State the expectation honestly, including "too low to
  measure".
- **Sample data in the copy is fictional and labelled.**
- **A lead form posts to a server.** The form's `action` is an endpoint the
  site owns or a form service; the page confirms receipt. A `mailto:` can sit
  beside it as a convenience and is never the only way to send an inquiry, since
  it loses the request for anyone without a mail client.
- **The report says its tier**, prospect or client, in its opening lines.

## Worked example

[examples/seo-handoff-harborview-bikes.example-2026-12-17.md](examples/seo-handoff-harborview-bikes.example-2026-12-17.md)
is a prospect-tier report for a fictional bike shop, where the answer was to
retarget an existing page. Every figure in it is invented.

## Before handing it over

Reread the report as the client's developer with no other context. Each task
must say what to change, where, and how to tell it is done. Then give the user
the file path, the one-sentence recommendation, the dollars spent against the
estimate, what was not measured, and the owner questions that are still open.
