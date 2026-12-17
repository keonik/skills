---
status: accepted
summary: The client polls /status every 5 seconds instead of holding a connection open.
governs:
  - src/api/**
---

# The client polls the status endpoint

The dashboard needs fresh job status. We poll `/status` every 5 seconds because the first host we deployed to
dropped long-lived connections. Do not add a socket or server-sent events to `src/api`.
