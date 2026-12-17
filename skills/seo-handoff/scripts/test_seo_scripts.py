"""Offline tests: run with `python3 -m unittest test_seo_scripts` from this folder.
Fixtures in fixtures/ are hand-written from documented response shapes, not recorded from live calls."""
import json
import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import search_console
from providers.dataforseo import DataForSEO, bare_domain
from seo_common import ProviderError


def fixture(name):
    with open(os.path.join(HERE, "fixtures", name)) as handle:
        return json.load(handle)


def provider(name):
    seen = []

    def transport(path, tasks):
        seen.append((path, tasks))
        return fixture(name)
    client = DataForSEO(transport=transport)
    client.seen = seen
    return client


class DataForSEOTests(unittest.TestCase):
    def test_keyword_metrics_normalised_and_missing_listed(self):
        client = provider("keyword_overview.json")
        out = client.keyword_metrics(["Example Widget Repair", "widget repair near me", "no data phrase"])
        self.assertEqual(out["rows"][0], {"keyword": "example widget repair", "search_volume": 320, "difficulty": 12, "cpc": 4.8, "intent": "commercial"})
        self.assertEqual(out["missing"], ["no data phrase"])
        self.assertEqual(out["cost_usd"], 0.0156)
        self.assertEqual(client.seen[0][0], "/dataforseo_labs/google/keyword_overview/live")

    def test_serp_keeps_only_organic_by_group_rank(self):
        client = provider("serp_regular.json")
        out = client.serp("example widget repair", depth=30)
        self.assertEqual([r["position"] for r in out["results"]], [1, 2])
        self.assertEqual(out["results"][0]["domain"], "one.example")
        self.assertEqual(out["checked_at"], "2026-12-17 12:00:00 +00:00")
        self.assertEqual(client.seen[0][1][0]["depth"], 30)

    def test_ranked_keywords(self):
        client = provider("ranked_keywords.json")
        out = client.ranked_keywords("https://www.example.com/page", limit=2)
        self.assertEqual(client.seen[0][1][0]["target"], "example.com")
        self.assertEqual(out["total"], 7)
        self.assertEqual(out["rows"][0], {"keyword": "widget guide", "position": 14, "url": "https://example.com/guide", "search_volume": 480})

    def test_backlink_summary(self):
        out = provider("backlinks_summary.json").backlink_summary("example.com")
        self.assertEqual((out["referring_domains"], out["backlinks"]), (140, 1500))

    def test_provider_error_names_status(self):
        client = provider("error_insufficient_funds.json")
        with self.assertRaisesRegex(ProviderError, "40200"):
            client.backlink_summary("example.com")

    def test_price(self):
        client = DataForSEO()
        self.assertAlmostEqual(client.price("serp", depth=30), 0.006)
        self.assertAlmostEqual(client.price("keyword_metrics", count=30), 0.0156)

    def test_bare_domain(self):
        self.assertEqual(bare_domain("HTTPS://www.Example.com/a/b"), "example.com")


class SearchConsoleTests(unittest.TestCase):
    def test_performance(self):
        calls = []

        def post(method, url, headers=None, body=None, form=None):
            calls.append((url, body))
            return fixture("gsc_query.json")
        out = search_console.performance("sc-domain:example.com", "2026-09-17", "2026-12-16", "page", 25, "t", post)
        self.assertIn("sc-domain%3Aexample.com/searchAnalytics/query", calls[0][0])
        self.assertEqual(calls[0][1]["dimensions"], ["page"])
        self.assertEqual(out["rows"][0], {"page": "https://example.com/guide", "clicks": 12, "impressions": 900, "ctr": 0.0133, "position": 14.3})

    def test_inspect(self):
        post = lambda *a, **k: fixture("gsc_inspect.json")
        out = search_console.inspect("sc-domain:example.com", ["https://example.com/guide"], "t", post)
        self.assertEqual(out["rows"][0]["verdict"], "PASS")
        self.assertEqual(out["rows"][0]["coverage"], "Submitted and indexed")

    def test_authorized_user_exchange(self):
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as handle:
            json.dump({"type": "authorized_user", "client_id": "i", "client_secret": "s", "refresh_token": "r"}, handle)
        sent = {}

        def post(method, url, headers=None, body=None, form=None):
            sent.update(form)
            return {"access_token": "tok"}
        try:
            self.assertEqual(search_console.access_token(handle.name, post), "tok")
        finally:
            os.unlink(handle.name)
        self.assertEqual(sent["grant_type"], "refresh_token")


class CommandLineTests(unittest.TestCase):
    def run_script(self, *argv, **env):
        clean = {k: v for k, v in os.environ.items() if not k.startswith(("DATAFORSEO", "GOOGLE_APP"))}
        clean.update(env)
        return subprocess.run([sys.executable, os.path.join(HERE, argv[0]), *argv[1:]], capture_output=True, text=True, env=clean)

    def test_missing_credential_names_variable_and_exits_3(self):
        for script in (["keyword_metrics.py", "a"], ["serp.py", "a"], ["ranked_keywords.py", "example.com"], ["backlinks.py", "example.com"]):
            done = self.run_script(*script)
            self.assertEqual(done.returncode, 3, script)
            self.assertEqual(json.loads(done.stdout)["variable"], "DATAFORSEO_LOGIN")

    def test_search_console_missing_credential(self):
        done = self.run_script("search_console.py", "inspect", "--site", "sc-domain:example.com", "https://example.com/")
        self.assertEqual(done.returncode, 3)
        self.assertEqual(json.loads(done.stdout)["variable"], "GOOGLE_APPLICATION_CREDENTIALS")

    def test_estimate_budget_skips_from_the_first_step_that_does_not_fit(self):
        done = self.run_script("estimate.py", "plan", "--budget", "0.05")
        out = json.loads(done.stdout)
        self.assertEqual([s["step"] for s in out["skip_and_list_under_not_measured"]], ["backlink summaries"])
        self.assertLessEqual(out["estimated_usd"], 0.05)

    def test_total_reads_ledger(self):
        with tempfile.NamedTemporaryFile("w", suffix=".jsonl", delete=False) as handle:
            handle.write('{"cost_usd": 0.01}\n{"cost_usd": 0.025}\n')
        try:
            out = json.loads(self.run_script("estimate.py", "total", handle.name).stdout)
        finally:
            os.unlink(handle.name)
        self.assertEqual(out, {"total_usd": 0.035, "paid_calls": 2})


if __name__ == "__main__":
    unittest.main()
