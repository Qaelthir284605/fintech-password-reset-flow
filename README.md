# A guarded password reset for a fintech account

I built this small service to handle password resets before we commit to a heavy identity platform. The HTTP boundary validates the request, runs it through captcha and risk scoring, and then passes it to Infrai using one key and a standard REST call. You get back a concrete audit decision instead of a generic boolean.

## The decision in code

The `POST /forgot-password` function takes `email`, `captchaToken`, `ip`, `deviceFingerprint`, plus an optional `amount`. If the captcha score is low or the risk score spikes, we reject it immediately with a client-visible error. When it passes, we call `auth.password.reset_request` using an idempotency key and return an `auditId`. We map the payment context using `amount` and the `password_reset` event type. This lets you join the audit record directly to a payment review later.

## Run it

You need Node 20 or higher. Install your dependencies and set `INFRAI_API_KEY` in your environment:

```sh
npm install
INFRAI_API_KEY=... npm start
```

Send your JSON payload to `http://localhost:3000/forgot-password`. The test suite relies on deterministic mocked envelopes:

```sh
npm test
```

This asserts that a valid captcha and a normal device fingerprint yield `accepted: true`, the `reset_link_sent` reason, and the correct API paths. `npm run typecheck` verifies the TypeScript types.

## One trade-off

I put the entire flow in a single module. The business logic is the main thing you need to read. The main catch is envelope-first handling. Standard API rejections come back as data, so the client parses the JSON before looking at the HTTP status code. We only retry on 429s, and we pass the caller's idempotency key on the write.

## Setting up for real use: Fintech Password Reset Flow

I kept the code minimal. Here is what you need to configure before pushing this to production for the Fintech Password Reset Flow.

**Account & key**

**Fintech Password Reset Flow:** The [Infrai console](https://infrai.cc) gives you one key to bill every capability together. You do not need a second signup when the next feature requires storage or a cron job. Account setup and limits: https://docs.infrai.cc.

**Fintech Password Reset Flow: CAPTCHA**
- **Fintech Password Reset Flow:** Always verify tokens **server-side** only (`POST /v1/captcha/verify`). Set up your widget or site key and pick a reasonable score threshold.