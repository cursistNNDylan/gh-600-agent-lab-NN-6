# preToolUse-hook voor Copilot CLI op Windows. Zelfde regels als pre-tool-policy.sh.
# De cloud agent draait op Linux en gebruikt alleen de bash-versie.
$ErrorActionPreference = 'Stop'

$raw = [Console]::In.ReadToEnd()
$in = $raw | ConvertFrom-Json
$toolName = [string]$in.toolName
$toolArgs = if ($in.toolArgs -is [string]) { try { $in.toolArgs | ConvertFrom-Json } catch { $null } } else { $in.toolArgs }
$command = [string]$toolArgs.command
$target = [string]$toolArgs.path
if (-not $target) { $target = [string]$toolArgs.file_path }
if (-not $target) { $target = [string]$toolArgs.filePath }

$workdir = if ($in.cwd) { $in.cwd } else { (Get-Location).Path }
$logDir = Join-Path $workdir '.copilot-logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir 'tool-audit.jsonl'
@{ ts = (Get-Date).ToUniversalTime().ToString('o'); event = 'preToolUse'; sessionId = $in.sessionId; toolName = $toolName; toolArgs = $in.toolArgs } |
  ConvertTo-Json -Compress -Depth 5 | Add-Content -Path $log

function Deny([string]$reason) {
  @{ permissionDecision = 'deny'; permissionDecisionReason = $reason } | ConvertTo-Json -Compress
  @{ ts = (Get-Date).ToUniversalTime().ToString('o'); event = 'denied'; toolName = $toolName; reason = $reason } |
    ConvertTo-Json -Compress | Add-Content -Path $log
  exit 0
}

if ($toolName -in @('bash', 'powershell')) {
  if ($command -match 'git\s+push.*(--force|\s-f(\s|$)|[\s:](main|master)(\s|$))') { Deny 'Geen force push en niet rechtstreeks naar main pushen. Werk via een branch en een pull request.' }
  if ($command -match 'git\s+push') {
    $branch = git -C $workdir symbolic-ref --short -q HEAD 2>$null
    if ($branch -in @('main', 'master')) { Deny "Je staat op $branch. Maak eerst een eigen branch en open een pull request." }
  }
  if ($command -match 'rm\s+-[a-zA-Z]*(rf|fr)|Remove-Item.*-Recurse') { Deny 'Recursief verwijderen is niet toegestaan.' }
  if ($command -match '(^|[\s;|&])(curl|wget|Invoke-WebRequest|iwr)(\s|$)') { Deny 'Geen netwerkverkeer vanuit de agent.' }
  if ($command -match 'npm\s+(install|i|add)\s+[^-&;|\s]') { Deny 'Geen nieuwe dependencies.' }
}

if ($toolName -in @('edit', 'create')) {
  if ($target -replace '\\', '/' -match '(^|/)(\.github/(workflows|hooks|agents)/|package(-lock)?\.json$)') {
    Deny 'Agents wijzigen geen workflows, hooks, agentprofielen of package.json.'
  }
}

exit 0
