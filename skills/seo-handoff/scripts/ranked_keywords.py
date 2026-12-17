#!/usr/bin/env python3
"""What a domain already ranks for in Google: phrase, position, URL, monthly volume.

usage: ranked_keywords.py example.com [--limit 10] [--location-code 2840] [--language-code en]
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from providers import get_provider
from seo_common import run


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("domain")
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument("--location-code", type=int, default=2840, help="default 2840, United States")
    parser.add_argument("--language-code", default="en")
    parser.add_argument("--ledger", help="append the cost to this file; default $SEO_COST_LEDGER")
    args = parser.parse_args()
    run("ranked_keywords", lambda: get_provider().ranked_keywords(args.domain, args.limit, args.location_code, args.language_code), args.ledger)


if __name__ == "__main__":
    main()
