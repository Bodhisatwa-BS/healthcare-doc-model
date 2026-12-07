#!/usr/bin/env bash
# PostToolUse hook: format and autofix an edited Python file. Never blocks.
input="$(cat)"
file="$(printf '%s' "$input" | jq -r '.tool_input.file_path // empty')"
case "$file" in
  *.py) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
uv run --quiet ruff format --quiet "$file" >/dev/null 2>&1 || true
uv run --quiet ruff check --fix --quiet "$file" >/dev/null 2>&1 || true
exit 0
