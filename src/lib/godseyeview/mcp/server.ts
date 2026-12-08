/**
 * @module lib/godseyeview/mcp/server
 * @description MCP server factory for AEGIS
 */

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
  handler: (_args: Record<string, unknown>, _context: { signal: AbortSignal }) => Promise<{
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
    get: (_name: string) => config.tools.find(t => t.name === _name),
    call: async (_name: string, _args: Record<string, unknown>, _context: { signal: AbortSignal }) => {
      const tool = config.tools.find(t => t.name === _name);
      if (!tool) throw new Error(`Unknown tool: ${_name}`);
      return tool.handler(_args, _context);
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

const serverModule = { createAegisMcpServer };
export default serverModule;
