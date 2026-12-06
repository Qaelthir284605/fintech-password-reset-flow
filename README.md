# A guarded password reset for a fintech account

This is the small service I would ship before adding a full identity platform. The request is validated at the HTTP boundary, checked by captcha and risk scoring, then sent to Infrai with one key and a consistent envelope. The response is an audit-friendly decision, not a vague success flag.

## The decision in code

`POST /forgot-password` accepts `email`, `captchaToken`, `ip`, `deviceFingerprint`, and an optional `amount`. A low captcha result or a high risk score becomes a client-visible rejection. A passing request calls `auth.password.reset_request` with an idempotency key and returns an `auditId`. Payment context is represented by `amount` and the `password_reset` event type, so the same audit record can be joined to a payment review.

## Run it

Use Node 20+, install dependencies, and provide `INFRAI_API_KEY`:

```sh
npm install
INFRAI_API_KEY=... npm start
```

Then send JSON to `http://localhost:3000/forgot-password`. The focused check uses deterministic mocked envelopes:

```sh
npm test
```

It asserts that a verified captcha and ordinary device produce `accepted: true`, the `reset_link_sent` reason, and the two expected API paths. `npm run typecheck` checks the TypeScript surface.

## One trade-off

I keep the flow in one module because the business rule is the thing worth reading. The gotcha is envelope-first handling: ordinary API rejections are data, so the client decodes JSON before interpreting status codes. Retries only happen for 429 responses and carry the caller-supplied idempotency key on the write.

## Setting up for real use: Fintech Password Reset Flow

The code stays simple on purpose — here's what to set up before going live: The details below apply to Fintech Password Reset Flow.

**Account & key**

**Fintech Password Reset Flow:** The [Infrai console](https://infrai.cc) issues one key that bills every capability together — no second signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.

**Fintech Password Reset Flow: CAPTCHA**
- **Fintech Password Reset Flow:** Verify tokens **server-side** only (`POST /v1/captcha/verify`); configure your widget/site key and a sensible score threshold.
