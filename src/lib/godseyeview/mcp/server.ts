/**
 * @module lib/godseyeview/mcp/server
 * @description MCP server factory for AEGIS
 */

import { createMcpServer } from './protocol';

export interface AegisTool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: Record<string, unknown>;
  ui?: {
    resourceUri?: string;
    visibility?: string[];
  };
  handler: (args: Record<string, unknown>, context: { signal: AbortSignal }) => Promise<{
    summary: string;
    data: unknown;
    images?: Array<{ data: string; mimeType: string }>;
  }>;
}

export interface AegisMcpConfig {
  tools: AegisTool[];
  resources?: Array<{
    uri: string;
    mimeType: string;
    text: string;
    _meta?: Record<string, unknown>;
  }>;
  name?: string;
  version?: string;
  instructions?: string;
}

export function createAegisMcpServer(config: AegisMcpConfig) {
  const catalog = {
    list: () => config.tools,
    get: (name: string) => config.tools.find(t => t.name === name),
    call: async (name: string, args: Record<string, unknown>, context: { signal: AbortSignal }) => {
      const tool = config.tools.find(t => t.name === name);
      if (!tool) throw new Error(`Unknown tool: ${name}`);
      return tool.handler(args, context);
    },
  };
  
  return {
    catalog,
    name: config.name ?? 'aegis',
    version: config.version ?? '1.0.0',
    instructions: config.instructions ?? 'AEGIS Navigation Intelligence MCP Server. Provides access to live aircraft, vessels, satellites, weather, fires, earthquakes, and navigation data.',
    resources: config.resources ?? [],
  };
}

export default { createAegisMcpServer };
