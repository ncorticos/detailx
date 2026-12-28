import { describe, expect, it } from 'vitest'
import { t } from '../../textos'
import { criarEstado } from '../../estado/editor'
import { formasDesenho } from '../desenho'
import { escreverProjeto, lerProjeto } from '../ficheiro'
import { projetoDe } from '../projeto'
import { comporFolha } from '../folha'
import { larguraHelvetica } from '../letras'
import { construirLegenda } from '../legenda'
import { pecaEm, pecasDe } from '../pecas'
import type { Segmento } from '../tramas'
import type { Documento, Polilinha } from '../tipos'
import { medidasIniciais, modelos, type Medidas, type Modelo } from '.'

interface Caixa { x1: number; y1: number; x2: number; y2: number; nome: string }
const tocam = (a: Caixa, b: Caixa) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2
const corta = (c: Caixa, [x1, y1, x2, y2]: Segmento) => {
  let de = 0, ate = 1
  for (const [p, d, m, n] of [[x1, x2 - x1, c.x1, c.x2], [y1, y2 - y1, c.y1, c.y2]]) {
    if (Math.abs(d) < 1e-9) { if (p <= m || p >= n) return false; continue }
    const [u, v] = [(m - p) / d, (n - p) / d].sort((a, b) => a - b); de = Math.max(de, u); ate = Math.min(ate, v)
  }
  return ate - de > 1e-6
}
/** Todas as opções de cada medida, e todos os extremos combinados. */
function* casos(m: Modelo): Generator<Medidas> {
  yield medidasIniciais(m)
  for (const p of m.parametros) for (const v of p.opcoes) yield { ...medidasIniciais(m), [p.id]: v }
  // Medidas intermédias, que se podem pedir por palavras
  for (const p of m.parametros) for (let i = 1; i < p.opcoes.length; i++) yield { ...medidasIniciais(m), [p.id]: Math.round((p.opcoes[i - 1] + p.opcoes[i]) / 2) + 3 }
  for (let i = 0; i < 2 ** m.parametros.length; i++) yield Object.fromEntries(m.parametros.map((p, j) => [p.id, i & (1 << j) ? p.opcoes[p.opcoes.length - 1] : p.opcoes[0]]))
}
/** Colisões entre números, textos, etiquetas, linhas de cota e de chamada, e textos sobre peças. */
function colisoes(d: Documento): string[] {
  const p = d.escala, formas = formasDesenho(d).filter((f) => f.layer === 'cotas'), r: string[] = []
  const circulos = formas.flatMap((f): Caixa[] => (f.t === 'circulo' && f.raio > p ? [{ x1: f.centro.x - f.raio, x2: f.centro.x + f.raio, y1: f.centro.y - f.raio, y2: f.centro.y + f.raio, nome: `etiqueta ${f.centro.x},${f.centro.y}` }] : []))
  const textos = formas.flatMap((f): Caixa[] => {
    if (f.t !== 'texto' || f.negrito) return []
    const l = larguraHelvetica(f.texto, f.tamanho), x = f.ancora === 'meio' ? f.x - l / 2 : f.x
    return [{ x1: x, x2: x + l, y1: f.y, y2: f.y + f.tamanho * 0.72, nome: `«${f.texto}» ${f.x},${f.y}` }]
  })
  const caixas = [...circulos, ...textos]
  caixas.forEach((a, i) => caixas.slice(i + 1).forEach((b) => { if (tocam(a, b)) r.push(`${a.nome} / ${b.nome}`) }))
  const linhas = formas.flatMap((f) => (f.t === 'tracos' ? f.segmentos : []))
  for (const c of textos) for (const s of linhas) if (corta(c, s)) r.push(`${c.nome} / linha ${s}`)
  for (const c of circulos) for (const s of linhas) {
    const margem = 0.05 * p
    if (corta({ ...c, x1: c.x1 + margem, x2: c.x2 - margem, y1: c.y1 + margem, y2: c.y2 - margem }, s) && !d.objetos.some((o) => o.tipo === 'etiqueta' && o.a.x === s[0] && o.a.y === s[1] && Math.abs(o.b.x - (c.x1 + c.x2) / 2) < 1e-6 && Math.abs(o.b.y - (c.y1 + c.y2) / 2) < 1e-6)) r.push(`${c.nome} / linha ${s}`)
  }
  for (const c of textos) for (const q of d.objetos.flatMap(pecasDe)) {
    const xs = q.poligono.map((v) => v.x), ys = q.poligono.map((v) => v.y)
    if (tocam(c, { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys), nome: '' })) r.push(`${c.nome} / ${q.materialId}`)
  }
  return r
}

describe.each(modelos.map((m) => [m.id, m] as const))('modelo %s', (_, m) => {
  const trocas = m.partes.flatMap((p) => p.opcoes.map((id) => ({ [p.id]: id })))
  const ultimo: Medidas = Object.fromEntries(m.parametros.map((p) => [p.id, p.opcoes[p.opcoes.length - 1]]))
  const todos = [...[...casos(m)].map((medidas) => ({ medidas, doc: m.criar(medidas, t) })), ...trocas.map((x) => ({ medidas: { ...ultimo, ...x } as Medidas, doc: m.criar(ultimo, t, x) }))]
  it('cabe na folha A4 com a legenda', () => {
    expect(todos.filter(({ doc }) => { const f = comporFolha(doc, t, new Date()); return !f.desenhoCabe || !f.legendaCabe || f.semLetra.length }).map((x) => x.medidas)).toEqual([])
  })
  it('numera todos os materiais e prende todas as etiquetas', () => {
    for (const { doc } of todos) {
      const apontados = doc.objetos.flatMap((o) => (o.tipo === 'etiqueta' ? [pecaEm(doc.objetos, o.a)?.materialId] : []))
      expect([...new Set(apontados)].sort()).toEqual(construirLegenda(doc).flatMap((g) => g.itens.map((i) => i.material.id)).sort())
      expect(doc.objetos.every((o) => o.tipo !== 'etiqueta' || o.objetoId)).toBe(true)
    }
  })
  it('não tem textos nem números sobrepostos', () => { expect([...new Set(todos.flatMap(({ doc, medidas }) => colisoes(doc).map((c) => `${JSON.stringify(medidas)}: ${c}`)))].slice(0, 12)).toEqual([]) })
  it('guarda-se e volta a abrir igual', () => { const projeto = projetoDe(todos[0].doc); expect(lerProjeto(escreverProjeto(projeto))).toEqual({ projeto }) })
})

describe('regras de construção', () => {
  const criar = (id: string, v: Medidas = {}) => modelos.find((m) => m.id === id)!.criar(v, t)
  it('pingadeira de 10 × 10 mm a 20 mm da extremidade', () => {
    for (const [id, lados] of [['cobertura', 2], ['caixilho', 1]] as const) for (const balanco of [40, 50, 60]) {
      const d = criar(id, { balanco }), pedra = d.objetos.find((o): o is Polilinha => o.tipo === 'polilinha' && o.materialId === 'pedra-natural')!
      const xs = pedra.pontos.map((p) => p.x), x1 = Math.min(...xs), x2 = Math.max(...xs), m = (x: number, y: number) => pecaEm([pedra], { x, y })
      const y = pedra.pontos[1].y
      for (const [x, s] of [[x1, 1], [x2, -1]].slice(0, lados)) {
        expect(m(x + s * 19, y + 5)).not.toBeNull(); expect(m(x + s * 21, y + 5)).toBeNull(); expect(m(x + s * 29, y + 5)).toBeNull(); expect(m(x + s * 31, y + 5)).not.toBeNull(); expect(m(x + s * 25, y + 12)).not.toBeNull()
      }
    }
  })
  it('isolamento contínuo nos encontros', () => {
    const em = (d: Documento, x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId
    const p = criar('parede'); for (let y = -470; y < 430; y += 10) expect(em(p, -40, y + 0.5)).toBe('cortica')
    const c = criar('cobertura'); for (let y = -470; y < 460; y += 10) expect(em(c, -40, y + 0.5)).toBe('cortica')
    for (let y = 65; y < 460; y += 10) expect(em(c, 180, y)).toBe('xps'); for (let x = 156; x < 850; x += 10) expect(em(c, x, 110)).toBe('xps')
    const f = criar('fundacao'); for (let y = -555; y < 280; y += 10) expect(em(f, -40, y)).toMatch(/xps|cortica/); expect(em(f, 230, -60)).toBe('xps')
    expect(em(criar('caixilho'), 1, 20)).toBe('xps')
  })
  it('impermeabilização do duche contínua e pavimento abaixo do quarto', () => {
    const d = criar('banho'), membrana = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId === 'membrana-pvc'
    for (let x = 126; x < 750; x += 5) expect(membrana(x, 56.5)).toBe(true); for (let y = 56; y < 480; y += 5) expect(membrana(126.5, y)).toBe(true)
    const topo = (nome: string) => { const o = d.objetos.find((x) => x.tipo === 'elemento' && x.nome === nome); return o?.tipo === 'elemento' ? o.y + o.camadas.reduce((s, c) => s + c.espessura, 0) : NaN }
    expect(topo('Pavimento do quarto') - topo('Pavimento do duche')).toBe(6)
  })
  it('usar um modelo guarda a obra e pode anular-se', () => {
    const e = criarEstado(), antes = e.getState().projeto; e.getState().novoDetalhe(criar('banho'))
    expect(e.getState().doc).toMatchObject({ codigo: 'D02', nome: 'Casa de banho: duche', projeto: 'Casa de exemplo' }); e.getState().anular(); expect(e.getState().projeto).toBe(antes)
  })
})
