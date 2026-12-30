import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { beforeAll, describe, expect, it } from 'vitest'
import { EXEMPLO_DESENHO } from '../src/modelo/descrever/exemploDesenho'
import { escreverModelos, escreverRegras, lerResposta } from '../src/modelo/descrever/pedidoIA'
import { escreverLigacaoIA, lerLigacaoIA } from '../src/partilha/ligacaoIA'
import { t } from '../src/textos'
import { criarServidor } from './servidor'
import regras from '../docs/regras-da-app.md?raw'

const servidor = criarServidor({ vista: '<p>vista</p>', regras: escreverRegras(t.servidor.inicio, regras, t), modelos: escreverModelos(t) }), cliente = new Client({ name: 'teste', version: '1' })
const pedido = 'Pala em betão de 70 cm numa fachada com capoto de 8 cm, em Lisboa'
const chamar = async (name: string, args: Record<string, unknown> = {}) => { const r = await cliente.callTool({ name, arguments: args }); return { mau: !!r.isError, texto: (r.content as { text: string }[]).map((c) => c.text).join('\n') } }
const ligacaoEm = (s: string) => s.match(/https:\S+#ia=\S+/)?.[0] ?? ''
beforeAll(() => cliente.connect(new StreamableHTTPClientTransport(new URL('https://teste.local/ligar'), { fetch: (u, i) => servidor.fetch(new Request(u, i)) })))

describe('servidor da ligação à IA', () => {
  it('mostra três ferramentas que só leem, e a vista do desenho', async () => {
    const { tools } = await cliente.listTools(); expect(tools.map((f) => f.name).sort()).toEqual(['como_desenhar', 'desenhar', 'modelos_prontos'])
    expect(tools.every((f) => f.annotations?.readOnlyHint)).toBe(true)
    const uri = (tools.find((f) => f.name === 'desenhar')!._meta!.ui as { resourceUri: string }).resourceUri, { contents } = await cliente.readResource({ uri })
    expect(contents[0]).toMatchObject({ mimeType: 'text/html;profile=mcp-app', text: '<p>vista</p>' }); expect(cliente.getInstructions()).toContain('como_desenhar')
  })
  it('ensina a desenhar pela ferramenta e não por JSON na conversa', async () => {
    const { texto } = await chamar('como_desenhar'); expect(texto).toContain('Chama a ferramenta "desenhar"'); expect(texto).toContain('"betao-armado"'); expect(texto).not.toContain('Responde só com')
    expect((await chamar('modelos_prontos')).texto).toContain('"soleira"')
  })
  it('desenha de raiz, avalia e dá uma ligação que a app abre igual', async () => {
    const r = await chamar('desenhar', { pedido, ...EXEMPLO_DESENHO }); expect(r.mau).toBe(false)
    expect(r.texto).toContain('U = 0,38 W/(m²·K)'); expect(r.texto).not.toContain(t.servidor.avisos)
    const url = new URL(ligacaoEm(r.texto)), d = await lerLigacaoIA(url.hash); expect(url.pathname).toBe('/detailx/app/'); expect(url.href.length).toBeLessThan(3000)
    if (!d || d === 'estragada') throw new Error(); expect(d.frase).toBe(pedido)
    expect(lerResposta(d.resposta, d.frase, t)).toMatchObject({ desenho: { avisos: [], doc: { nome: 'Pala em betão na fachada' } } })
  })
  it('usa um modelo pronto ou uma situação do catálogo', async () => {
    for (const a of [{ modelo: 'parede', medidas: { isolamento: 120 }, materiais: { isolamento: 'cortica' } }, { ligacao: 'soleira', escolha: { parede: 'exterior', isolamento: 100 } }]) {
      const r = await chamar('desenhar', { pedido: 'x', ...a }); expect(r.mau, r.texto).toBe(false); expect(ligacaoEm(r.texto)).not.toBe('')
    }
  })
  it('devolve os erros para a IA corrigir, sem ligação', async () => {
    const d = EXEMPLO_DESENHO.desenho
    for (const [a, o] of [[{}, 'como_desenhar'], [{ modelo: 'nave' }, 'nave'], [{ modelo: 'parede', medidas: { isolamento: 9000 } }, '9000'], [{ desenho: { ...d, pecas: [{ tipo: 'retangulo', material: 'betao', x1: 0, y1: 0, x2: 1, y2: 1 }] } }, 'betao-armado'], [{ desenho: { pecas: 3 } }, 'pecas']] as const) {
      const r = await chamar('desenhar', { pedido, ...a }); expect(r.mau).toBe(true); expect(r.texto).toContain(o); expect(ligacaoEm(r.texto)).toBe('')
    }
    const r = await chamar('desenhar', { pedido, desenho: { ...d, escala: 5 } }); expect(r.mau).toBe(false); expect(r.texto).toContain('Cabe a 1:10')
  })
  it('só responde no endereço da ligação e recusa pedidos enormes', async () => {
    expect((await servidor.fetch(new Request('https://teste.local/'))).status).toBe(302); expect((await servidor.fetch(new Request('https://teste.local/outra'))).status).toBe(404)
    expect((await servidor.fetch(new Request('https://teste.local/ligar', { method: 'POST', body: 'x', headers: { 'content-length': '999999' } }))).status).toBe(413)
  })
  it('uma ligação cortada ou de outra coisa não abre nada', async () => {
    const h = new URL(await escreverLigacaoIA({ frase: 'a', resposta: '{}' })).hash
    expect(await lerLigacaoIA('')).toBeNull(); expect(await lerLigacaoIA('#exemplo=parede')).toBeNull(); expect(await lerLigacaoIA(h.slice(0, -6))).toBe('estragada'); expect(await lerLigacaoIA('#ia=%%%')).toBe('estragada')
  })
})
