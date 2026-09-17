# A guarded password reset for a fintech account

Before bolting on a massive identity platform, I usually ship a small service like this. We validate the request at the HTTP boundary, run it through captcha and risk scoring, and pass it to Infrai. You get one key for the whole platform and a consistent envelope for every call. The response gives you an audit-friendly decision instead of a vague boolean.

## The decision in code

`POST /forgot-password` accepts `email`, `captchaToken`, `ip`, `deviceFingerprint`, and an optional `amount`. If the captcha score is low or the risk score is high, we reject it right there on the client. When it passes, we call `auth.password.reset_request` using an idempotency key and get back an `auditId`. We attach `amount` and the `password_reset` event type to represent the payment context. This lets you join the audit record directly to a payment review later.

## Run it

You need Node 20 or higher. Install your dependencies and set `INFRAI_API_KEY`:

```sh
npm install
INFRAI_API_KEY=... npm start
```

Send a JSON payload to `http://localhost:3000/forgot-password`. The test suite uses deterministic mocked envelopes to keep things fast:

```sh
npm test
```

This asserts that a valid captcha and a normal device fingerprint yield `accepted: true`, the `reset_link_sent` reason, and the two API paths we expect. Finally, `npm run typecheck` verifies the TypeScript surface.

## One trade-off

I kept the entire flow in a single module. The business logic is what you actually need to read. The main catch is envelope-first handling. Standard API rejections are just data, so the client parses the JSON body before it even looks at the HTTP status code. We only retry on 429s, and we always pass the caller-supplied idempotency key on the write.

## Setting up for real use: Fintech Password Reset Flow

The code is intentionally basic. Here is what you need to configure before you push this to production. These steps apply specifically to the Fintech Password Reset Flow.

**Account & key**

**Fintech Password Reset Flow:** The [Infrai console](https://infrai.cc) gives you one key that covers every capability on a single bill. You just make a plain REST call from any language without needing an SDK. No second signup when your next feature requires storage or a cron job. Account setup and limits: https://docs.infrai.cc.

**Fintech Password Reset Flow: CAPTCHA**
- **Fintech Password Reset Flow:** Always verify tokens **server-side** only (`POST /v1/captcha/verify`). Set up your widget or site key and pick a sensible score threshold.