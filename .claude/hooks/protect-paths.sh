#!/usr/bin/env bash
# PreToolUse hook: block edits to immutable or sensitive paths.
# Exit 2 blocks the tool call and shows stderr to Claude.
set -euo pipefail

input="$(cat)"
file="$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')"
[ -z "$file" ] && exit 0

root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
rel="${file#"$root"/}"

case "$rel" in
  data/raw/*)
    echo "Blocked: data/raw/ is immutable (downloads are never edited; fix it in the adapter). See docs/DATA.md." >&2; exit 2 ;;
  docs/prd/source/*)
    echo "Blocked: docs/prd/source/ holds the original PRD and is read-only." >&2; exit 2 ;;
  .env.example) exit 0 ;;
  .env|.env.*|*/.env|*/.env.*|*kaggle.json|*.pem|*.key)
    echo "Blocked: secrets files are never written by agents. Ask the user to edit it." >&2; exit 2 ;;
  *.safetensors|*.gguf|*.bin|*.pt|*.onnx)
    echo "Blocked: model weights are build artifacts in S3/MLflow, not edited files." >&2; exit 2 ;;
esac
exit 0
