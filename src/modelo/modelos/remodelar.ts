// Muda as medidas ou os materiais de um detalhe que veio de um modelo, sem perder o que foi editado à mão.
import type { Textos } from '../../textos/pt'
import type { Documento, Objeto } from '../tipos'
import { modelos, type Medidas, type NomeParametro, type NomeParte, type Trocas } from './index'

/** Números que definem a geometria. `eixo` diz quais andam com o desenho: 0 em x, 1 em y, null nas dimensões. */
export function numeros(o: Objeto): { v: number[]; eixo: (0 | 1 | null)[] } {
  const pontos = (l: { x: number; y: number }[]) => ({ v: l.flatMap((p) => [p.x, p.y]), eixo: l.flatMap((): (0 | 1)[] => [0, 1]) })
  switch (o.tipo) {
    case 'retangulo': return { v: [o.x, o.y, o.largura, o.altura], eixo: [0, 1, null, null] }
    case 'elemento': return { v: [o.x, o.y, o.comprimento, ...o.camadas.map((c) => c.espessura)], eixo: [0, 1, null, ...o.camadas.map(() => null)] }
    case 'polilinha': return pontos(o.pontos)
    case 'circulo': return { v: [o.centro.x, o.centro.y, o.raio], eixo: [0, 1, null] }
    case 'texto': return pontos([o.pos])
    case 'cota': return pontos([o.a, o.b, o.pos])
    default: return pontos([o.a, o.b])
  }
}
function comNumeros(o: Objeto, v: number[]): Objeto {
  const p = (i: number) => ({ x: v[i], y: v[i + 1] })
  switch (o.tipo) {
    case 'retangulo': return { ...o, x: v[0], y: v[1], largura: v[2], altura: v[3] }
    case 'elemento': return { ...o, x: v[0], y: v[1], comprimento: v[2], camadas: o.camadas.map((c, i) => ({ ...c, espessura: v[3 + i] })) }
    case 'polilinha': return { ...o, pontos: o.pontos.map((_, i) => p(2 * i)) }
    case 'circulo': return { ...o, centro: p(0), raio: v[2] }
    case 'texto': return { ...o, pos: p(0) }
    case 'cota': return { ...o, a: p(0), b: p(2), pos: p(4) }
    default: return { ...o, a: p(0), b: p(2) }
  }
}
/** As peças do modelo pela ordem dele, com null no lugar das que as medidas não pedem. */
export const porLugar = (d: Documento): (Objeto | null)[] => { const m = new Map(d.objetos.map((o) => [o.id, o])); return d.modelo!.pecas.map((id) => m.get(id) ?? null) }
const ePeca = (o: Objeto) => o.tipo === 'elemento' || 'materialId' in o
export const materiaisDe = (o: Objeto): (string | undefined)[] => (o.tipo === 'elemento' ? o.camadas.map((c) => c.materialId) : 'materialId' in o ? [o.materialId] : [])
const comMateriais = (o: Objeto, m: (string | undefined)[]): Objeto => (o.tipo === 'elemento' ? { ...o, camadas: o.camadas.map((c, i) => ({ ...c, materialId: m[i] ?? c.materialId })) } : { ...o, materialId: m[0] } as Objeto)
const igual = (a: number, b: number) => Math.abs(a - b) < 0.01
const comparavel = (a: Objeto, b: Objeto) => a.tipo === b.tipo && numeros(a).v.length === numeros(b).v.length

export interface Atual { id: (typeof modelos)[number]['id']; medidas: Medidas; materiais: Trocas; /** Todos os materiais desenhados. */ tem: string[] }
/** Medidas e materiais que o desenho tem agora. É null se não veio de um modelo. */
export function lerAtual(doc: Documento, t: Textos): Atual | null {
  const p = doc.modelo, m = p && modelos.find((x) => x.id === p.id)
  if (!p || !m) return null
  const semTrocas = porLugar(m.criar(p.medidas, t))
  if (semTrocas.length !== p.pecas.length) return null
  const porId = new Map(doc.objetos.map((o) => [o.id, o])), materiais: Trocas = { ...p.materiais }
  if (!p.pecas.some((id) => porId.has(id))) return null
  // O material pode ter sido trocado à mão: vale o que está na maior parte das peças
  for (const parte of m.partes) {
    const votos = new Map<string, number>()
    semTrocas.forEach((b, i) => {
      const o = porId.get(p.pecas[i])
      if (!o || !b || !comparavel(o, b)) return
      const agora = materiaisDe(o)
      materiaisDe(b).forEach((x, k) => { const a = agora[k]; if (x === parte.inicial && a) votos.set(a, (votos.get(a) ?? 0) + 1) })
    })
    const [maior] = [...votos].sort((a, b) => b[1] - a[1])
    if (maior) materiais[parte.id as NomeParte] = maior[0]
  }
  return { id: m.id, medidas: { ...p.medidas }, materiais, tem: [...new Set(doc.objetos.flatMap(materiaisDe).filter((x): x is string => !!x))] }
}

/** Quanto se arrastou o desenho inteiro: conta a deslocação mais comum das peças do modelo. */
export function deslocacao(doc: Documento, antes: (Objeto | null)[], pecas = doc.modelo?.pecas ?? []): [number, number] {
  const indice = new Map(pecas.map((id, i) => [id, i])), votos = new Map<string, { n: number; d: [number, number] }>()
  for (const o of doc.objetos) {
    const i = indice.get(o.id), base = i === undefined ? null : antes[i]
    if (!base || !ePeca(o) || !comparavel(o, base)) continue
    const a = numeros(o).v, b = numeros(base).v, d: [number, number] = [a[0] - b[0], a[1] - b[1]], k = d.map((x) => x.toFixed(2)).join('|')
    votos.set(k, { n: (votos.get(k)?.n ?? 0) + 1, d })
  }
  return [...votos.values()].sort((a, b) => b.n - a.n)[0]?.d ?? [0, 0]
}

export interface Remodelado {
  doc: Documento
  /** Peças que deviam mudar, mas foram mexidas à mão: ficam como estavam. */
  mexidas: number
  /** Objetos acrescentados à mão: não acompanham as medidas novas. */
  acrescentados: number
  /** Algum dos objetos a mudar está num layer bloqueado. */
  bloqueado: boolean
}
export function remodelar(doc: Documento, medidas: Medidas, materiais: Trocas, t: Textos): Remodelado | null {
  const atual = lerAtual(doc, t), p = doc.modelo
  if (!atual || !p) return null
  const m = modelos.find((x) => x.id === atual.id)!, novas = { ...atual.medidas, ...medidas }, novos = { ...atual.materiais, ...materiais }
  const antes = porLugar(m.criar(atual.medidas, t, atual.materiais)), novo = m.criar(novas, t, novos), depois = porLugar(novo)
  const indice = new Map(p.pecas.map((id, i) => [id, i]))
  const d = deslocacao(doc, antes)
  const presos = new Set(doc.layers.filter((l) => l.bloqueado).map((l) => l.id))
  let mexidas = 0, bloqueado = false, moveu = false
  const objetos = doc.objetos.flatMap((o): Objeto[] => {
    const i = indice.get(o.id), b = i === undefined ? null : antes[i], f = i === undefined ? null : depois[i]
    if (!b) return [o]
    if (!f) {
      // Deixou de ser precisa: sai, a não ser que a tenham mexido
      moveu = true
      const { v, eixo } = numeros(o), nb = numeros(b).v
      if (ePeca(o) && !(comparavel(o, b) && v.every((x, k) => igual(x, nb[k] + (eixo[k] === null ? 0 : d[eixo[k]!]))))) { mexidas++; return [o] }
      if (presos.has(o.layerId)) bloqueado = true
      return []
    }
    const nb = numeros(b).v, nf = numeros(f).v, muda = nb.some((x, k) => !igual(x, nf[k])), mb = materiaisDe(b), mf = materiaisDe(f), trocaMat = mb.some((x, k) => x !== mf[k])
    if (!muda && !trocaMat && !(b.tipo === 'texto' && f.tipo === 'texto' && b.conteudo !== f.conteudo)) return [o]
    if (!comparavel(o, b)) { mexidas++; return [o] }
    const { v, eixo } = numeros(o), mo = materiaisDe(o)
    let r = o
    if (muda) {
      moveu = true
      if (ePeca(o) && !v.every((x, k) => igual(x, nb[k] + (eixo[k] === null ? 0 : d[eixo[k]!])))) mexidas++
      else r = comNumeros(r, v.map((x, k) => Math.round((x + nf[k] - nb[k]) * 1e4) / 1e4))
    }
    if (trocaMat) r = comMateriais(r, mo.map((x, k) => (x === mb[k] ? mf[k] : x)))
    // Um texto que diz uma medida acompanha-a, se não o tiverem reescrito
    if (r.tipo === 'texto' && b.tipo === 'texto' && f.tipo === 'texto' && r.conteudo === b.conteudo) r = { ...r, conteudo: f.conteudo }
    if (r !== o && presos.has(o.layerId)) bloqueado = true
    return [r]
  })
  // Peças que só existem com as medidas novas: entram a seguir à que vem antes delas no modelo
  const lugarNovo = new Map(novo.modelo!.pecas.map((id, i) => [id, i]))
  depois.forEach((f, i) => {
    if (!f || antes[i]) return
    moveu = true
    const { v, eixo } = numeros(f), layerId = doc.layers.some((l) => l.id === f.layerId) ? f.layerId : doc.layers[0].id
    let r: Objeto = { ...comNumeros(f, v.map((x, k) => Math.round((x + (eixo[k] === null ? 0 : d[eixo[k]!])) * 1e4) / 1e4)), id: p.pecas[i], layerId }
    if (r.tipo === 'etiqueta') r = { ...r, objetoId: p.pecas[lugarNovo.get(r.objetoId) ?? -1] ?? '' }
    if (presos.has(layerId)) bloqueado = true
    let k = -1
    for (let j = i - 1; j >= 0 && k < 0; j--) k = objetos.findIndex((o) => o.id === p.pecas[j])
    objetos.splice(k + 1, 0, r)
  })
  return { doc: { ...doc, objetos, modelo: { ...p, medidas: novas, materiais: novos } }, mexidas, bloqueado, acrescentados: moveu ? doc.objetos.filter((o) => !indice.has(o.id)).length : 0 }
}

export type MudancaEspessura = { tipo: 'modelo'; parametro: NomeParametro; feito: Remodelado } | { tipo: 'limites'; parametro: NomeParametro; min: number; max: number } | { tipo: 'peca' }
/** Mudar a espessura de uma camada: se ela segue uma medida do modelo, refaz o detalhe todo. É null se o elemento não veio de um modelo. */
export function mudarEspessura(doc: Documento, elemento: string, camada: number, espessura: number, t: Textos): MudancaEspessura | null {
  const p = doc.modelo, m = p && modelos.find((x) => x.id === p.id), i = p?.pecas.indexOf(elemento) ?? -1
  const o = doc.objetos.find((x) => x.id === elemento), atual = lerAtual(doc, t)
  if (!m || !atual || i < 0 || o?.tipo !== 'elemento') return null
  const peca = (medidas: Medidas) => { const b = porLugar(m.criar(medidas, t))[i]; return b?.tipo === 'elemento' ? b.camadas : [] }
  const base = peca(atual.medidas)
  // Se a camada já foi mexida à mão, deixou de seguir o modelo
  if (base.length !== o.camadas.length || !igual(base[camada].espessura, o.camadas[camada].espessura)) return { tipo: 'peca' }
  const segue = m.parametros.find(({ id }) => igual(peca({ ...atual.medidas, [id]: atual.medidas[id]! + 10 })[camada]?.espessura ?? NaN, base[camada].espessura + 10))
  if (!segue) return { tipo: 'peca' }
  const nova = Math.round((atual.medidas[segue.id]! + espessura - base[camada].espessura) * 1e4) / 1e4, dif = base[camada].espessura - atual.medidas[segue.id]!
  const min = segue.opcoes[0], max = segue.opcoes[segue.opcoes.length - 1]
  if (nova < min || nova > max) return { tipo: 'limites', parametro: segue.id, min: min + dif, max: max + dif }
  return { tipo: 'modelo', parametro: segue.id, feito: remodelar(doc, { [segue.id]: nova }, {}, t)! }
}
