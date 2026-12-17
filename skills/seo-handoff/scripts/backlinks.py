#!/usr/bin/env python3
"""Backlink summary for a domain: referring domains, backlinks, provider rank.

usage: backlinks.py example.com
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
    parser.add_argument("--ledger", help="append the cost to this file; default $SEO_COST_LEDGER")
    args = parser.parse_args()
    run("backlinks", lambda: get_provider().backlink_summary(args.domain), args.ledger)


if __name__ == "__main__":
    main()
