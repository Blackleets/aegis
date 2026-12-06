/**
 * @module lib/godseyeview/mcp
 * @description MCP server integration for AEGIS
 * Extracted from gods-eye-view
 */

export * from './protocol';
export * from './http';
export * from './server';

// Re-export key types
export type { 
  MCPServer, 
  MCPTool, 
  MCPResource,
  MCPToolCall,
  MCPToolResult 
} from './protocol';

import { createMcpServer, toMcpTools, MCP_PROTOCOL_VERSIONS } from './protocol';

export { createMcpServer, toMcpTools, MCP_PROTOCOL_VERSIONS };

/**
 * Create an AEGIS-specific MCP server
 */
export function createAegisMcpServer(tools: any[], resources: any[] = []) {
  return createMcpServer({
    catalog: {
      list: () => tools,
      get: (name: string) => tools.find(t => t.name === name),
      call: async (name: string, args: any) => {
        const tool = tools.find(t => t.name === name);
        if (!tool) throw new Error(`Unknown tool: ${name}`);
        return tool.handler(args);
      }
    },
    name: 'aegis',
    version: '1.0.0',
    instructions: 'AEGIS Navigation Intelligence MCP Server. Provides access to live aircraft, vessels, satellites, weather, fires, earthquakes, and navigation data.',
    resources,
  });
}

export default {
  createMcpServer,
  toMcpTools,
  MCP_PROTOCOL_VERSIONS,
  createAegisMcpServer,
};
