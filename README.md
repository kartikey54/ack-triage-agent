# ack-triage-agent

A small agent that checks one HL7 v2 message and builds the acknowledgment (ACK) that goes back to the sender. Every model call, tool call and token count goes to Sentry Agent Tracing.

`VERSION=v1` is the first build. It sent `AA` (accepted) for a message with a bad date of birth, and it re-sent the whole desk state on every turn. `VERSION=v2` is the fix the Sentry traces pointed to: it returns `AE` with the real fault and uses about 63% fewer input tokens.

## Run it

```sh
npm install
SENTRY_DSN=<your dsn> OLLAMA_URL=http://127.0.0.1:11434/v1 MODEL=qwen2.5:3b ./run.sh v1
SENTRY_DSN=<your dsn> OLLAMA_URL=http://127.0.0.1:11434/v1 MODEL=qwen2.5:3b ./run.sh v2
```

Any OpenAI-compatible endpoint works. The test message is synthetic; there is no real patient data here.

The HL7 engine in `lib/` comes from [Wardline](https://github.com/kartikey54/wardline) (MIT).
