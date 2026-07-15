# stackpay-backend 🪨

> Indexer + REST/WebSocket API for **StackPay** — turns Soroban payment events into queryable requests, balances, and webhooks.

[![CI](https://github.com/Stack-Rocks/stackpay-backend/actions/workflows/ci.yml/badge.svg)](https://github.com/Stack-Rocks/stackpay-backend/actions)
![TypeScript](https://img.shields.io/badge/lang-TypeScript-blue)
![Node](https://img.shields.io/badge/runtime-Node%2020-339933)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

The **off-chain brain** of StackPay. The contract ([`stackpay-contracts`](https://github.com/Stack-Rocks/stackpay-contracts)) is the source of truth; this service keeps a *materialized view* so the dApp and integrators can query requests, statuses, and history without replaying ledgers.

---

## Table of contents
- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [WebSocket events](#websocket-events)
- [Indexer internals](#indexer-internals)
- [Docker](#docker)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

---

## What it does
1. **Indexes** `request_created`, `request_paid`, `request_cancelled` events from Soroban RPC.
2. **Materializes** request state into PostgreSQL.
3. **Serves** a REST API for the dApp and partners.
4. **Streams** live updates over WebSocket.
5. **Notifies** via webhooks on payment.

## Architecture
```
 Stellar RPC / Horizon
        | poll ledger
        v
 +------------+  events  +--------------+
 |  Indexer   | -------> | PostgreSQL  |
 |  (worker)  |          +------+-------+
 +------------+                 |
                          +-----v------+
                          |  REST API  |<-- dApp / partners
                          | (Express)  |
                          +-----+------+
                                 | publish
                          +-----v------+
                          | WebSocket |
                          | (Socket.IO)|
                          +------------+
```

## Tech stack
- Node.js 20 + TypeScript, Express, Socket.IO
- PostgreSQL 16 (Prisma), Redis 7 (BullMQ)
- `@stellar/stellar-sdk` for RPC/ledger access

## Getting started
```bash
git clone https://github.com/Stack-Rocks/stackpay-backend.git
cd stackpay-backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run dev
```
API at `http://localhost:4000`.

## Configuration
See [`.env.example`](./.env.example):

| Variable | Description |
| --- | --- |
| `PORT` | HTTP port (default `4000`). |
| `DATABASE_URL` | PostgreSQL connection string. |
| `REDIS_URL` | Redis connection string. |
| `STELLAR_RPC_URL` | Soroban RPC endpoint. |
| `STELLAR_NETWORK` | `testnet` \| `mainnet`. |
| `CONTRACT_PAYMENT` | Deployed PaymentRequest contract address. |
| `START_LEDGER` | Ledger to begin indexing from. |

## API reference
Base: `http://localhost:4000/api/v1`

### Requests
| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/requests` | List requests (filter `payee`, `payer`, `status`, `asset`). |
| `GET` | `/requests/:id` | Get a request + on-chain status. |
| `GET` | `/requests/:id/history` | Event history. |
| `GET` | `/accounts/:address/requests` | Requests involving an address. |
| `GET` | `/accounts/:address/received` | Total received by an address. |

### Webhooks
| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/webhooks` | Register a URL to notify on `request_paid`. |

Example:
```bash
curl http://localhost:4000/api/v1/requests/7
```
```json
{ "id": 7, "payee": "GABC...", "asset": "C...", "amount": "5000000",
  "memo": "Invoice #12", "status": "Paid" }
```

## WebSocket events
Connect to `ws://localhost:4000`. Subscribe to a request room:
```ts
socket.emit("subscribe", { requestId: 7 });
socket.on("request:paid", (p) => console.log(p));
```
Events: `request:created`, `request:paid`, `request:cancelled`.

## Indexer internals
- Polls `getEvents` in contiguous ledger windows; resumable via a stored `last_ledger` cursor.
- Maps events to DB upserts keyed by `contract + request_id`.
- Idempotent — safe to run a single worker replica.

## Docker
```bash
docker compose up --build
```

## Testing
```bash
npm run test        # vitest (PG via testcontainers)
npm run test:e2e    # against local soroban sandbox
```

## Deployment
Stateless API behind any Node host; one long-running indexer worker; managed Postgres + Redis.

## Contributing
Part of the **Stellar Wave Program** on Drips. Look for `Stellar Wave` / `Good first issue`. Run `npm run lint && npm run test` before a PR.

## License
[MIT](./LICENSE).
