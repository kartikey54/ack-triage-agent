# ack-triage-agent

A small agent reads one HL7 v2 lab message and builds the acknowledgment (ACK) that goes back to the sender.

`AA` means "accepted". `AE` means "the message has an error". Sending `AA` for a broken message is a quiet, real bug: the sender thinks the result arrived fine.

My first version did exactly that. Sentry Agent Tracing showed me why, and showed me where the tokens went.

Demo video: https://youtu.be/n_YtQVl6i5A

## What happened

- **v1** sent `AA` for a message with a bad date of birth in 4 of 5 runs. The `build_ack` span shows `"code":"AA"` right next to `"codeFromChecks":"AE"`. The engine knew. The model overrode it. v1 also re-sent the whole desk state with every tool result, so input tokens per call climbed from 308 to about 2,080.
- **v2** fixes the prompt and slims the tool results. It returned `AE` in 4 of 4 runs with about two thirds fewer input tokens (66% on the per-run averages).
- **v3** puts v1's bad prompt back on purpose and adds a guard: `build_ack` refuses a code weaker than the checks found. No wrong ACK got through. But in one run the model retried the same refused call 6 times until the turn cap. In Sentry, the Agents dashboard counts 6 errors for that run, and each refused `build_ack` span has status error.
- **v4** makes the refusal say what to do next. No more loops to the cap. A 3B model still gives up sometimes, so the real fix stays the v2 prompt and tools, with the guard as a safety net.

## What the traces look like in Sentry

The v1 `build_ack` span in Sentry's trace view. The output ends with `code: "AA"` next to `codeFromChecks: "AE"`:

![v1 build_ack span output in Sentry](docs/screens/ui-v1-build-ack-output.png)

The v2 trace: `get_faults` first, then `build_ack` with `code: "AE"`, 5.96 s in all:

![v2 trace in Sentry](docs/screens/ui-v2-trace.png)

The Agents dashboard, one row per run. The v3 loop `9a886b0d` has 6 errors and 10.3K tokens:

![Sentry Agents dashboard](docs/screens/ui-agents-overview.png)

The v3 loop trace, with the refused `build_ack` spans and the linked issue:

![v3 loop trace in Sentry](docs/screens/ui-v3-loop-trace.png)

The guard errors in Issues:

![Sentry Issues](docs/screens/ui-issues.png)

### Charts drawn from the same spans

These charts are drawn from the spans Sentry stored for my 14 traced runs, read back through Sentry's spans API (`/api/0/organizations/<org>/events/?dataset=spans`). The raw dump is in `docs/sentry-spans.json`. `tools/figures.py` redraws every chart from it.

v1 against v2 on the same time scale. v1 sends `AA` while the checks found `AE`, and its last model call takes 70 seconds:

![v1 and v2 traces](docs/screens/fig-v1-v2-trace.png)

Input tokens per model call. v1 climbs to about 2,080 on its third call. v2 stays under 600:

![input tokens per call](docs/screens/fig-tokens-per-call.png)

The v3 loop: the guard refuses `build_ack AA` six times and the run ends with no ACK:

![v3 loop](docs/screens/fig-v3-loop.png)

Every run, the ACK it sent, and its input tokens:

![all runs](docs/screens/fig-all-runs.png)

## How it fits together

```mermaid
flowchart LR
  U[run.sh v1..v4] --> A["invoke_agent ack_triage<br/>(gen_ai.invoke_agent span)"]
  A -->|chat, tokens| M["qwen2.5:3b via Ollama<br/>(instrumentOpenAiClient)"]
  A -->|tool calls| T["get_state / get_faults /<br/>inspect_segment / build_ack<br/>(gen_ai.execute_tool spans)"]
  T --> D["HL7 desk engine<br/>(lib/desk.js)"]
  T -. v3, v4 .-> G[ACK guard]
  A --> S[(Sentry: Agents,<br/>traces, issues)]
```

- `agent.mjs` is the agent loop. `Sentry.instrumentOpenAiClient` records every model call with token counts. The agent run and each tool call get their own `gen_ai.*` span, with tool input and output as attributes.
- `lib/tools.js` holds the four tools, the v1 bloat and the guard.
- Everything in `lib/` except `tools.js` is copied unchanged from `site/lib/` in my open source project [Wardline](https://github.com/kartikey54/wardline) (MIT): the HL7 engine (`desk.js`, `vendor/`), the identifier shield (`shield.js`, `phi/`), the reference tables and the synthetic samples.

## Run it

You need Node 22.12 or newer, a Sentry project DSN (the free Developer plan includes Agent Tracing) and any OpenAI-compatible endpoint. I used Ollama with `qwen2.5:3b`.

```sh
npm install
npm test
export SENTRY_DSN=<your dsn> OLLAMA_URL=http://127.0.0.1:11434/v1 MODEL=qwen2.5:3b
./run.sh v1   # then v2, v3, v4
```

Each run prints its model and tool calls as they happen, then a JSON summary. In Sentry, open Explore, then Agents, for one row per run; every trace carries its release, `ack-triage-agent@v1` and so on.

To redraw the charts from the dump: `pip install matplotlib && python tools/figures.py docs/sentry-spans.json docs/screens`.

The test message is synthetic. There is no real patient data here.

## License

MIT
