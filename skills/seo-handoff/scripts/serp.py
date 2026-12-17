#!/usr/bin/env python3
"""Live Google organic results for one phrase: position, domain, title, URL.

usage: serp.py "phrase" [--depth 30] [--location-code 2840] [--language-code en]
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from providers import get_provider
from seo_common import run


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("keyword")
    parser.add_argument("--depth", type=int, default=30, help="results to read; billed per 10")
    parser.add_argument("--location-code", type=int, default=2840, help="default 2840, United States")
    parser.add_argument("--language-code", default="en")
    parser.add_argument("--ledger", help="append the cost to this file; default $SEO_COST_LEDGER")
    args = parser.parse_args()
    run("serp", lambda: get_provider().serp(args.keyword, args.depth, args.location_code, args.language_code), args.ledger)


if __name__ == "__main__":
    main()
