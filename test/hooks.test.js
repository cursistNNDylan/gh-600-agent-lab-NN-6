// Test de guardrails in .github/hooks/: blokkeren ze wat ze moeten blokkeren, en niet meer?
// Draait de bash-versie als bash en jq beschikbaar zijn (CI op Linux) en de PowerShell-versie als pwsh beschikbaar is.
// Een variant waarvan het script nog niet bestaat, wordt overgeslagen. De eerste test hieronder faalt dan wel,
// zodat je in lab 6 één variant zelf kunt bouwen en toch ziet wat er nog ontbreekt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HOOKS = join(import.meta.dirname, '..', '.github', 'hooks');

test('guardrails.json verwijst alleen naar scripts die bestaan', () => {
  const config = JSON.parse(readFileSync(join(HOOKS, 'guardrails.json'), 'utf8'));
  const ontbreekt = [];
  for (const [gebeurtenis, entries] of Object.entries(config.hooks)) {
    for (const entry of entries) {
      const scripts = [entry.bash?.split(/\s+/)[0], entry.powershell?.match(/-File\s+(\S+)/)?.[1]].filter(Boolean);
      for (const script of scripts) {
        if (!existsSync(join(HOOKS, '..', '..', entry.cwd ?? '', script))) ontbreekt.push(`${gebeurtenis}: ${script}`);
      }
    }
  }
  assert.deepEqual(ontbreekt, [], `Deze scripts ontbreken in .github/hooks/: ${ontbreekt.join(', ')}`);
});

const heeft = (cmd, arg) => spawnSync(cmd, [arg], { stdio: 'ignore', shell: false }).status === 0;
const script = (naam) => existsSync(join(HOOKS, 'scripts', naam));
const varianten = [];
if (process.platform !== 'win32' && script('pre-tool-policy.sh') && heeft('bash', '--version') && heeft('jq', '--version')) {
  varianten.push({ naam: 'bash', cmd: 'bash', args: ['./scripts/pre-tool-policy.sh'] });
}
if (script('pre-tool-policy.ps1') && heeft('pwsh', '-Version')) {
  varianten.push({ naam: 'pwsh', cmd: 'pwsh', args: ['-NoProfile', '-File', './scripts/pre-tool-policy.ps1'] });
}

const gevallen = [
  { tool: 'bash', args: { command: 'git push origin main' }, blokkeer: true },
  { tool: 'bash', args: { command: 'git push --force origin feature' }, blokkeer: true },
  { tool: 'bash', args: { command: 'git push origin copilot/fix-101' }, blokkeer: false },
  { tool: 'bash', args: { command: 'git push' }, branch: 'main', blokkeer: true },
  { tool: 'bash', args: { command: 'git push' }, branch: 'feature/us-102', blokkeer: false },
  { tool: 'bash', args: { command: 'rm -rf src' }, blokkeer: true },
  { tool: 'bash', args: { command: 'curl https://example.com' }, blokkeer: true },
  { tool: 'bash', args: { command: 'npm install lodash' }, blokkeer: true },
  { tool: 'bash', args: { command: 'npm test' }, blokkeer: false },
  { tool: 'bash', args: { command: 'npm run check' }, blokkeer: false },
  { tool: 'bash', args: { command: 'git push origin HEAD:main' }, blokkeer: true },
  { tool: 'bash', args: { command: 'npm install && npm test' }, blokkeer: false },
  { tool: 'bash', args: { command: 'npm ci' }, blokkeer: false },
  { tool: 'edit', args: { path: '.github/workflows/ci.yml' }, blokkeer: true },
  { tool: 'create', args: { path: '.github/hooks/uit.json' }, blokkeer: true },
  { tool: 'edit', args: { path: 'package.json' }, blokkeer: true },
  { tool: 'edit', args: { path: 'src/vergoeding/bereken.js' }, blokkeer: false },
  { tool: 'view', args: { path: '.github/workflows/ci.yml' }, blokkeer: false },
];

for (const v of varianten) {
  for (const g of gevallen) {
    const label = `${v.naam}: ${g.tool} ${JSON.stringify(g.args)}${g.branch ? ' op ' + g.branch : ''} → ${g.blokkeer ? 'blokkeren' : 'toestaan'}`;
    test(label, () => {
      const cwd = mkdtempSync(join(tmpdir(), 'hook-'));
      if (g.branch) spawnSync('git', ['init', '-q', '-b', g.branch], { cwd });
      const invoer = JSON.stringify({ sessionId: 'test', timestamp: Date.now(), cwd, toolName: g.tool, toolArgs: JSON.stringify(g.args) });
      const res = spawnSync(v.cmd, v.args, { cwd: HOOKS, input: invoer, encoding: 'utf8' });
      assert.equal(res.status, 0, res.stderr);
      const uit = res.stdout.trim();
      if (g.blokkeer) {
        const besluit = JSON.parse(uit);
        assert.equal(besluit.permissionDecision, 'deny');
        assert.ok(besluit.permissionDecisionReason.length > 10);
      } else {
        assert.equal(uit, '', `onverwacht geblokkeerd: ${uit}`);
      }
      // Elke aanroep komt in het auditlog.
      assert.match(readFileSync(join(cwd, '.copilot-logs', 'tool-audit.jsonl'), 'utf8'), /preToolUse/);
    });
  }
}

test('minstens één hookvariant is getest', { skip: varianten.length > 0 ? false : 'geen bash+jq of pwsh beschikbaar' }, () => {
  assert.ok(varianten.length > 0);
});
