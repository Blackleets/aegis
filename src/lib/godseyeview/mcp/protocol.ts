/**
 * @module lib/godseyeview/mcp/protocol
 * @description MCP protocol implementation extracted from gods-eye-view
 */

export const MCP_PROTOCOL_VERSIONS = Object.freeze([
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
]);

const PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INVALID_PARAMS = -32602;
const INTERNAL_ERROR = -32603;
const RESOURCE_NOT_FOUND = -32002;
const TOOL_ERROR = -32000;

export class ToolError extends Error {
  constructor(
    public code: string,
    message: string,
    public retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'ToolError';
  }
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
  handler: (args: Record<string, unknown>, context: { signal: AbortSignal }) => Promise<MCPToolResult>;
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

export interface MCPToolCall {
  name: string;
  arguments: Record<string, unknown>;
}

export interface MCPServer {
  handle(message: MCPMessage, context: { signal: AbortSignal }): Promise<MCPResponse | null>;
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

export function toMcpTools(
  catalog: { list: () => MCPTool[]; get: (name: string) => MCPTool | undefined },
  options: { descriptions?: Record<string, { title?: string; description?: string }>; decorate?: (def: any, tool: MCPTool) => any } = {}
) {
  return catalog.list().map(tool => {
    const override = options.descriptions?.[tool.name] || {};
    const title = override.title ?? tool.title;
    const definition = {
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

export function createMcpServer(config: {
  catalog: {
    list: () => MCPTool[];
    get: (name: string) => MCPTool | undefined;
    call: (name: string, args: Record<string, unknown>, context: { signal: AbortSignal }) => Promise<MCPToolResult>;
  };
  name: string;
  version: string;
  instructions?: string;
  descriptions?: Record<string, { title?: string; description?: string }>;
  decorate?: (def: any, tool: MCPTool) => any;
  resources?: MCPResource[];
}) {
  const tools = () => toMcpTools(config.catalog, { descriptions: config.descriptions, decorate: config.decorate });
  const resourceByUri = new Map(config.resources?.map(r => [r.uri, r]) ?? []);
  
  const methods = {
    initialize(params: any) {
      const requested = params?.protocolVersion;
      return {
        protocolVersion: MCP_PROTOCOL_VERSIONS.includes(requested) ? requested : MCP_PROTOCOL_VERSIONS[0],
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
      resources: config.resources?.map(({ text, ...entry }) => entry) ?? [],
    }),
    'resources/read'(params: any) {
      const resource = resourceByUri.get(params?.uri);
      if (!resource) throw rpcError(RESOURCE_NOT_FOUND, `Unknown resource: ${params?.uri}`);
      const { uri, mimeType, text, _meta } = resource;
      return { contents: [{ uri, mimeType, text, ...(_meta ? { _meta } : {}) }] };
    },
    async 'tools/call'(params: any, { signal }: { signal: AbortSignal }) {
      if (typeof params?.name !== 'string') throw rpcError(INVALID_PARAMS, 'tools/call needs a tool name');
      const tool = config.catalog.get(params.name);
      if (!tool) throw rpcError(INVALID_PARAMS, `Unknown tool: ${params.name}`);
      
      try {
        const result = await config.catalog.call(params.name, params.arguments ?? {}, { signal });
        const appOnly = tool.ui?.visibility?.includes('model') === false;
        return {
          content: [
            { type: 'text', text: result.summary ?? '' },
            ...(appOnly ? [] : [{ type: 'text', text: JSON.stringify(result.data) }]),
            ...(result.images || []).map(item => ({
              type: 'image',
              data: item.data,
              mimeType: item.mimeType,
            })),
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
      if (!isObject(message) || message.jsonrpc !== '2.0') return failure(message?.id ?? null, INVALID_REQUEST, 'Invalid JSON-RPC message');
      const isRequest = message.id !== undefined;
      if (typeof message.method !== 'string') return isRequest && message.result === undefined && message.error === undefined ? failure(message.id, INVALID_REQUEST, 'Missing method') : null;
      if (!isRequest) return null;
      const method = Object.hasOwn(methods, message.method) ? methods[message.method] : null;
      if (!method) return failure(message.id, METHOD_NOT_FOUND, `Unknown method: ${message.method}`);
      if (message.params !== undefined && !isObject(message.params)) return failure(message.id, INVALID_PARAMS, 'params must be an object');
      
      try {
        const result = await method(message.params, { signal });
        return { jsonrpc: '2.0', id: message.id, result };
      } catch (error: any) {
        if (error?.rpcCode) return failure(message.id, error.rpcCode, error.message);
        return failure(message.id, INTERNAL_ERROR, 'Internal error');
      }
    },
  });
}

export const INVALID_REQUEST = -32600;
export const METHOD_NOT_FOUND = -32601;
export const INVALID_PARAMS = -32602;
export const INTERNAL_ERROR = -32603;
export const RESOURCE_NOT_FOUND = -32002;
export const TOOL_ERROR = -32000;

export const MCP_PROTOCOL_VERSIONS = Object.freeze([
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
]);

export function toMcpTools(catalog: any, options: any = {}) {
  return catalog.list().map((tool: any) => {
    const override = options.descriptions?.[tool.name] || {};
    const title = override.title ?? tool.title;
    const definition = {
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

export function createMcpServer(config: any) {
  return createMcpServer(config);
}

export default {
  createMcpServer,
  toMcpTools,
  MCP_PROTOCOL_VERSIONS,
  ToolError,
};
