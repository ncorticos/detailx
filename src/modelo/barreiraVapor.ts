// Põe e tira do desenho a barreira de vapor: uma folha fina do lado de dentro do isolamento que a linha de cálculo atravessa.
import { BARREIRA, ESPESSURA_BARREIRA, ultimoIsolamento } from './condensacao'
import { objetosVisiveis } from './legenda'
import { material, type Material } from './materiais'
import { pecaEm, pecasDe, temArea } from './pecas'
import { partesDe } from './termica'
import { novoId, type Documento, type LinhaCalculo, type Objeto, type Ponto } from './tipos'

export type Mudanca = { doc: Documento } | { erro: 'bloqueado' }
const PERTO = 0.02, MAXIMA = 0.5
/** Espessura da folha que dá o Sd pedido, em décimas de mm. Null se for precisa mais do que uma folha. */
export function espessuraBarreira(sd: number, proprios: Material[]): number | null {
  const mu = material(BARREIRA, proprios).propriedades.difusao!.valor, e = Math.max(ESPESSURA_BARREIRA, Math.ceil((sd * 1e4) / mu - 1e-6) / 10)
  return e > MAXIMA ? null : e
}
const comArea = (o: Objeto) => o.tipo === 'elemento' || temArea(o)

/** Segue a face do isolamento em toda a altura à vista, com interrupções onde outra peça a corta. Null se não houver isolamento de face direita. */
export function porBarreira(doc: Documento, linha: Pick<LinhaCalculo, 'a' | 'b'>, espessura = ESPESSURA_BARREIRA): Mudanca | null {
  const r = partesDe(doc, linha)
  if (!r) return null
  const { partes, deitada, sentido } = r, i = ultimoIsolamento(partes.map((p) => (p.materialId ? material(p.materialId, doc.materiais) : null)))
  if (i === null) return null
  const face = partes[i].ate, id = partes[i].materialId, objetos = objetosVisiveis(doc), pecas = objetos.flatMap(pecasDe)
  const em = (v: number, w: number): Ponto => (deitada ? { x: v, y: w } : { x: w, y: v })
  const isolamento = (w: number) => pecaEm(objetos, em(face - sentido * 0.1, w))?.materialId === id
  // A face tem de ser direita no sítio da linha
  const w0 = (deitada ? linha.a.y : linha.a.x) + 0.001
  const daFace = pecas.filter((p) => p.ret && p.materialId === id && Math.abs((deitada ? (sentido > 0 ? p.ret.x + p.ret.l : p.ret.x) : sentido > 0 ? p.ret.y + p.ret.a : p.ret.y) - face) < PERTO)
  const lados = daFace.map(({ ret }) => (deitada ? [ret!.y, ret!.y + ret!.a] : [ret!.x, ret!.x + ret!.l]) as [number, number])
  if (!lados.some(([a, b]) => a <= w0 && b >= w0)) return null
  const cortes = [...new Set(pecas.flatMap((p) => p.poligono.map((q) => Math.round((deitada ? q.y : q.x) * 1e3) / 1e3)))].sort((a, b) => a - b), trocos: [number, number][] = []
  for (let k = 1; k < cortes.length; k++) {
    const [a, b] = [cortes[k - 1], cortes[k]], meio = (a + b) / 2
    if (!lados.some(([m, n]) => m < meio && n > meio) || !isolamento(meio)) continue
    const u = trocos[trocos.length - 1]
    if (u && u[1] === a) u[1] = b
    else trocos.push([a, b])
  }
  const layerId = objetos.find((o) => pecasDe(o).some((p) => p.chave === partes[i].chave))!.layerId
  if (doc.layers.find((l) => l.id === layerId)?.bloqueado) return { erro: 'bloqueado' }
  const inicio = sentido > 0 ? face : face - espessura
  const folhas = trocos.map(([a, b]): Objeto => ({ id: novoId(), layerId, tipo: 'retangulo', materialId: BARREIRA, ...(deitada ? { x: inicio, y: a, largura: espessura, altura: b - a } : { x: a, y: inicio, largura: b - a, altura: espessura }) }))
  // Por cima das peças e por baixo de cotas e textos
  const onde = doc.objetos.map(comArea).lastIndexOf(true) + 1
  return { doc: { ...doc, objetos: [...doc.objetos.slice(0, onde), ...folhas, ...doc.objetos.slice(onde)] } }
}

/** Tira a folha que `porBarreira` pôs. Null se a barreira da linha for outra, por exemplo a camada de um elemento. */
export function tirarBarreira(doc: Documento, linha: Pick<LinhaCalculo, 'a' | 'b'>): Mudanca | null {
  const r = partesDe(doc, linha), p = r?.partes.find((x) => x.materialId === BARREIRA), o = p && doc.objetos.find((x) => x.id === p.chave)
  if (!r || o?.tipo !== 'retangulo') return null
  const igual = (x: Objeto) => x.tipo === 'retangulo' && x.materialId === BARREIRA && (r.deitada ? Math.abs(x.x - o.x) < PERTO && Math.abs(x.largura - o.largura) < PERTO : Math.abs(x.y - o.y) < PERTO && Math.abs(x.altura - o.altura) < PERTO)
  if (doc.objetos.some((x) => igual(x) && doc.layers.find((l) => l.id === x.layerId)?.bloqueado)) return { erro: 'bloqueado' }
  return { doc: { ...doc, objetos: doc.objetos.filter((x) => !igual(x)) } }
}
