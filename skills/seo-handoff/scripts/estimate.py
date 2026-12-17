#!/usr/bin/env python3
"""Estimate a run's spend before it starts, or total what it did spend.

usage:
  estimate.py plan [--keywords 30] [--serps 3] [--depth 30] [--ranked 1] [--ranked-limit 10]
                   [--backlinks 3] [--budget 1.00]
  estimate.py total LEDGER
plan lists each step's estimated USD and, given --budget, the steps to skip. Steps are kept in
the order keywords, ranked, serps, backlinks; the first that no longer fits and all after it are skipped.
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from providers import get_provider


def plan(args):
    provider = get_provider()
    steps = [
        ("keyword_metrics", "keyword metrics", provider.price("keyword_metrics", count=args.keywords) if args.keywords else 0),
        ("ranked_keywords", "ranked keywords", args.ranked * provider.price("ranked_keywords", limit=args.ranked_limit)),
        ("serp", "live searches", args.serps * provider.price("serp", depth=args.depth)),
        ("backlink_summary", "backlink summaries", args.backlinks * provider.price("backlink_summary")),
    ]
    kept, skipped, spent = [], [], 0.0
    for call, label, cost in steps:
        if cost == 0:
            continue
        over = args.budget is not None and (spent + cost > args.budget or skipped)
        (skipped if over else kept).append({"step": label, "estimated_usd": round(cost, 4)})
        if not over:
            spent += cost
    return {"provider": provider.name, "estimated_usd": round(spent, 4), "budget_usd": args.budget,
            "steps": kept, "skip_and_list_under_not_measured": skipped}


def total(path):
    spent, calls = 0.0, 0
    if os.path.exists(path):
        for line in open(path):
            if line.strip():
                spent += json.loads(line)["cost_usd"]
                calls += 1
    return {"total_usd": round(spent, 4), "paid_calls": calls}


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    p = sub.add_parser("plan")
    p.add_argument("--keywords", type=int, default=30)
    p.add_argument("--serps", type=int, default=3)
    p.add_argument("--depth", type=int, default=30)
    p.add_argument("--ranked", type=int, default=1)
    p.add_argument("--ranked-limit", type=int, default=10)
    p.add_argument("--backlinks", type=int, default=3)
    p.add_argument("--budget", type=float)
    t = sub.add_parser("total")
    t.add_argument("ledger")
    args = parser.parse_args()
    print(json.dumps(plan(args) if args.command == "plan" else total(args.ledger), separators=(",", ":")))


if __name__ == "__main__":
    main()
