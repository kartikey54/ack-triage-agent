#!/bin/sh
# usage: SENTRY_DSN=... OLLAMA_URL=http://127.0.0.1:11434/v1 MODEL=qwen2.5:3b ./run.sh v1|v2
VERSION=${1:-v2} node agent.mjs
