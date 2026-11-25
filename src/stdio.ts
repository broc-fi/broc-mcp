#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createBrocMcpServer } from './mcp-server.js';

async function main() {
  const server = createBrocMcpServer({
    connectionNamespace: 'stdio-local',
    transport: 'stdio'
  });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[broc-mcp] Running on stdio transport (Clara & Clive ready)');
}

main().catch(err => {
  console.error('[broc-mcp] Fatal stdio error:', err);
  process.exit(1);
});
