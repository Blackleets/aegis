/**
 * @module lib/godseyeview/mcp/protocol
 * @description MCP protocol implementation extracted from gods-eye-view
 */

export const MCP_PROTOCOL_VERSIONS = Object.freeze([
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
]);

const _PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INVALID_PARAMS = -32602;
const INTERNAL_ERROR = -32603;
const RESOURCE_NOT_FOUND = -32002;
const _TOOL_ERROR = -32000;

export class ToolError extends Error {
  constructor(
    public _code: string,
    message: string,
    public _retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'ToolError';
  }

  get code() { return this._code; }
  get retryAfterSeconds() { return this._retryAfterSeconds; }
}

export interface MCPTool {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: Record<string, unknown>;
  ui?: {
    resourceUri?: string;
    visibility?: string[];
  };
  handler: (_args: Record<string, unknown>, _context: { signal: AbortSignal }) => Promise<InternalToolResult>;
}

export interface MCPResource {
  uri: string;
  mimeType: string;
  text: string;
  _meta?: Record<string, unknown>;
}

export interface MCPToolResult {
  content: Array<{
    type: 'text' | 'image' | 'resource';
    text?: string;
    data?: string;
    mimeType?: string;
  }>;
  structuredContent?: Record<string, unknown>;
  isError: boolean;
}

/** Internal tool result format returned by tool handlers before MCP formatting. */
export interface InternalToolResult {
  summary?: string;
  data?: unknown;
  images?: Array<{ data: string; mimeType: string }>;
}

export interface MCPToolCall {
  name: string;
  arguments: Record<string, unknown>;
}

export interface MCPServer {
  handle(_message: MCPMessage, _context: { signal: AbortSignal }): Promise<MCPResponse | null>;
}

export interface MCPMessage {
  jsonrpc: '2.0';
  id?: string | number;
  method: string;
  params?: Record<string, unknown>;
}

export interface MCPResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

interface McpToolDefinition {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: Record<string, unknown>;
  _meta?: Record<string, unknown>;
}

interface McpServerConfig {
  catalog: {
    list: () => MCPTool[];
    get: (_name: string) => MCPTool | undefined;
    call: (_name: string, _args: Record<string, unknown>, _context: { signal: AbortSignal }) => Promise<InternalToolResult>;
  };
  name: string;
  version: string;
  instructions?: string;
  descriptions?: Record<string, { title?: string; description?: string }>;
  decorate?: (_def: McpToolDefinition, _tool: MCPTool) => McpToolDefinition;
  resources?: MCPResource[];
}

export function toMcpTools(
  catalog: { list: () => MCPTool[]; get: (_name: string) => MCPTool | undefined },
  options: { descriptions?: Record<string, { title?: string; description?: string }>; decorate?: (_def: McpToolDefinition, _tool: MCPTool) => McpToolDefinition } = {}
): McpToolDefinition[] {
  return catalog.list().map((tool) => {
    const override = options.descriptions?.[tool.name] || {};
    const title = override.title ?? tool.title;
    const definition: McpToolDefinition = {
      name: tool.name,
      title,
      description: override.description ?? tool.description,
      inputSchema: tool.inputSchema,
      annotations: { title, ...tool.annotations },
      ...(tool.ui ? {
        _meta: {
          ui: { ...tool.ui },
          ...(tool.ui.resourceUri ? { 'ui/resourceUri': tool.ui.resourceUri } : {}),
        },
      } : {}),
    };
    return options.decorate ? { ...definition, ...options.decorate(definition, tool) } : definition;
  });
}

function rpcError(code: number, message: string): MCPResponse {
  return { jsonrpc: '2.0', id: null, error: { code, message } };
}

function failure(id: string | number | null, code: number, message: string): MCPResponse {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function createMcpServer(config: McpServerConfig) {
  const tools = () => toMcpTools(config.catalog, { descriptions: config.descriptions, decorate: config.decorate });
  const resourceByUri = new Map(config.resources?.map((r) => [r.uri, r]) ?? []);
  
  const methods = {
    initialize(params: Record<string, unknown>) {
      const requested = params?.protocolVersion as string | undefined;
      return {
        protocolVersion: MCP_PROTOCOL_VERSIONS.includes(requested ?? '') ? requested : MCP_PROTOCOL_VERSIONS[0],
        capabilities: {
          tools: { listChanged: false },
          ...(config.resources?.length ? { resources: { listChanged: false } } : {}),
        },
        serverInfo: { name: config.name, version: config.version },
        ...(config.instructions ? { instructions: config.instructions } : {}),
      };
    },
    ping: () => ({}),
    'tools/list': () => ({ tools: tools() }),
    'resources/list': () => ({
      resources: config.resources?.map(({ text: _text, ...entry }) => entry) ?? [],
    }),
    'resources/read'(params: Record<string, unknown>) {
      const resource = resourceByUri.get(params?.uri as string);
      if (!resource) throw rpcError(RESOURCE_NOT_FOUND, `Unknown resource: ${params?.uri}`);
      const { uri, mimeType, text, _meta } = resource;
      return { contents: [{ uri, mimeType, text, ...(_meta ? { _meta } : {}) }] };
    },
    async 'tools/call'(params: Record<string, unknown>, { signal }: { signal: AbortSignal }) {
      if (typeof params?.name !== 'string') throw rpcError(INVALID_PARAMS, 'tools/call needs a tool name');
      const tool = config.catalog.get(params.name);
      if (!tool) throw rpcError(INVALID_PARAMS, `Unknown tool: ${params.name}`);
      
      try {
        const result = await config.catalog.call(params.name, (params.arguments ?? {}) as Record<string, unknown>, { signal });
        const appOnly = tool.ui?.visibility?.includes('model') === false;
        return {
          content: [
            { type: 'text', text: result.summary ?? '' },
            ...(appOnly ? [] : [{ type: 'text', text: JSON.stringify(result.data) }]),
            ...((result.images || []).map((item) => ({
              type: 'image',
              data: item.data,
              mimeType: item.mimeType,
            }))),
          ],
          structuredContent: result.data,
          isError: false,
        };
      } catch (error) {
        if (signal?.aborted) throw error;
        const known = error instanceof ToolError;
        return {
          content: [{ type: 'text', text: known ? error.message : 'The tool failed; try again later' }],
          structuredContent: {
            error: known ? error.code : 'unavailable',
            ...(known && error.retryAfterSeconds != null ? { retry_after_seconds: error.retryAfterSeconds } : {}),
          },
          isError: true,
        };
      }
    },
  };

  return Object.freeze({
    async handle(message: MCPMessage, { signal } = { signal: new AbortSignal() }): Promise<MCPResponse | null> {
      const messageId = message.id ?? null;
      if (!isObject(message) || message.jsonrpc !== '2.0') return failure(messageId, INVALID_REQUEST, 'Invalid JSON-RPC message');
      const isRequest = message.id !== undefined;
      if (typeof message.method !== 'string') return isRequest && message.result === undefined && message.error === undefined ? failure(messageId, INVALID_REQUEST, 'Missing method') : null;
      if (!isRequest) return null;
      const method = Object.hasOwn(methods, message.method) ? methods[message.method as keyof typeof methods] : null;
      if (!method) return failure(messageId, METHOD_NOT_FOUND, `Unknown method: ${message.method}`);
      if (message.params !== undefined && !isObject(message.params)) return failure(messageId, INVALID_PARAMS, 'params must be an object');
      
      try {
        const result = await method(message.params ?? {}, { signal });
        return { jsonrpc: '2.0', id: messageId, result };
      } catch (error: unknown) {
        const err = error as { rpcCode?: number; message?: string };
        if (err?.rpcCode) return failure(messageId, err.rpcCode, err.message ?? 'Internal error');
        return failure(messageId, INTERNAL_ERROR, 'Internal error');
      }
    },
  });
}

export { INVALID_REQUEST, METHOD_NOT_FOUND, INVALID_PARAMS, INTERNAL_ERROR, RESOURCE_NOT_FOUND, TOOL_ERROR };

export const protocolModule = {
  createMcpServer,
  toMcpTools,
  MCP_PROTOCOL_VERSIONS,
  ToolError,
};
