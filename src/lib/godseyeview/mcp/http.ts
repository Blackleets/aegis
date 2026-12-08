/**
 * @module lib/godseyeview/mcp/http
 * @description HTTP handler for MCP server
 */

import { createMcpServer, type MCPMessage } from './protocol';

export function createMcpHttpHandler(mcpServer: ReturnType<typeof createMcpServer>) {
  return async function mcpHandler(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }
    
    const contentType = request.headers.get('content-type');
    if (!contentType?.includes('application/json')) {
      return new Response('Content-Type must be application/json', { status: 415 });
    }
    
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return new Response('Invalid JSON', { status: 400 });
    }
    
    // Validate that body is an object (basic MCP message validation)
    if (typeof body !== 'object' || body === null) {
      return new Response('Invalid request', { status: 400 });
    }
    
    const response = await mcpServer.handle(body as MCPMessage, { signal: request.signal });
    
    if (!response) return new Response(null, { status: 204 });
    
    return new Response(JSON.stringify(response), {
      headers: { 'content-type': 'application/json' },
      status: response.error ? 500 : 200,
    });
  };
}

export default createMcpHttpHandler;
