import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { en } from './en'
import { pt, type Textos } from './pt'
import type { Documento } from '../modelo/tipos'

type Folha = [caminho: string, texto: string]
const folhas = (v: unknown, c = ''): Folha[] => (typeof v === 'string' ? [[c, v]] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => folhas(x, `${c}.${k}`)) : [])
/** Nomes próprios e títulos de documentos, que ficam em português. */
const PROPRIOS = /Guia SCE, Parâmetros de Cálculo|Catálogo de Elementos Constructivos del? CTE|Catálogo de Elementos Constructivos do CTE|Cânhamor|Térmico e Acústico|Bloco Termoacústico|Bloco TérmicoproETICS|Itecons|Portuguese|Português|RA dos Açores|Açores|Magalhães|Diário da República|Santarém|Lezíria do Tejo/g
const PALAVRA_PT = /(?<!\p{L})(?:de|da|dos|das|para|por|uma|não|são|ou|em|na|que|os|parede|laje|isolamento|cobertura|pavimento|betão|tijolo|janela|espessura|camada|exterior e|tabela|quadro|anexo)(?!\p{L})/u
export const emPortugues = (s: string) => { const x = s.replace(/\{\w+\}/g, '').replace(PROPRIOS, ''); return /[ãõçâêôáéíóúàÁÉÍÓÚÇ«»]/.test(x) || PALAVRA_PT.test(x) || /\d,\d(?!\d\d)/.test(x) }

describe('o inglês acompanha o português', () => {
  const p = folhas(pt), e = new Map(folhas(en))
  it('tem os mesmos textos, com os mesmos lugares por preencher', () => {
    expect([...e.keys()].filter((k) => !p.some(([q]) => q === k))).toEqual([])
    const chaves = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join()
    expect(p.filter(([k, v]) => !e.has(k) || chaves(e.get(k)!) !== chaves(v)).map(([k]) => k)).toEqual([])
  })
  it('não tem português, a não ser no que só a IA lê', () => {
    const daIA = /^\.(servidor|alterar\.pedido|descrever\.pedido|descrever\.livre\.pedido)/
    expect([...e].filter(([k, v]) => !daIA.test(k) && emPortugues(v)).map(([k, v]) => `${k}: ${v}`)).toEqual([])
  })
})

describe('com a app em inglês', () => {
  beforeAll(() => {
    vi.resetModules()
    vi.stubGlobal('window', { location: { search: '?lang=en', pathname: '/app/' }, localStorage: { getItem: () => null, setItem: () => {} } })
  })
  afterAll(() => { vi.unstubAllGlobals(); vi.resetModules() })

  it('escreve em inglês os materiais, as fontes e os desenhos', async () => {
    const { t } = await import('./index'), { materiais, artesIniciais } = await import('../modelo/materiais'), { modelos } = await import('../modelo/modelos'), { ligacoes, criarSituacao, todasEscolhas } = await import('../modelo/catalogo')
    const docs = [...modelos.map((m) => m.criar({}, t)), ...ligacoes.flatMap((l) => todasEscolhas(l).filter((_, i) => i % 7 === 0).map((e) => criarSituacao(l, e, t)))]
    const vistos = new Set([...folhas(materiais.map(({ id: _, arte: _a, trama: _t, cor: _c, ...m }) => m)), ...folhas(artesIniciais().map((a) => a.nome))].map(([, v]) => v))
    for (const d of docs) { vistos.add(d.nome); for (const l of d.layers) vistos.add(l.nome); for (const o of d.objetos) { if (o.tipo === 'elemento') vistos.add(o.nome); if (o.tipo === 'texto') vistos.add(o.conteudo) } }
    expect([...vistos].filter(emPortugues)).toEqual([])
    expect(vistos.has('Exterior wall')).toBe(true)
  })
  it('escreve em inglês os relatórios, com ponto decimal, e liga as fontes', async () => {
    const { t } = await import('./index'), { modelos } = await import('../modelo/modelos'), [{ calcularTermica }, { calcularCondensacao }, { calcularBalancoAnual }, { calcularCarbono }, { calcularSom }, { calcularPassos }, { calcularExigencias }] = await Promise.all([import('../modelo/termica'), import('../modelo/condensacao'), import('../modelo/balancoAnual'), import('../modelo/carbono'), import('../modelo/som'), import('../modelo/passos'), import('../modelo/exigencias')])
    const [{ relatorioTermico }, { relatorioCondensacao }, { relatorioBalanco }, { relatorioCarbono }, { relatorioSom }, { relatorioPassos }, { relatorioExigencias }] = await Promise.all([import('../modelo/relatorioTermico'), import('../modelo/relatorioCondensacao'), import('../modelo/relatorioBalanco'), import('../modelo/relatorioCarbono'), import('../modelo/relatorioSom'), import('../modelo/relatorioPassos'), import('../modelo/relatorioExigencias')])
    const relatoriosDe = (doc: Documento, textos: Textos): unknown[] => (doc.linhas ?? []).flatMap((linha) => {
      const conta = calcularTermica(doc, linha)
      if (!conta) return []
      const c = calcularCondensacao(conta, linha), b = calcularBalancoAnual(conta, linha, c), p = calcularPassos(doc, linha), e = calcularExigencias(conta, linha, p?.conta.L ?? null), carbono = calcularCarbono(doc, linha), som = calcularSom(doc, linha)
      return [relatorioTermico(conta, textos, e.chuva), relatorioCondensacao(c, textos), relatorioBalanco(b, 180, textos), carbono && relatorioCarbono(carbono, textos, 2026), som && relatorioSom(som, textos), p && relatorioPassos(p.conta, textos), relatorioExigencias(e, textos)]
    })
    const maus = new Set<string>()
    let n = 0
    for (const m of modelos) for (const r of relatoriosDe(m.criar({}, t), t)) for (const [k, v] of folhas(r)) { n++; if (!/ligacao$|\.cor$/.test(k) && emPortugues(v)) maus.add(v) }
    expect([...maus]).toEqual([]); expect(n).toBeGreaterThan(1000)
  })
  it('passa para inglês um projeto feito em português, e de volta, sem tocar no que a pessoa escreveu', async () => {
    const { projetoNaLingua } = await import('./projetoNaLingua')
    const p = { nome: 'Casa do Zé', detalhes: [{ nome: pt.modelos.lista.parede.nome, layers: [{ nome: 'Construção' }], objetos: [{ nome: 'Parede exterior' }, { conteudo: 'Garganta 180 mm' }, { conteudo: 'Ver com o engenheiro' }] }], materiais: [{ nome: 'Vidro' }] }
    const i = projetoNaLingua(p)
    expect(i).toMatchObject({ nome: 'Casa do Zé', detalhes: [{ nome: en.modelos.lista.parede.nome, layers: [{ nome: 'Construction' }], objetos: [{ nome: 'Exterior wall' }, { conteudo: en.modelos.textos.garganta.replace('{n}', '180') }, { conteudo: 'Ver com o engenheiro' }] }], materiais: [{ nome: 'Vidro' }] })
    expect(projetoNaLingua(i, false)).toEqual(p); expect(projetoNaLingua(i)).toBe(i)
  })
  it('lê e escreve números americanos sem estragar os europeus', async () => {
    const { lerNumero, formatarValor } = await import('../modelo/numeros')
    expect([lerNumero('1,200'), lerNumero('1,234.5'), lerNumero('0,045'), lerNumero('0.045'), lerNumero('12,5'), formatarValor(12.5)]).toEqual([1200, 1234.5, 0.045, 0.045, 12.5, '12.5'])
  })
  it('põe a língua nas ligações partilhadas', async () => expect((await import('../partilha/ligacao')).ligacao('x')).toBe('https://ncorticos.github.io/detailx/v/?lang=en#x'))
})
it('cada nome escrito em português volta igual do inglês', async () => {
  const { PARES, nomeNaLingua } = await import('./projetoNaLingua')
  expect(PARES.filter(([p]) => nomeNaLingua(nomeNaLingua(p, true), false) !== p).map(([p, e]) => `${p} → ${e} → ${nomeNaLingua(e, false)}`)).toEqual([])
})
