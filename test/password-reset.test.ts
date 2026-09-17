import assert from "node:assert/strict";
import { requestPasswordReset } from "../src/password-reset-service.js";

const originalFetch = globalThis.fetch;
let calls: string[] = [];
globalThis.fetch = async (input) => { calls.push(String(input)); const path = String(input); const data = path.includes("captcha") ? { verified: true } : {}; return new Response(JSON.stringify({ ok: true, data, metadata: {} }), { status: 200 }); };
process.env.INFRAI_API_KEY = "test-key";
const result = await requestPasswordReset({ email: "customer@example.com", captchaToken: "proof", ip: "203.0.113.4", deviceFingerprint: "device-1", amount: 12 });
assert.equal(result.accepted, true);
assert.equal(result.reason, "reset_link_sent");
assert.deepEqual(calls.map((url) => new URL(url).pathname), ["/v1/captcha/verify", "/v1/auth/password/reset_request"]);
globalThis.fetch = originalFetch;
console.log("password reset decision: accepted with audit id");
