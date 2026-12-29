# tinyq

A small job queue that stores its jobs in one SQLite file. Install with `cargo install tinyq`.

github.com/example/tinyq

## Where it is used

A photo-sharing site runs its thumbnail queue on tinyq, on one small server: each upload enqueues one resize job, and a worker on the same machine takes it.

## Benchmarks

Jobs enqueued and acknowledged per second, one worker, 1 KB payload, median of 7 runs on an 8-core Linux box.

| queue | jobs/s | p99 latency | peak memory |
|---|---|---|---|
| tinyq 0.4 | 18,240 | 3.1 ms | 14 MB |
| tinyq 0.3 | 11,070 | 6.8 ms | 22 MB |
| Redis list | 24,900 | 2.2 ms | 41 MB |
