import { readFile } from 'node:fs/promises';
const variants = JSON.parse(await readFile(new URL('../src/data/variants.json', import.meta.url), 'utf8'));
const apiBase = process.env.CUSTOM_SNEAKERS_API ?? 'http://127.0.0.1:4174';
const protocolVersion = '2025-11-25';

const tools = [
  {
    name: 'list_variants',
    description: 'List sneaker variants, prices in EUR, and available shoe pieces.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_cart',
    description: 'Read the current custom sneakers cart from the local API.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'replace_cart',
    description: 'Replace the local cart. Each item needs id, variantId, size (EU 38–45), colors keyed by piece id with hex values, and quantity (1–999).',
    inputSchema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              variantId: { type: 'string' },
              size: { type: 'integer', minimum: 38, maximum: 45 },
              colors: { type: 'object', additionalProperties: { type: 'string' } },
              quantity: { type: 'integer', minimum: 1, maximum: 999 },
            },
            required: ['id', 'variantId', 'size', 'colors', 'quantity'],
            additionalProperties: false,
          },
        },
      },
      required: ['items'],
      additionalProperties: false,
    },
  },
];

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function result(id, value) {
  send({ jsonrpc: '2.0', id, result: value });
}

function error(id, code, message) {
  send({ jsonrpc: '2.0', id, error: { code, message } });
}

async function callTool(name, args) {
  if (name === 'list_variants') return { currency: variants.currency, units: variants.units, variants: variants.variants, pieces: variants.pieces };
  if (name === 'get_cart') {
    const response = await fetch(`${apiBase}/api/cart`);
    if (!response.ok) throw new Error(`Local API returned HTTP ${response.status}`);
    return response.json();
  }
  if (name === 'replace_cart') {
    const response = await fetch(`${apiBase}/api/cart`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(args.items),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? `Local API returned HTTP ${response.status}`);
    return body;
  }
  throw new Error(`Unknown tool: ${name}`);
}

async function handle(message) {
  if (!message || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    if (message?.id !== undefined) error(message.id, -32600, 'Invalid JSON-RPC request');
    return;
  }
  const { id, method, params = {} } = message;
  if (method === 'notifications/initialized' || method === 'notifications/cancelled') return;
  if (method === 'initialize') {
    result(id, {
      protocolVersion,
      capabilities: { tools: {} },
      serverInfo: { name: 'custom-sneakers', version: '1.0.0' },
    });
    return;
  }
  if (method === 'ping') return result(id, {});
  if (method === 'tools/list') return result(id, { tools });
  if (method === 'tools/call') {
    try {
      const value = await callTool(params.name, params.arguments ?? {});
      result(id, { content: [{ type: 'text', text: JSON.stringify(value) }], structuredContent: value, isError: false });
    } catch (cause) {
      result(id, { content: [{ type: 'text', text: cause instanceof Error ? cause.message : 'Tool call failed' }], isError: true });
    }
    return;
  }
  if (id !== undefined) error(id, -32601, `Method not found: ${method}`);
}

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  let newline;
  while ((newline = buffer.indexOf('\n')) !== -1) {
    const line = buffer.slice(0, newline);
    buffer = buffer.slice(newline + 1);
    if (!line.trim()) continue;
    try {
      void handle(JSON.parse(line)).catch(() => {});
    } catch {
      error(null, -32700, 'Parse error');
    }
  }
});

process.stdin.on('end', () => {
  if (buffer.trim()) {
    try {
      void handle(JSON.parse(buffer)).catch(() => {});
    } catch {
      error(null, -32700, 'Parse error');
    }
  }
});
