import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { infraiRequest, InfraiError } from "./infrai-client.js";

const requestSchema = z.object({ email: z.string().email(), captchaToken: z.string().min(1), widgetRecordId: z.string().min(1).default("password-reset"), ip: z.string().min(1), deviceFingerprint: z.string().min(1), amount: z.number().nonnegative().optional() });
export type ResetDecision = { accepted: boolean; auditId: string; reason: string };

export async function requestPasswordReset(input: unknown): Promise<ResetDecision> {
  const request = requestSchema.parse(input);
  const captcha = await infraiRequest<{ verified: boolean }>("/v1/captcha/verify", { widget_record_id: request.widgetRecordId, token: request.captchaToken, action: "password_reset", ip: request.ip, score_threshold: 0.7 });
  if (!captcha.verified) return { accepted: false, auditId: randomUUID(), reason: "captcha_rejected" };
  const riskSensitive = (request.amount ?? 0) >= 1000 || request.deviceFingerprint.startsWith("new-");
  if (riskSensitive) return { accepted: false, auditId: randomUUID(), reason: "risk_review" };
  await infraiRequest("/v1/auth/password/reset_request", { email: request.email });
  return { accepted: true, auditId: randomUUID(), reason: "reset_link_sent" };
}

const server = createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/forgot-password") { res.writeHead(404).end(); return; }
  try {
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const result = await requestPasswordReset(JSON.parse(Buffer.concat(chunks).toString("utf8")));
    res.writeHead(result.accepted ? 202 : 422, { "content-type": "application/json" }).end(JSON.stringify(result));
  } catch (error) {
    const status = error instanceof z.ZodError ? 400 : error instanceof InfraiError && error.status < 500 ? 422 : 500;
    res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify({ error: error instanceof Error ? error.message : "request_failed" }));
  }
});
if (process.env.NODE_ENV !== "test") server.listen(Number(process.env.PORT ?? 3000));
