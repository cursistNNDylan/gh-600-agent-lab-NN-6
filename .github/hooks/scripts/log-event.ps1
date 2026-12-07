# Legt het begin en einde van een agentsessie vast (Copilot CLI op Windows).
param([string]$Event = 'onbekend')
$in = [Console]::In.ReadToEnd() | ConvertFrom-Json
$workdir = if ($in.cwd) { $in.cwd } else { (Get-Location).Path }
$logDir = Join-Path $workdir '.copilot-logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
@{ ts = (Get-Date).ToUniversalTime().ToString('o'); event = $Event; sessionId = $in.sessionId; source = $in.source; reason = $in.reason } |
  ConvertTo-Json -Compress | Add-Content -Path (Join-Path $logDir 'sessions.jsonl')
exit 0
