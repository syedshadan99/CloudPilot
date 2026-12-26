import { Logger } from "@nestjs/common";
import type { AiAdapter, AiAdapterInput, AiAdapterResult } from "./ai-adapter.interface.js";
import { MockAiAdapter } from "./mock-ai.adapter.js";

/**
 * Optional Google Gemini adapter for free-tier conversational requirement extraction.
 * Falls back transparently to `MockAiAdapter` when `GEMINI_API_KEY` is unset or on error.
 */
export class GeminiAiAdapter implements AiAdapter {
  private readonly logger = new Logger(GeminiAiAdapter.name);
  private readonly fallback = new MockAiAdapter();

  async process(input: AiAdapterInput): Promise<AiAdapterResult> {
    const apiKey = process.env["GEMINI_API_KEY"]?.trim();
    if (!apiKey) {
      return this.fallback.process(input);
    }

    const model = process.env["GEMINI_MODEL"]?.trim() || "gemini-3.5-flash-lite";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const conversation = input.messages
      .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
      .join("\n");

    const prompt = [
      "You are CloudPilot's VM requirements assistant.",
      "Help the user choose a simulated VM and extract structured requirements from the conversation.",
      "Reply strictly with valid JSON (no markdown fences) matching this shape:",
      '{"reply":"short helpful message","requirements":{"cpuCores":number|null,"ramGb":number|null,"storageGb":number|null,"os":string|null,"durationDays":number|null,"billingCycle":"hourly"|"daily"|"monthly"|null,"useCase":string|null}}',
      "Only set fields the user actually mentioned or clearly requested; leave unknown fields null.",
      "",
      conversation,
    ].join("\n");

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(25_000),
      });

      if (!response.ok) {
        this.logger.warn(`Gemini API returned ${response.status}; using local fallback.`);
        return this.fallback.process(input);
      }

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) return this.fallback.process(input);

      const parsed = JSON.parse(raw) as {
        reply?: unknown;
        requirements?: Record<string, unknown>;
      };
      const reqs = parsed.requirements ?? {};
      const num = (v: unknown) =>
        typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : undefined;
      const str = (v: unknown) =>
        typeof v === "string" && v.trim().length > 0 ? v.trim() : undefined;
      const cycle =
        reqs.billingCycle === "hourly" ||
        reqs.billingCycle === "daily" ||
        reqs.billingCycle === "monthly"
          ? reqs.billingCycle
          : undefined;

      return {
        reply:
          typeof parsed.reply === "string" && parsed.reply.trim()
            ? parsed.reply.trim()
            : (await this.fallback.process(input)).reply,
        requirements: {
          cpuCores: num(reqs.cpuCores),
          ramGb: num(reqs.ramGb),
          storageGb: num(reqs.storageGb),
          os: str(reqs.os),
          durationDays: num(reqs.durationDays),
          billingCycle: cycle,
          useCase: str(reqs.useCase),
        },
      };
    } catch (error) {
      this.logger.warn(`Gemini adapter fallback: ${(error as Error).message}`);
      return this.fallback.process(input);
    }
  }
}
