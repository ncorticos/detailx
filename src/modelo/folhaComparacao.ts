// Folha A4 que compara o mesmo detalhe sem e com a correção da ponte térmica, os dois à mesma escala.
import type { Textos } from '../textos/pt'
import { caixaFormas, formasDesenho, TINTA, transformar, type Forma } from './desenho'
import { escalaGrafica, escrever, formasLegenda, formasMoldura, semLetraEm } from './folha'
import { larguraHelvetica } from './letras'
import { remodelar } from './modelos/remodelar'
import { ligacaoDe, mesmaEscolha } from './catalogo'
import { formasPonte, lerPonte, lerSituacao, psiDe, trocarSituacao, type PonteDesenhada } from './ponteTermica'
import { nomeCompleto } from './projeto'
import { decimal, enumerar } from './relatorio'
import { ESCALAS, type Documento, type Escala, type Objeto } from './tipos'

export interface Lado { doc: Documento; ponte: PonteDesenhada; /** O que se lê por baixo do desenho. */ texto: string }
/** O detalhe sem correção e com a correção completa. O que foi mexido à mão fica. */
export function ladosDaPonte(doc: Documento, t: Textos): [sem: Lado, com: Lado] | null {
  const s = lerSituacao(doc, t), par = s && ligacaoDe(s.ligacao)!.par(s.escolha)
  if (s) {
    if (!par) return null
    const lado = (e: (typeof par)[number]): Lado => { const d = mesmaEscolha(e, s.escolha) ? doc : trocarSituacao(doc, e, t)!.doc, ponte = lerSituacao(d, t)!; return { doc: d, ponte, texto: ponte.porque } }
    return [lado(par[0]), lado(par[1])]
  }
  const p = lerPonte(doc, t)
  if (!p) return null
  const l = [0, p.opcoes[p.opcoes.length - 1]].flatMap((v): Lado[] => { const d = v === p.valor ? doc : remodelar(doc, { [p.parametro]: v }, {}, t)?.doc, ponte = d && lerPonte(d, t); return ponte ? [{ doc: d, ponte, texto: v ? ponte.corrige : ponte.porque }] : [] })
  return l.length === 2 ? [l[0], l[1]] : null
}
export const dizerU = (U: number) => `${decimal(U, 2)} W/(m²·K)`
export const dizerPsi = (psi: number) => `${decimal(psi, 2)} W/(m·K)`
/** ψ do desenho e, onde há, o U da zona. Sem ψ, diz o U ou porque não se dá. */
export function dizerLado({ doc, ponte }: Lado, t: Textos): string {
  const r = psiDe(doc, t)
  return r?.ok ? [`ψ = ${dizerPsi(r.valor.psi)}`, ...(ponte.local ? [dizerZona(ponte, t)] : [])].join('. ') : dizerZona(ponte, t)
}
/** Uma linha com o U da zona, ou porque não se dá. */
export function dizerZona({ local }: PonteDesenhada, t: Textos): string {
  const x = t.ponte
  if (!local) return x.pelosPsi
  return `${x.zona[local.nome]}: ${local.U === null ? `${x.preencher}${local.faltam.length ? ` (${enumerar(local.faltam, t.relatorios.e)})` : ''}` : dizerU(local.U)}`
}

const CAIXA = { largura: 88, altura: 88, base: 98 }, COLUNAS = [16, 110], LEGENDA = { x: 206, largura: 76, topo: 190, base: 36 }
/** Parte o texto em linhas que cabem na largura. */
function partir(texto: string, tamanho: number, largura: number): string[] {
  return texto.split(' ').reduce<string[]>((l, p) => { const u = l[l.length - 1], j = u ? `${u} ${p}` : p; return u !== undefined && larguraHelvetica(j, tamanho) <= largura ? [...l.slice(0, -1), j] : [...l, p] }, [])
}
/** Desenho sem cotas nem etiquetas, que a esta escala não se leem. Os textos ficam centrados onde estavam. */
function semNotas(doc: Documento, escala: Escala): Documento {
  return { ...doc, escala, objetos: doc.objetos.flatMap((o): Objeto[] => {
    if (o.tipo === 'cota' || o.tipo === 'etiqueta') return []
    if (o.tipo === 'elemento') return [{ ...o, cotas: false }]
    return [o.tipo === 'texto' ? { ...o, pos: { x: o.pos.x + (larguraHelvetica(o.conteudo, o.altura) * (doc.escala - escala)) / 2, y: o.pos.y } } : o]
  }) }
}

export function comporComparacao(lados: [Lado, Lado], t: Textos, data: Date): { formas: Forma[]; cabe: boolean; escala: Escala; semLetra: string[] } {
  const x = t.ponte, desenhar = (escala: Escala) => {
    const f = lados.map(({ doc, ponte }) => [...formasDesenho(semNotas(doc, escala), TINTA), ...formasPonte(ponte, escala)]), cs = f.map(caixaFormas).filter((c) => c !== null)
    // A mesma janela para os dois: ficam alinhados e à mesma escala
    const c = { x1: Math.min(...cs.map((q) => q.x1)), x2: Math.max(...cs.map((q) => q.x2)), y1: Math.min(...cs.map((q) => q.y1)), y2: Math.max(...cs.map((q) => q.y2)) }
    return { f, c, escala, cabe: (c.x2 - c.x1) / escala <= CAIXA.largura && (c.y2 - c.y1) / escala <= CAIXA.altura }
  }
  const tentativas = ESCALAS.map(desenhar), { f, c, escala, cabe } = tentativas.find((q) => q.cabe) ?? tentativas[tentativas.length - 1], k = 1 / escala
  const textos = lados.flatMap((lado, i): Forma[] => {
    const X = COLUNAS[i], L = CAIXA.largura, corpo = lado.texto
    return [escrever(X, 192, i ? x.com : x.sem, 4, L, { negrito: true }), escrever(X, 89, dizerLado(lado, t), 3, L, { negrito: true }), ...partir(corpo, 3, L).map((l, n) => escrever(X, 83 - n * 4.4, l, 3, L))]
  })
  // A legenda junta os materiais dos dois desenhos
  const legenda = formasLegenda({ ...lados[1].doc, objetos: lados.flatMap((l) => l.doc.objetos) }, LEGENDA.largura, LEGENDA.topo - LEGENDA.base, t.legenda.porAtribuir, false)
  const corrente = lados[0].ponte.corrente.U
  const formas: Forma[] = [
    ...f.flatMap((g, i) => transformar(g, k, COLUNAS[i] + (CAIXA.largura - (c.x2 - c.x1) * k) / 2 - c.x1 * k, CAIXA.base + (CAIXA.altura - (c.y2 - c.y1) * k) / 2 - c.y1 * k)),
    ...textos, ...(corrente === null ? [] : [escrever(COLUNAS[0], 62, `${x.corrente}: ${dizerU(corrente)}`, 3)]),
    ...transformar(legenda.formas, 1, LEGENDA.x, LEGENDA.topo), ...escalaGrafica(escala),
    ...formasMoldura(lados[0].doc, t, data, `${nomeCompleto(lados[0].doc)}, ${x.comESem}`, escala, 1, 1),
  ]
  return { formas, cabe: cabe && legenda.cabe, escala, semLetra: semLetraEm(formas) }
}
