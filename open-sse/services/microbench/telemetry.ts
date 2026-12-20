import { z } from "zod";

const count = z.number().int().nonnegative().safe();
const usageSchema = z.object({
  prompt_tokens: count.positive(),
  completion_tokens: count,
  total_tokens: count.optional(),
  prompt_tokens_details: z.object({ cached_tokens: count.optional() }).nullish(),
});
const packet = z.object({
  model: z.string().min(1),
  choices: z
    .array(
      z.object({
        index: z.literal(0).optional(),
        finish_reason: z.string().nullish(),
        delta: z.object({ content: z.string().nullish() }).optional(),
        message: z.object({ content: z.string() }).optional(),
      })
    )
    .max(1),
  usage: z.unknown().optional(),
});
export type ReportedUsage = { input: number; output: number; cached: number | null };

/** A rejected answer is never a sample. Exact-identity usage can still be accounted for. */
export class MeasurementFailure extends Error {
  readonly usage: ReportedUsage | null;
  constructor(reason: string, usage: ReportedUsage | null) {
    super(reason);
    this.name = "MeasurementFailure";
    this.usage = usage;
  }
}

function accountingUsage(raw: unknown): ReportedUsage | null {
  const parsed = usageSchema.safeParse(raw);
  if (!parsed.success) return null;
  const u = parsed.data;
  const cached = u.prompt_tokens_details?.cached_tokens ?? null;
  if (
    (cached !== null && cached > u.prompt_tokens) ||
    !Number.isSafeInteger(u.prompt_tokens + u.completion_tokens) ||
    (u.total_tokens !== undefined && u.total_tokens !== u.prompt_tokens + u.completion_tokens)
  ) return null;
  return { input: u.prompt_tokens, output: u.completion_tokens, cached };
}

function failureReason(err: unknown): string {
  if (err instanceof Error && [
    "incomplete", "unexpected_model", "extra_packet", "extra_choice",
    "duplicate_usage", "response_limit"
  ].includes(err.message)) return err.message;
  return "response_schema_invalid";
}

export type Reading = Awaited<ReturnType<typeof readMeasurement>>;
export async function readMeasurement(
  response: Response,
  model: string,
  start: number,
  signal: AbortSignal,
  now = () => performance.now()
) {
  if (!response.ok || !response.body) throw Error("transport_failure");
  const mime = response.headers.get("content-type")?.split(";")[0].trim();
  const stream = mime === "text/event-stream";
  if (!stream && mime !== "application/json") throw Error("unexpected_format");
  const reader = response.body.getReader(),
    decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0,
    buffer = "",
    answer = "",
    finished = false,
    done = false,
    first: number | null = null,
    last: number | null = null;
  let usage: unknown;
  let verifiedNonstreamUsage: ReportedUsage | null = null;
  function accept(data: string) {
    if (done) throw Error("extra_packet");
    if (data === "[DONE]") {
      done = true;
      return;
    }
    const decoded: unknown = JSON.parse(data);
    // Only a fully received non-streaming JSON envelope with the exact model
    // identity can provide accounting evidence independent of choice validity.
    if (!stream && decoded !== null && typeof decoded === "object" &&
        !Array.isArray(decoded) && "model" in decoded && decoded.model === model &&
        "usage" in decoded) {
      verifiedNonstreamUsage = accountingUsage(decoded.usage);
    }
    if (!stream && decoded !== null && typeof decoded === "object" && "choices" in decoded && Array.isArray(decoded.choices) && decoded.choices.length === 1) {
      const choice = decoded.choices[0];
      if (choice?.finish_reason === "length" && choice.message && typeof choice.message === "object" && choice.message.content == null) choice.message.content = "";
    }
    const obj = packet.parse(decoded);
    if (obj.model !== model) throw Error("unexpected_model");
    if (obj.usage != null) {
      if (usage != null) throw Error("duplicate_usage");
      usage = obj.usage;
    }
    const choice = obj.choices[0];
    if (!choice) return;
    if (finished) throw Error("extra_choice");
    const part = stream ? choice.delta?.content : choice.message?.content;
    if (part) {
      if (stream) {
        last = now();
        first ??= last;
      }
      answer += part;
    }
    if (choice.finish_reason) {
      if (choice.finish_reason !== "stop") throw Error("incomplete");
      finished = true;
    }
  }
  function event(block: string) {
    const data = block
      .split(/\r?\n/)
      .filter((x) => x.startsWith("data:"))
      .map((x) => x.slice(5).trimStart())
      .join("\n");
    if (data) accept(data);
  }
  const cancel = () => {
    void reader.cancel().catch(() => undefined);
  };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    for (;;) {
      signal.throwIfAborted();
      const chunk = await reader.read();
      signal.throwIfAborted();
      if (chunk.done) break;
      bytes += chunk.value.length;
      if (bytes > 262144) throw Error("response_limit");
      buffer += decoder.decode(chunk.value, { stream: true });
      if (stream) {
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop()!;
        blocks.forEach(event);
      }
    }
    buffer += decoder.decode();
    if (stream) event(buffer);
    else accept(buffer);
    if (!finished || (stream && !done) || !answer.trim()) throw Error("incomplete");
    const parsed = usageSchema.safeParse(usage),
      u = parsed.success ? parsed.data : null;
    const cached = u?.prompt_tokens_details?.cached_tokens ?? null;
    const valid =
      u &&
      (cached === null || cached <= u.prompt_tokens) &&
      (u.total_tokens === undefined || u.total_tokens === u.prompt_tokens + u.completion_tokens) &&
      Number.isSafeInteger(u.prompt_tokens + u.completion_tokens) &&
      u.completion_tokens > 0;
    const elapsed = now() - start;
    return {
      answer,
      totalLatencyMs: elapsed,
      ttftMs: first === null ? null : first - start,
      outputTokensPerSec:
        valid && first !== null && last !== null && last > first && u.completion_tokens > 1
          ? ((u.completion_tokens - 1) * 1000) / (last - first)
          : null,
      usage: valid ? { input: u.prompt_tokens, output: u.completion_tokens, cached } : null,
    };
  } catch (err) {
    if (!stream && !signal.aborted)
      throw new MeasurementFailure(failureReason(err), verifiedNonstreamUsage);
    throw err;
  } finally {
    signal.removeEventListener("abort", cancel);
    cancel();
    reader.releaseLock();
  }
}
