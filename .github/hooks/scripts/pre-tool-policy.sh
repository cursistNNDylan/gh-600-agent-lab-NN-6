#!/usr/bin/env bash
# preToolUse-hook: legt elke toolaanroep vast en blokkeert acties buiten de afspraken.
# Invoer (stdin): JSON met o.a. sessionId, cwd, toolName en toolArgs (een JSON-string).
# Uitvoer (stdout): niets = doorgaan; {"permissionDecision":"deny",...} = blokkeren.
set -euo pipefail

# Zonder jq kan dit script niets controleren. Weiger dan met een duidelijke reden
# in plaats van te crashen: een crash blokkeert ook, maar zonder uitleg.
if ! command -v jq >/dev/null 2>&1; then
  echo '{"permissionDecision":"deny","permissionDecisionReason":"De guardrail-hook heeft jq nodig. Installeer jq (zie lab 0) en probeer opnieuw."}'
  exit 0
fi

INPUT="$(cat)"
TOOL_NAME="$(jq -r '.toolName // empty' <<<"$INPUT")"
WORKDIR="$(jq -r '.cwd // empty' <<<"$INPUT")"
# toolArgs is meestal een JSON-string; soms al een object. Beide gevallen afvangen.
ARGS="$(jq -c 'if (.toolArgs | type) == "string" then (.toolArgs | fromjson? // {}) else (.toolArgs // {}) end' <<<"$INPUT")"
COMMAND="$(jq -r '.command // empty' <<<"$ARGS")"
TARGET_PATH="$(jq -r '.path // .file_path // .filePath // empty' <<<"$ARGS")"

# 1. Vastleggen (audit). De map staat in .gitignore, dus wordt nooit meegecommit.
LOG_DIR="${WORKDIR:-$PWD}/.copilot-logs"
mkdir -p "$LOG_DIR"
jq -c --arg ts "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  '{ts: $ts, event: "preToolUse", sessionId, toolName, toolArgs}' <<<"$INPUT" >> "$LOG_DIR/tool-audit.jsonl"

deny() {
  jq -cn --arg r "$1" '{permissionDecision: "deny", permissionDecisionReason: $r}'
  echo "{\"ts\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",\"event\":\"denied\",\"toolName\":\"$TOOL_NAME\",\"reason\":\"$1\"}" >> "$LOG_DIR/tool-audit.jsonl"
  exit 0
}

# 2. Shell-commando's
if [[ "$TOOL_NAME" == "bash" || "$TOOL_NAME" == "powershell" ]]; then
  if grep -Eq 'git[[:space:]]+push.*(--force|[[:space:]]-f([[:space:]]|$)|[[:space:]:](main|master)([[:space:]]|$))' <<<"$COMMAND"; then
    deny "Geen force push en niet rechtstreeks naar main pushen. Werk via een branch en een pull request."
  fi
  # Ook een kale 'git push' blokkeren als de huidige branch main is.
  if grep -Eq 'git[[:space:]]+push' <<<"$COMMAND"; then
    BRANCH="$(git -C "${WORKDIR:-$PWD}" symbolic-ref --short -q HEAD 2>/dev/null || true)"
    if [[ "$BRANCH" == "main" || "$BRANCH" == "master" ]]; then
      deny "Je staat op $BRANCH. Maak eerst een eigen branch en open een pull request."
    fi
  fi
  if grep -Eq 'rm[[:space:]]+-[a-zA-Z]*r[a-zA-Z]*f|rm[[:space:]]+-[a-zA-Z]*f[a-zA-Z]*r' <<<"$COMMAND"; then
    deny "rm -rf is niet toegestaan. Verwijder bestanden één voor één als het echt nodig is."
  fi
  if grep -Eq '(^|[[:space:];|&])(curl|wget|Invoke-WebRequest|iwr)([[:space:]]|$)' <<<"$COMMAND"; then
    deny "Geen netwerkverkeer vanuit de agent. Gebruik alleen de code in deze repository."
  fi
  if grep -Eq 'npm[[:space:]]+(install|i|add)[[:space:]]+[^-&;|[:space:]]' <<<"$COMMAND"; then
    deny "Geen nieuwe dependencies. Deze app gebruikt alleen Node.js zelf."
  fi
fi

# 3. Bestanden wijzigen of aanmaken
if [[ "$TOOL_NAME" == "edit" || "$TOOL_NAME" == "create" ]]; then
  if grep -Eq '(^|/)(\.github/(workflows|hooks|agents)/|package(-lock)?\.json$)' <<<"$TARGET_PATH"; then
    deny "Agents wijzigen geen workflows, hooks, agentprofielen of package.json. Vraag een mens om deze wijziging."
  fi
fi

# Niets gevonden: geen uitvoer, standaardgedrag gaat door.
exit 0
