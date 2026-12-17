#!/usr/bin/env python3
"""Google Search Console: performance by page or query, and index status for URLs. Free.

usage:
  search_console.py performance --site sc-domain:example.com --start 2026-09-17 --end 2026-12-16 [--by page|query] [--limit 25]
  search_console.py inspect --site sc-domain:example.com URL [URL ...]

Credential: set GOOGLE_APPLICATION_CREDENTIALS to the path of a Google credential file that can
read the property. Two kinds are read:
  service_account   the owner adds its client_email as a user on the property in Search Console;
                    signing the token uses the `openssl` command.
  authorized_user   a refresh-token file made with the webmasters.readonly scope.
Standard library only. Endpoints and fields follow developers.google.com/webmaster-tools/v1 as read on 2026-12-17.
"""
import argparse
import base64
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from seo_common import ProviderError, http_json, require_env, run

SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
QUERY_URL = "https://www.googleapis.com/webmasters/v3/sites/{site}/searchAnalytics/query"
INSPECT_URL = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect"
HINT = "Point it at a service-account or authorized-user JSON file that can read the Search Console property."


def b64url(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def sign_rs256(private_key_pem, message):
    with tempfile.NamedTemporaryFile("w", suffix=".pem") as key:
        os.chmod(key.name, 0o600)
        key.write(private_key_pem)
        key.flush()
        try:
            done = subprocess.run(["openssl", "dgst", "-sha256", "-sign", key.name], input=message, capture_output=True, check=True)
        except (OSError, subprocess.CalledProcessError) as error:
            raise ProviderError(f"could not sign the service-account token with openssl: {error}")
    return done.stdout


def access_token(path=None, post=http_json, now=time.time):
    path = path or require_env("GOOGLE_APPLICATION_CREDENTIALS", HINT)
    try:
        with open(path) as handle:
            credential = json.load(handle)
    except (OSError, ValueError) as error:
        raise ProviderError(f"could not read the credential file named by GOOGLE_APPLICATION_CREDENTIALS: {error}")
    token_uri = credential.get("token_uri", "https://oauth2.googleapis.com/token")
    if credential.get("type") == "service_account":
        issued = int(now())
        claims = {"iss": credential["client_email"], "scope": SCOPE, "aud": token_uri, "iat": issued, "exp": issued + 3600}
        signing_input = (b64url(json.dumps({"alg": "RS256", "typ": "JWT"}).encode()) + "." + b64url(json.dumps(claims).encode())).encode()
        assertion = signing_input.decode() + "." + b64url(sign_rs256(credential["private_key"], signing_input))
        form = {"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion": assertion}
    elif credential.get("type") == "authorized_user":
        form = {"grant_type": "refresh_token", "client_id": credential["client_id"],
                "client_secret": credential["client_secret"], "refresh_token": credential["refresh_token"]}
    else:
        raise ProviderError("the credential file is neither a service_account nor an authorized_user file")
    return post("POST", token_uri, form=form)["access_token"]


def performance(site, start, end, by, limit, token, post=http_json):
    body = {"startDate": start, "endDate": end, "dimensions": [by], "rowLimit": limit}
    response = post("POST", QUERY_URL.format(site=urllib.parse.quote(site, safe="")), {"Authorization": f"Bearer {token}"}, body=body)
    rows = [{by: row["keys"][0], "clicks": row["clicks"], "impressions": row["impressions"],
             "ctr": round(row["ctr"], 4), "position": round(row["position"], 1)} for row in response.get("rows", [])]
    return {"provider": "search_console", "cost_usd": 0, "site": site, "start": start, "end": end, "by": by, "rows": rows}


def inspect(site, urls, token, post=http_json):
    rows = []
    for url in urls:
        response = post("POST", INSPECT_URL, {"Authorization": f"Bearer {token}"}, body={"inspectionUrl": url, "siteUrl": site})
        status = (response.get("inspectionResult") or {}).get("indexStatusResult") or {}
        rows.append({"url": url, "verdict": status.get("verdict"), "coverage": status.get("coverageState"),
                     "last_crawl": status.get("lastCrawlTime"), "google_canonical": status.get("googleCanonical"),
                     "user_canonical": status.get("userCanonical"), "robots": status.get("robotsTxtState"),
                     "indexing": status.get("indexingState"), "fetch": status.get("pageFetchState")})
    return {"provider": "search_console", "cost_usd": 0, "site": site, "rows": rows}


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("performance")
    p.add_argument("--site", required=True, help="sc-domain:example.com or https://example.com/")
    p.add_argument("--start", required=True)
    p.add_argument("--end", required=True)
    p.add_argument("--by", choices=["page", "query"], default="page")
    p.add_argument("--limit", type=int, default=25)
    i = sub.add_parser("inspect")
    i.add_argument("--site", required=True)
    i.add_argument("urls", nargs="+")
    args = parser.parse_args()

    def work():
        token = access_token()
        if args.command == "performance":
            return performance(args.site, args.start, args.end, args.by, args.limit, token)
        return inspect(args.site, args.urls, token)

    run("search_console", work)


if __name__ == "__main__":
    main()
