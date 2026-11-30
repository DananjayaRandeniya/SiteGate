# SiteGate Backend

Three NestJS services in one monorepo.

| Service | Port |
|---|---|
| worker-service | 3001 |
| access-service | 3002 |
| audit-alert-service | 3003 |

Shared code lives in `libs/contracts`.

## Start the demo

Open Docker Desktop. From the SiteGate repository folder, run:

```bash
cd backend
docker compose up -d --build --wait
```

Open [SiteGate](http://localhost:3000/login) and choose **Site Admin** or
**Site Manager**. On a fresh checkout, Compose creates the Kafka topics and
local sign-in keys automatically.

If your existing Docker project is named `sitegate`, start it with
`docker compose -p sitegate up -d --build --wait`. Use the same `-p sitegate`
option for the other Compose commands in this guide.

### Confirm webhook delivery

Part A, page 13, asks you to show that the repeated-denial alert sends a
webhook. Set `WEBHOOK_URL` in `backend/.env` to a test receiver that the Audit
container can reach, then rerun the Compose startup command. With no URL
configured, alerts still appear in the portal and are logged to the console.

1. Sign in as **Site Admin** and open **Gates**.
2. Use site **S-01**, gate **G-01**, and the same unused credential number
   for three taps. Keep the taps within ten minutes.
3. Open **Alerts** and look for **Repeated access denials**.
4. Check your receiver for a POST with type `REPEATED_DENIAL`.

### Docker and runtime choices

The project uses Node.js 26 and the official `apache/kafka:3.9.0` image in
KRaft mode. These are the team's substitutions for Node.js 20 and
`bitnami/kafka` in the backend brief.

## Run a service locally for development

Requires Node.js 26.

```bash
cd backend
npm install
npm run start:dev access-service
```

Replace `access-service` with the service you want to run, then open its port in the browser (for example `http://localhost:3002`).

## Register a worker

For local development, set a private `WORKER_ADMIN_TOKEN` (at least 32 characters)
in `apps/worker-service/.env` before starting Worker Service. Call
`POST /workers` with `Authorization: Bearer <token>`. The portal's server
should forward this token only after verifying the Site Admin role.

To try the requests in a browser, open [Worker Service Swagger](http://localhost:3001/docs).
Select **Authorize**, enter the token, and use an existing contractor ID in
the registration example.

A successful request returns `201` and the new worker's `id`. A credential
that is already assigned returns `409 CREDENTIAL_IN_USE`.

If the API returns `503 REGISTRATION_EVENT_UNCONFIRMED`, the worker was saved.
Use the response's `correlationId` to find the worker ID and unconfirmed topic
in the service logs. Before replaying anything, check the corresponding Kafka
topics for that worker and correlation ID. Reconcile missing events with the
team using the saved worker record.

## List workers

`GET /workers?page=1&limit=20` returns `items`, `page`, `limit`, `total`, and
`totalPages`. Add `search` for a name or active credential number, or filter by
`status`, `contractorId`, and `siteId`. Archived workers are excluded.

## Tests

```bash
npm run test       # unit tests
npm run test:e2e   # end-to-end tests
```

## Infrastructure

- [Kafka UI](http://localhost:8080)
- [Mongo Express](http://localhost:8081)

From `backend/`, stop the stack with `docker compose down`.
