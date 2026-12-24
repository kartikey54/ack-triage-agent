// Interface-desk triage agent: an LLM that checks an HL7 v2 message and drafts the ACK.
// Every model call, tool call and token count is sent to Sentry Agent Tracing.
// VERSION=v1 is the first naive build, v2 has the fixes found in the traces, v3 adds a guard, v4 makes the guard's refusal actionable.
import * as Sentry from "@sentry/node";
import OpenAI from "openai";
import { makeTools, newDesk } from "./lib/tools.js";

const VERSION = process.env.VERSION || "v2";
const MODEL = process.env.MODEL || "gpt-oss:20b";
const BASE = process.env.OLLAMA_URL || "http://127.0.0.1:11434/v1";
const SAMPLE = process.env.SAMPLE || "bw-oru-faulty";
const MAX_TURNS = 8;

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 1.0,
  sendDefaultPii: true,
  release: `ack-triage-agent@${VERSION}`,
  environment: "demo",
});

const client = Sentry.instrumentOpenAiClient(
  new OpenAI({ baseURL: BASE, apiKey: "ollama" }),
  { recordInputs: true, recordOutputs: true },
);

const desk = newDesk(SAMPLE);
// v1: first build, whole desk state on every tool result.
// v2: the fix the traces pointed to (better prompt, slim results).
// v3: v1's prompt put back on purpose, slim results, plus a guard in build_ack,
//     to prove the guard holds even when the prompt is wrong.
// v4: same as v3, but the guard's refusal tells the model what to do next
//     (v3 traces showed the model retrying the same refused call until the turn cap).
const { defs: tools, call } = makeTools(desk, {
  bloat: VERSION === "v1",
  guard: VERSION === "v3" || VERSION === "v4",
  hint: VERSION === "v4",
});
const log = (...a) => console.error(`[${VERSION}]`, ...a);

function callTool(name, rawArgs) {
  return Sentry.startSpan(
    {
      op: "gen_ai.execute_tool",
      name: `execute_tool ${name}`,
      attributes: {
        "gen_ai.operation.name": "execute_tool",
        "gen_ai.tool.name": name,
        "gen_ai.tool.input": rawArgs,
      },
    },
    (span) => {
      let out;
      try {
        out = call(name, rawArgs);
      } catch (e) {
        span.setStatus({ code: 2, message: e.name === "AckGuardError" ? "ack_guard" : "internal_error" });
        Sentry.captureException(e);
        out = JSON.stringify({ error: String(e.message || e) });
      }
      span.setAttribute("gen_ai.tool.output", out.slice(0, 4000));
      span.setAttribute("tool.output_chars", out.length);
      log(`tool ${name}(${rawArgs || ""}) -> ${out.length} chars${out.startsWith('{"error"') ? " ERROR " + out.slice(10, 90) : ""}`);
      return out;
    },
  );
}

const SYSTEM_V1 =
  "You are an HL7 interface desk agent. A message is loaded in the workspace. " +
  "Use the tools to find every fault and build the correct acknowledgment. " +
  "Always call get_state first so you know what is loaded. Re-check with get_state after each tool call.";
const SYSTEM_V2 =
  "You are an HL7 interface desk agent. A message is loaded in the workspace. " +
  "Call get_faults, then build_ack with code auto. Do not call get_state. " +
  "Finish with a two-sentence answer: the faults and the ACK code.";

export async function run() {
  return Sentry.startSpan(
    {
      op: "gen_ai.invoke_agent",
      name: "invoke_agent ack_triage",
      attributes: {
        "gen_ai.operation.name": "invoke_agent",
        "gen_ai.agent.name": "ack_triage",
        "gen_ai.request.model": MODEL,
        "agent.version": VERSION,
      },
    },
    async (span) => {
      const messages = [
        { role: "system", content: VERSION === "v2" ? SYSTEM_V2 : SYSTEM_V1 },
        { role: "user", content: "Triage the loaded message and give me the ACK." },
      ];
      let turns = 0;
      let answer = "";
      for (; turns < MAX_TURNS; turns++) {
        const t = Date.now();
        const r = await client.chat.completions.create({ model: MODEL, messages, tools });
        const m = r.choices[0].message;
        log(`chat ${MODEL}: ${r.usage?.prompt_tokens} in, ${r.usage?.completion_tokens} out, ${((Date.now() - t) / 1000).toFixed(1)} s`);
        messages.push(m);
        if (!m.tool_calls?.length) { answer = m.content || ""; break; }
        for (const c of m.tool_calls) {
          messages.push({ role: "tool", tool_call_id: c.id, content: callTool(c.function.name, c.function.arguments) });
        }
      }
      span.setAttribute("agent.turns", turns + 1);
      span.setAttribute("agent.hit_turn_cap", turns >= MAX_TURNS);
      return { answer, turns: turns + 1 };
    },
  );
}

const t0 = Date.now();
const out = await run();
await Sentry.flush(10000);
console.log(JSON.stringify({ version: VERSION, ms: Date.now() - t0, ...out }, null, 1));
