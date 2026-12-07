#!/usr/bin/env bash
# Legt het begin en einde van een agentsessie vast in .copilot-logs/sessions.jsonl.
set -euo pipefail
EVENT="${1:-onbekend}"
INPUT="$(cat)"
WORKDIR="$(jq -r '.cwd // empty' <<<"$INPUT")"
LOG_DIR="${WORKDIR:-$PWD}/.copilot-logs"
mkdir -p "$LOG_DIR"
jq -c --arg ev "$EVENT" --arg ts "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  '{ts: $ts, event: $ev, sessionId, source, reason}' <<<"$INPUT" >> "$LOG_DIR/sessions.jsonl"
exit 0
