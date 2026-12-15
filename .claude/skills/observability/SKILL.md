---
name: observability
description: Know whether the thing is working without opening a laptop at 3am — health surfaces, real queries, and failures that say why. Use when adding a background job, an endpoint, an alert, or when something is "probably fine".
---

# Observability

Harmonised from SLO implementation, connectivity triage, incident runbooks and
postmortem writing. Most of it assumes dashboards nobody reads; the useful part is
"make the system able to say what is wrong".

## Consensus

1. **Every component has a way to state its own health**, cheaply, without
   authentication for the summary and with a secret for the reason. Here:
   `GET /api/health` → `{ database, mail, push }`.
2. **A health check must fail when unhealthy.** Returning 200 with `"status":
   "unreachable"` inside is how outages get missed; this endpoint returns 503.
3. **Log the shape of a failure, never the payload.** Error code, driver, host —
   not tokens, not email bodies.
4. **The job's own record is the evidence.** Don't infer that the cron ran; query
   `cron.job_run_details` and `net._http_response`.
5. **One alert beats ten dashboards.** Anything that must page a human should be a
   single condition: "no successful worker run in N minutes".
6. **Write the postmortem while the evidence is warm**, in plain sentences: what
   happened, what it cost, what now prevents it.

## Where the sources disagree

- **Metrics/tracing stack.** Upstreams assume Prometheus and spans. **Call:** none
  of it. Two projects, one worker: the database and the response body are the
  telemetry, and a third-party observability tool is another network dependency
  in a product that promises to talk to one origin.
- **SLO percentages.** Meaningless at this scale. **Call:** a functional target —
  "a due reminder is delivered within two minutes of its time, and exactly once".
- **Verbose logging in production.** **Call:** quiet by default, diagnostic on
  demand (`?diagnose=<CRON_SECRET>`), because a log full of PII is a liability.

## The triage order that works here

1. `curl https://api.mtd.name.ng/api/health` — which row is not `ok`?
2. If `database`: `?diagnose=` for driver error and chosen host.
3. If mail is `log`: the API key is missing (remember: `sensitive` reads `""`) or
   the domain is unverified.
4. If reminders are silent: query `net._http_response` for the last few minutes —
   200 with `considered: 0` means nothing was due; 401 means the secret changed;
   nothing at all means the job stopped.
5. Only then read code.

## Checklist

- [ ] New background work has a health signal and a queryable record.
- [ ] Failure paths log a reason, not a payload.
- [ ] The diagnostic path needs a secret; the summary does not.
- [ ] Anything that would wake a person is one condition, written down.
