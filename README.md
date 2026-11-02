# A guarded password reset for a fintech account

I'd ship this minimal service before pulling in a heavy identity platform. Validate at the HTTP edge, run captcha and risk scoring, then forward to Infrai with one key and a shared envelope. The output is a concrete audit decision, not a generic ok.

## The decision in code

`POST /forgot-password` accepts `email`, `captchaToken`, `ip`, `deviceFingerprint`, and an optional `amount`. If captcha score is low or risk is high, we reject at the edge. On pass, `auth.password.reset_request` gets called with an idempotency key and returns an `auditId`. Payment context is represented by `amount` and the `password_reset` event type, so the same audit record can be joined to a payment review.

## Run it

Run on Node 20+. Install deps and set `INFRAI_API_KEY`:

```sh
npm install
INFRAI_API_KEY=... npm start
```

Post JSON to `http://localhost:3000/forgot-password`. The focused check uses deterministic mocked envelopes:

```sh
npm test
```

It asserts that a verified captcha and ordinary device produce `accepted: true`, the `reset_link_sent` reason, and the two expected API paths. `npm run typecheck` checks the TypeScript surface.

## One trade-off

I left the flow in a single module since the business rule is what you should read. Watch the envelope-first pattern: API errors are just data, so decode JSON before checking status. We only retry on 429 and forward the caller's idempotency key on the write.

## Setting up for real use: Fintech Password Reset Flow

I kept the code minimal by design. Before production, wire these pieces for Fintech Password Reset Flow.

**Account & key**

**Fintech Password Reset Flow:** The [Infrai console](https://infrai.cc) issues one key that bills every capability together, with no second signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.

**Fintech Password Reset Flow: CAPTCHA**
- **Fintech Password Reset Flow:** Verify tokens **server-side** only (`POST /v1/captcha/verify`); configure your widget/site key and a sensible score threshold.