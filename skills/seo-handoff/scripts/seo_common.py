"""Shared plumbing for the market-data and Search Console scripts. Standard library only."""
import json
import os
import sys
import time
import urllib.error
import urllib.request

MISSING_CREDENTIAL = 3
FAILED = 4


class MissingCredential(Exception):
    def __init__(self, variable, hint=""):
        super().__init__(f"{variable} is not set. {hint}".strip())
        self.variable = variable


class ProviderError(Exception):
    pass


def require_env(name, hint=""):
    value = os.environ.get(name, "")
    if not value:
        raise MissingCredential(name, hint)
    return value


def http_json(method, url, headers=None, body=None, form=None, timeout=60):
    """One JSON request. Raises ProviderError with the status and a trimmed body on failure."""
    data = None
    sent = dict(headers or {})
    if body is not None:
        data = json.dumps(body).encode()
        sent["Content-Type"] = "application/json"
    elif form is not None:
        from urllib.parse import urlencode
        data = urlencode(form).encode()
        sent["Content-Type"] = "application/x-www-form-urlencoded"
    request = urllib.request.Request(url, data=data, headers=sent, method=method)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return json.loads(response.read() or b"null")
    except urllib.error.HTTPError as error:
        raise ProviderError(f"HTTP {error.code} from {url.split('?')[0]}: {error.read(500).decode('utf8', 'replace')}")
    except (urllib.error.URLError, TimeoutError) as error:
        raise ProviderError(f"could not reach {url.split('?')[0]}: {error}")


def record_cost(ledger, script, cost_usd):
    """Append one line to the cost ledger when one is configured."""
    ledger = ledger or os.environ.get("SEO_COST_LEDGER")
    if ledger and cost_usd:
        with open(ledger, "a") as handle:
            handle.write(json.dumps({"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "script": script, "cost_usd": cost_usd}) + "\n")


def run(script, work, ledger=None):
    """Print work()'s dict as compact JSON. A missing credential or provider failure prints a
    JSON error and exits non-zero, so the caller can list the data under "Not measured"."""
    try:
        result = work()
    except MissingCredential as error:
        print(json.dumps({"error": "missing_credential", "variable": error.variable, "message": str(error)}))
        sys.exit(MISSING_CREDENTIAL)
    except ProviderError as error:
        print(json.dumps({"error": "provider_error", "message": str(error)}))
        sys.exit(FAILED)
    record_cost(ledger, script, result.get("cost_usd", 0))
    print(json.dumps(result, separators=(",", ":")))
