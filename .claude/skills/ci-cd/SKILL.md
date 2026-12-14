---
name: ci-cd
description: Keep the pipeline honest — gates that can fail, environments that differ on purpose, and a deploy that can be rolled back. Use when editing .github/workflows, Vercel project settings, env vars, or a release step.
---

# CI/CD

Harmonised from GitHub Actions templates, deployment pipeline design, secrets
management and GitLab CI patterns. The templates assume a fleet; the principles
hold for two Vercel projects and one workflow.

## Consensus

1. **A gate that cannot fail is decoration.** `npm run check` must fail the PR on
   any red step; steps run in a fixed order with `set -e` semantics.
2. **Environments differ on purpose, and that difference is written down.**
   Preview and production secrets are separate; a variable set in two projects is
   a variable that will drift.
3. **Secrets come from the platform, never from the repo.** No `.env` in git; no
   `echo $SECRET` in a step; no secret in a build log.
4. **Deploys are reproducible.** Pin the commit, pin the Node version, use `npm ci`
   (never `npm install`) so the lockfile is authoritative.
5. **Every deploy has a way back.** Vercel keeps previous deployments; a bad one is
   aliased away, not "fixed forward" at 2am.
6. **Automation proposes; a person disposes.** A job that would change data a user
   can see opens a pull request (the catalogue import). It does not push to main.

## Where the sources disagree

- **Pipeline complexity.** Templates offer multi-stage, matrix, caching, Docker.
  **Call:** two workflows — `check` (types, lint, format, tests, schema, tokens)
  and `catalogue` (weekly import → PR). Anything more is upkeep without a failure
  it would catch.
- **Self-hosted runners vs hosted.** **Call:** hosted, because a runner is another
  machine to secure and this repo has one contributor's worth of jobs.
- **Deploy on every push vs on merge.** **Call:** Vercel builds previews per push
  (useful for review), production only from `main`.

## In this repo

- `.github/workflows/check.yml` — the gate. `apps/mobile` and `apps/cloud` each
  run `npm run check`; a broken test stops the PR.
- `.github/workflows/catalogue.yml` — weekly, Monday 06:00, opens a PR with the
  diff and the reason it needs a human. Only fires from `main`.
- Two Vercel projects: `mtd-app` (static export, own `vercel.json` headers) and
  `mtd-cloud` (Next.js API). `ALLOWED_ORIGINS`, `PUBLIC_API_ORIGIN`, `APP_URL`
  live only in `mtd-cloud`.
- Env changes require a redeploy to take effect. Changing a variable is not
  deploying it — verify with `/api/health` afterwards.

## Checklist

- [ ] The workflow fails when the code is broken (test it by breaking it once).
- [ ] `npm ci`, pinned Node, pinned commit.
- [ ] No secret in YAML, logs, or artifacts.
- [ ] Anything that writes user-visible data opens a PR.
- [ ] After a deploy: hit the health endpoint and confirm the new build answers.
