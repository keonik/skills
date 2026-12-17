#!/usr/bin/env python3
"""Search volume, difficulty, cost per click and intent for a list of phrases.

usage: keyword_metrics.py "phrase one" "phrase two" ... [--location-code 2840] [--language-code en]
Prints JSON with rows, the phrases the provider had no data for, and cost_usd.
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from providers import get_provider
from seo_common import run


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("keywords", nargs="+")
    parser.add_argument("--location-code", type=int, default=2840, help="default 2840, United States")
    parser.add_argument("--language-code", default="en")
    parser.add_argument("--ledger", help="append the cost to this file; default $SEO_COST_LEDGER")
    args = parser.parse_args()
    run("keyword_metrics", lambda: get_provider().keyword_metrics(args.keywords, args.location_code, args.language_code), args.ledger)


if __name__ == "__main__":
    main()
