#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const mcpUrl = (
  process.argv[2] ||
  process.env.BROC_MCP_URL ||
  'https://mcp.broc.fi/mcp'
).trim();

const rootDir = process.cwd();
const stageDir = path.join(rootDir, 'dist', 'plugin-stage');
const outZip = path.join(rootDir, 'dist', 'broc-openai-plugin.zip');

fs.rmSync(stageDir, { recursive: true, force: true });
fs.mkdirSync(stageDir, { recursive: true });
fs.rmSync(outZip, { force: true });

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const baseManifest = JSON.parse(fs.readFileSync(path.join(rootDir, '.claude-plugin', 'plugin.json'), 'utf8'));
baseManifest.version = pkg.version;

fs.writeFileSync(path.join(stageDir, 'plugin.json'), JSON.stringify(baseManifest, null, 2) + '\n', 'utf8');
fs.writeFileSync(
  path.join(stageDir, 'mcp.json'),
  JSON.stringify(
    {
      mcpServers: {
        broc: {
          type: 'streamable-http',
          url: mcpUrl
        }
      }
    },
    null,
    2
  ) + '\n',
  'utf8'
);

fs.cpSync(path.join(rootDir, 'skills'), path.join(stageDir, 'skills'), { recursive: true });
fs.cpSync(path.join(rootDir, 'agents'), path.join(stageDir, 'agents'), { recursive: true });

if (process.platform === 'win32') {
  execFileSync('powershell', [
    '-NoProfile',
    '-Command',
    `Compress-Archive -Path '${stageDir}\\*' -DestinationPath '${outZip}' -Force`
  ]);
} else {
  execFileSync('zip', ['-r', '-q', outZip, '.'], { cwd: stageDir });
}

fs.rmSync(stageDir, { recursive: true, force: true });
const bytes = fs.statSync(outZip).size;
console.log(`Built ${outZip} (${bytes} bytes) pointing to ${mcpUrl}`);
