# Handoff: <outcome in one line, e.g. rank example.com for "<phrase>">

Prepared <date> for the coding agent or developer working on <domain>.
References like [E1] point to the Evidence section at the end.
Tier: <prospect or client>. A prospect report has no Search Console numbers or index status.

## Goal

Two or three sentences: the one page to publish, who it is for, and the small
fixes that go with it. Then the reason in two sentences, each with evidence.

## What we know about the codebase

Seen from the live HTML only; the repo was not inspected, so confirm before
editing. Bullets: framework, layout and metadata, analytics, where forms post,
where the app or login lives.

## Rules

Numbered. What the copy must not say or imply, each with its reason and
evidence. Include advertising rules for regulated fields.

## Questions for the owner

Build with the default if there is no answer, and list what you defaulted in
the PR.

| #   | Question | Default |
| --- | -------- | ------- |

## Task 1: Build the page (top priority)

Route, then a table of title, meta description, canonical and H1. Then the
draft copy section by section, the form fields, the analytics event name and
the structured data to keep or add.

## Task 2: Link to the page

| Location | Change |
| -------- | ------ |

Say which link matters most and why, with evidence.

## Task 3: Fix what affects it

Only site issues with one shared cause that touch this page's chances. For
each: what is wrong, the fix, what to exclude, how to confirm.

## Do not do in this PR

Tempting work that is out of scope, each with the reason.

## Done when

A checklist a developer can run: status code, one H1, canonical, sitemap, copy
in the raw HTML, links live, redirects single-hop, form works end to end,
banned phrases absent, mobile and dark mode checked, defaults listed in the PR.

**After deploy (owner):** request indexing, re-run the audit, and what to look
at after 60 to 90 days.

**Expectation:** one honest sentence.

## Evidence

All data pulled <date>. Provider: <name>. Total paid: $<from the cost ledger>.

**[E1] <source>, <window or date>.** What it showed.

**[E<n>] Not measured.** Each data set skipped, why (no credential, over budget, no access in the prospect tier), and the variable or step that would unlock it.
