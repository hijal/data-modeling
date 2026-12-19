# data-modeling

My practice repo for learning data modeling with Postgres and Sequelize. The example is a small task app (users, projects, tasks, tags).

## Setup

```bash
docker compose up -d
npm install
```

## Scripts

- `npm run anomalies`: same data in one flat table vs. normalized tables. The flat one breaks on updates, deletes and tag search.
- `npm run counter`: 200 writes at once against a stored counter. The naive way loses updates, so there's an atomic version and a `reconcile()` to fix drift.
- `npm run dashboard`: seeds 400k tasks and times counting on every query vs. just reading the counter.
