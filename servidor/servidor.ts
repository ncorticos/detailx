// Servidor MCP da app: ensina a IA a desenhar, verifica e avalia o que ela faz, e devolve a ligação. Não guarda nada.
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server'
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server'
import * as z from 'zod/v4'
import { ENDERECO } from '../src/partilha/ligacao'
import { escreverLigacaoIA } from '../src/partilha/ligacaoIA'
import { t } from '../src/textos'
import { daIA, escreverResumo, prepararPormenor } from './pormenor'

const s = t.servidor, VISTA = 'ui://detalhes-construtivos/pormenor.html'
/** Um desenho com 400 peças fica muito abaixo disto. */
const MAX_CORPO = 300_000
const texto = (text: string) => ({ content: [{ type: 'text' as const, text }] })
const soLe = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
/** Textos que não mudam entre pedidos: escrevem-se ao construir, porque o alojamento conta o tempo de cada pedido. */
export interface Gerados { vista: string; regras: string; modelos: string }

function criarMcp({ vista, regras, modelos }: Gerados) {
  const m = new McpServer({ name: 'detalhes-construtivos', title: s.nome, version: '1.0.0' }, { instructions: s.instrucoes })
  m.registerTool('como_desenhar', { title: s.ferramentas.como.titulo, description: s.ferramentas.como.nota, annotations: soLe }, () => texto(regras))
  m.registerTool('modelos_prontos', { title: s.ferramentas.modelos.titulo, description: s.ferramentas.modelos.nota, annotations: soLe }, () => texto(modelos))
  const c = s.campos, solto = z.record(z.string(), z.unknown()).optional()
  registerAppTool(m, 'desenhar', {
    title: s.ferramentas.desenhar.titulo, description: s.ferramentas.desenhar.nota, annotations: soLe, _meta: { ui: { resourceUri: VISTA } },
    inputSchema: z.object({
      pedido: z.string().describe(c.pedido), desenho: solto.describe(c.desenho), modelo: z.string().optional().describe(c.modelo), medidas: solto.describe(c.medidas), materiais: solto.describe(c.materiais),
      ligacao: z.string().optional().describe(c.ligacao), escolha: solto.describe(c.escolha), duvidas: z.array(z.string()).optional().describe(c.duvidas),
    }),
  }, async (p) => {
    const r = prepararPormenor(p), mau = 'recusado' in r
    return { ...texto(escreverResumo(r, mau ? '' : await escreverLigacaoIA(daIA(p)))), ...(mau ? { isError: true } : {}) }
  })
  registerAppResource(m, s.nome, VISTA, {}, () => ({ contents: [{ uri: VISTA, mimeType: RESOURCE_MIME_TYPE, text: vista, _meta: { ui: { prefersBorder: true } } }] }))
  return m
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': '*' }

export function criarServidor(g: Gerados) {
  const mcp = createMcpHandler(() => criarMcp(g))
  return {
    async fetch(pedido: Request): Promise<Response> {
      const { pathname } = new URL(pedido.url)
      if (pathname !== '/ligar') return pathname === '/' ? Response.redirect(ENDERECO, 302) : new Response(null, { status: 404 })
      if (pedido.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
      if (Number(pedido.headers.get('content-length') ?? 0) > MAX_CORPO) return new Response(null, { status: 413, headers: CORS })
      const r = await mcp.fetch(pedido), h = new Headers(r.headers)
      for (const [k, v] of Object.entries(CORS)) h.set(k, v)
      return new Response(r.body, { status: r.status, headers: h })
    },
  }
}
