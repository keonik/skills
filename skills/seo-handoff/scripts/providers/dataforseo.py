"""DataForSEO client. Endpoints, request fields and response shapes follow
https://docs.dataforseo.com/v3/ as read on 2026-12-17; prices follow https://dataforseo.com/pricing.
Credentials come from DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD (the API login and API password
from https://app.dataforseo.com/api-access, not the account login)."""
import base64
import math
import re

from seo_common import ProviderError, http_json, require_env

BASE = "https://api.dataforseo.com/v3"
CREDENTIAL_HINT = "Use the API login and API password from https://app.dataforseo.com/api-access."

LABS_TASK, LABS_ITEM = 0.012, 0.00012
SERP_LIVE_PER_PAGE = 0.002
BACKLINKS_TASK, BACKLINKS_ROW = 0.024, 0.000036


def bare_domain(value):
    value = re.sub(r"^https?://", "", value.strip().lower())
    value = value.split("/")[0]
    return value[4:] if value.startswith("www.") else value


class DataForSEO:
    name = "dataforseo"

    def __init__(self, transport=None):
        self._transport = transport

    def _post(self, path, task):
        if self._transport:
            response = self._transport(path, [task])
        else:
            login = require_env("DATAFORSEO_LOGIN", CREDENTIAL_HINT)
            password = require_env("DATAFORSEO_PASSWORD", CREDENTIAL_HINT)
            token = base64.b64encode(f"{login}:{password}".encode()).decode()
            response = http_json("POST", BASE + path, {"Authorization": f"Basic {token}"}, body=[task])
        if response.get("status_code") != 20000:
            raise ProviderError(f"DataForSEO {response.get('status_code')}: {response.get('status_message')}")
        task_result = response["tasks"][0]
        if task_result.get("status_code") != 20000:
            raise ProviderError(f"DataForSEO task {task_result.get('status_code')}: {task_result.get('status_message')}")
        return task_result.get("result") or [], float(response.get("cost") or 0)

    def keyword_metrics(self, keywords, location_code=2840, language_code="en"):
        result, cost = self._post("/dataforseo_labs/google/keyword_overview/live", {
            "keywords": keywords, "location_code": location_code, "language_code": language_code})
        items = (result[0].get("items") if result else None) or []
        rows = []
        for item in items:
            info = item.get("keyword_info") or {}
            rows.append({
                "keyword": item.get("keyword"),
                "search_volume": info.get("search_volume"),
                "difficulty": (item.get("keyword_properties") or {}).get("keyword_difficulty"),
                "cpc": info.get("cpc"),
                "intent": (item.get("search_intent_info") or {}).get("main_intent"),
            })
        seen = {row["keyword"] for row in rows}
        missing = [k for k in keywords if k.lower() not in seen]
        return {"provider": self.name, "cost_usd": cost, "rows": rows, "missing": missing}

    def serp(self, keyword, depth=10, location_code=2840, language_code="en"):
        result, cost = self._post("/serp/google/organic/live/regular", {
            "keyword": keyword, "depth": depth, "location_code": location_code, "language_code": language_code})
        block = result[0] if result else {}
        results = [
            {"position": item.get("rank_group"), "domain": item.get("domain"), "title": item.get("title"), "url": item.get("url")}
            for item in block.get("items") or [] if item.get("type") == "organic"
        ]
        return {"provider": self.name, "cost_usd": cost, "keyword": keyword, "checked_at": block.get("datetime"), "results": results}

    def ranked_keywords(self, domain, limit=10, location_code=2840, language_code="en"):
        result, cost = self._post("/dataforseo_labs/google/ranked_keywords/live", {
            "target": bare_domain(domain), "limit": limit, "item_types": ["organic"],
            "order_by": ["keyword_data.keyword_info.search_volume,desc"],
            "location_code": location_code, "language_code": language_code})
        block = result[0] if result else {}
        rows = []
        for item in block.get("items") or []:
            keyword_data, element = item.get("keyword_data") or {}, (item.get("ranked_serp_element") or {}).get("serp_item") or {}
            rows.append({
                "keyword": keyword_data.get("keyword"),
                "position": element.get("rank_group"),
                "url": element.get("url"),
                "search_volume": (keyword_data.get("keyword_info") or {}).get("search_volume"),
            })
        return {"provider": self.name, "cost_usd": cost, "domain": bare_domain(domain), "total": block.get("total_count", 0), "rows": rows}

    def backlink_summary(self, domain):
        result, cost = self._post("/backlinks/summary/live", {"target": bare_domain(domain), "include_subdomains": True})
        block = result[0] if result else {}
        return {
            "provider": self.name, "cost_usd": cost, "domain": bare_domain(domain),
            "referring_domains": block.get("referring_domains"),
            "referring_main_domains": block.get("referring_main_domains"),
            "backlinks": block.get("backlinks"), "rank": block.get("rank"),
        }

    def price(self, call, **params):
        if call == "keyword_metrics":
            return LABS_TASK + LABS_ITEM * params.get("count", 1)
        if call == "serp":
            return SERP_LIVE_PER_PAGE * math.ceil(params.get("depth", 10) / 10)
        if call == "ranked_keywords":
            return LABS_TASK + LABS_ITEM * params.get("limit", 10)
        if call == "backlink_summary":
            return BACKLINKS_TASK + BACKLINKS_ROW
        raise ValueError(call)
