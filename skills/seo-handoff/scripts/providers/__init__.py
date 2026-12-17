"""The provider seam. A market-data provider implements the four calls below, each returning
the same normalised dict plus "provider" and "cost_usd". To add one, write providers/<name>.py
with a class of that shape, add it to REGISTRY, and set SEO_PROVIDER=<name>. SKILL.md and the
four scripts do not change.

keyword_metrics(keywords, location_code, language_code)
    -> {"rows": [{"keyword", "search_volume", "difficulty", "cpc", "intent"}], "missing": [keyword]}
serp(keyword, depth, location_code, language_code)
    -> {"keyword", "checked_at", "results": [{"position", "domain", "title", "url"}]}
ranked_keywords(domain, limit, location_code, language_code)
    -> {"domain", "total", "rows": [{"keyword", "position", "url", "search_volume"}]}
backlink_summary(domain)
    -> {"domain", "referring_domains", "referring_main_domains", "backlinks", "rank"}
price(call, **params) -> estimated USD for one call, before it is made
"""
import os

REGISTRY = {"dataforseo": "providers.dataforseo:DataForSEO"}


def get_provider(name=None, transport=None):
    name = name or os.environ.get("SEO_PROVIDER", "dataforseo")
    if name not in REGISTRY:
        raise SystemExit(f"unknown SEO_PROVIDER {name!r}; known: {', '.join(REGISTRY)}")
    module, cls = REGISTRY[name].split(":")
    import importlib
    return getattr(importlib.import_module(module), cls)(transport=transport)
