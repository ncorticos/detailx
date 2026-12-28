// Pontes térmicas dos modelos: onde ficam no desenho, por onde sai o calor e quanto se perde. As posições são as de `modelos/pontesTermicas.ts`.
import type { Textos } from '../textos/pt'
import { criarSituacao, enderecoFicha, ligacaoDe, type Escolha, type NomeLigacao } from './catalogo'
import type { Forma } from './desenho'
import { modelos, type NomeModelo, type NomeParametro } from './modelos'
import { mover } from './geometria'
import { deslocacao, lerAtual, materiaisDe, numeros, porLugar } from './modelos/remodelar'
import { calcularTermica } from './termica'
import type { Documento, Objeto, Ponto } from './tipos'
import type { Segmento } from './tramas'

type P = [x: number, y: number]
interface Marca {
  zona: P[]; setas: [de: P, ate: P][]
  /** Altura da parede corrente e, onde a conta camada a camada serve, a linha que atravessa a zona. */
  corrente: number; linha?: { nome: 'betao' | 'tampa'; de: P; ate: P }
}
export const CATALOGO_PTL = 'https://www.itecons.uc.pt/catalogoptl/index.php?module=catlg'
const PONTES: Partial<Record<NomeModelo, { catalogo: number; marca(g: number): Marca }>> = {
  pilar: { catalogo: 5, marca: () => ({
    zona: [[-102, -102], [158, -102], [158, 146], [179, 146], [179, 458], [-102, 458]], setas: [[[330, 345], [-160, 345]]], corrente: 700, linha: { nome: 'betao', de: [10, 345], ate: [100, 345] } }) },
  viga: { catalogo: 9, marca: () => ({
    zona: [[-102, -508], [179, -508], [179, 8], [-102, 8]], setas: [[[350, -360], [-160, -360]], [[420, -150], [-160, -150]]], corrente: 210, linha: { nome: 'betao', de: [10, -360], ate: [100, -360] } }) },
  varanda: { catalogo: 12, marca: () => ({ zona: [[-104, -222], [170, -222], [170, 14], [-104, 14]], setas: [[[440, -100], [-280, -100]]], corrente: 210 }) },
  pavimento: { catalogo: 10, marca: () => ({
    zona: [[-14, -590], [254, -590], [254, -190], [164, -190], [164, 8], [-14, 8]], setas: [[[330, 190], [75, -340]], [[75, -440], [400, -440]]], corrente: 210 }) },
  platibanda: { catalogo: 254, marca: (g) => ({
    zona: [[-10, -12], [160, -12], [160, 230], [214 + g, 230], [214 + g, 510 + g], [-10, 510 + g]], setas: [[[330, -330], [75, 300]], [[75, 400], [380, 400]]], corrente: -600 }) },
  estore: { catalogo: 17, marca: (g) => ({
    zona: [[106, -290], [179, -290], [179, 10], [106, 10]], setas: [[[380, -140], [110, -140]]], corrente: 400, linha: { nome: 'tampa', de: [149 - g / 2, -200], ate: [164, -200] } }) },
}

export interface Conta { U: number | null; /** Isolamento atravessado, em mm. */ isolamento: number; /** Materiais sem valor térmico. */ faltam: string[]; /** Atravessa uma caixa de ar. */ vazio: boolean }
/** O que se desenha e se diz de qualquer ponte térmica. */
export interface PonteDesenhada {
  corrigida: boolean; zona: Ponto[]; setas: [de: Ponto, ate: Ponto][]
  corrente: Conta; local?: Conta & { nome: 'betao' | 'tampa' }; catalogo: string
  /** Porque acontece e como se corrige. */
  porque: string; corrige: string
}
/** Ponte de um modelo com medidas. */
export interface Ponte extends PonteDesenhada {
  id: keyof Textos['ponte']['lista']; parametro: NomeParametro
  /** Isolamento que está no desenho e os que se podem escolher, em mm. O último é a correção completa. */
  valor: number; opcoes: number[]
}
/** Ponte de uma situação do catálogo. */
export interface PonteSituacao extends PonteDesenhada { ligacao: NomeLigacao; escolha: Escolha; /** O catálogo tem esta situação. */ temFicha: boolean }
type Origem = Pick<Documento, 'modelo' | 'ligacao'>
/** Página do catálogo do Itecons com a situação ou o tipo de ligação, ou a do catálogo inteiro. */
export function catalogoDe({ modelo, ligacao }: Origem): string {
  const l = ligacaoDe(ligacao?.id), n = l ? l.ficha(ligacao!.escolha) ?? l.pagina : modelo && PONTES[modelo.id]?.catalogo
  return n ? enderecoFicha(n) : CATALOGO_PTL
}
export const temPonte = (d: Origem) => !!d.ligacao || ePonte(d.modelo?.id)
export const ePonte = (id?: NomeModelo): id is Ponte['id'] => !!id && !!PONTES[id]

function contaEm(doc: Documento, a: Ponto, b: Ponto): Conta {
  const r = calcularTermica(doc, { id: '', a, b })
  const isolamento = r?.camadas.reduce((s, c) => s + (c.material?.arte === 'isolamentos' ? c.espessura : 0), 0) ?? 0
  return { isolamento, U: r && !r.faltam.length ? r.U : null, faltam: [...new Set(r?.faltam.flatMap((c) => (c.material ? [c.material.nome] : [])))], vazio: !!r?.camadas.some((c) => !c.material) }
}

/** É null se o detalhe não veio do catálogo. Segue o desenho, se tiver sido arrastado. */
export function lerSituacao(doc: Documento, t: Textos): PonteSituacao | null {
  const d = doc.ligacao, l = ligacaoDe(d?.id)
  if (!d || !l) return null
  const [dx, dy] = deslocacaoSituacao(doc, t), em = ([x, y]: P): Ponto => ({ x: x + dx, y: y + dy }), { marca } = l.desenhar(d.escolha, t), { chave, bom } = l.explicar(d.escolha)
  return {
    ligacao: l.id, escolha: d.escolha, temFicha: l.ficha(d.escolha) !== null, corrigida: bom, zona: marca.zona.map(em), setas: marca.setas.map(([a, b]) => [em(a), em(b)]),
    corrente: contaEm(doc, em([20, marca.corrente]), em([marca.largura - 5, marca.corrente])), catalogo: catalogoDe(doc), ...t.catalogo.explicacoes[chave],
  }
}
export const lerMarca = (doc: Documento, t: Textos): Ponte | PonteSituacao | null => lerPonte(doc, t) ?? lerSituacao(doc, t)

const lugares = (d: Documento) => { const m = new Map(d.objetos.map((o) => [o.id, o])); return d.ligacao!.pecas.map((id) => m.get(id) ?? null) }
const deSituacao = (doc: Documento, t: Textos) => lugares(criarSituacao(ligacaoDe(doc.ligacao!.id)!, doc.ligacao!.escolha, t))
const deslocacaoSituacao = (doc: Documento, t: Textos) => deslocacao(doc, deSituacao(doc, t), doc.ligacao!.pecas)
/** Troca a situação: o desenho é refeito no mesmo sítio. `mexido` diz se se perde o que foi mudado à mão. */
export function trocarSituacao(doc: Documento, escolha: Escolha, t: Textos): { doc: Documento; mexido: boolean; bloqueado: boolean } | null {
  const l = ligacaoDe(doc.ligacao?.id)
  if (!l) return null
  const [dx, dy] = deslocacaoSituacao(doc, t), base = deSituacao(doc, t), agora = lugares(doc), novo = criarSituacao(l, escolha, t)
  const igual = (o: Objeto | null, b: Objeto | null) => {
    if (!o || !b) return o === b
    const p = numeros(o).v, q = numeros(mover(b, dx, dy)).v
    return o.tipo === b.tipo && p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 0.01) && String(materiaisDe(o)) === String(materiaisDe(b))
  }
  const layer = (id: string) => (doc.layers.some((x) => x.id === id) ? id : doc.layers[0].id), objetos = novo.objetos.map((o) => ({ ...mover(o, dx, dy), layerId: layer(o.layerId) })), anda = (p: Ponto): Ponto => ({ x: p.x + dx, y: p.y + dy })
  const presos = new Set(doc.layers.filter((x) => x.bloqueado).map((x) => x.id))
  return {
    doc: { ...doc, objetos, ligacao: novo.ligacao, linhas: novo.linhas!.map((x) => ({ ...x, a: anda(x.a), b: anda(x.b) })) },
    mexido: doc.objetos.length !== base.filter(Boolean).length || !base.every((b, i) => igual(agora[i], b)), bloqueado: [...doc.objetos, ...objetos].some((o) => presos.has(o.layerId)),
  }
}

/** É null se o detalhe não veio de um modelo de ponte térmica. Segue o desenho, se tiver sido arrastado. */
export function lerPonte(doc: Documento, t: Textos): Ponte | null {
  const id = doc.modelo?.id
  if (!ePonte(id)) return null
  const atual = lerAtual(doc, t), m = modelos.find((x) => x.id === id)!, { id: parametro, opcoes } = m.parametros[0]
  if (!atual) return null
  const [dx, dy] = deslocacao(doc, porLugar(m.criar(atual.medidas, t, atual.materiais))), em = ([x, y]: P): Ponto => ({ x: x + dx, y: y + dy })
  const valor = atual.medidas[parametro]!, { marca } = PONTES[id]!, q = marca(valor)
  const contar = (de: P, ate: P) => contaEm(doc, em(de), em(ate))
  return {
    id, parametro, valor, opcoes: [...new Set([...opcoes, valor])].sort((a, b) => a - b), corrigida: valor === opcoes[opcoes.length - 1],
    zona: q.zona.map(em), setas: q.setas.map(([a, b]) => [em(a), em(b)]), catalogo: catalogoDe(doc), ...t.ponte.lista[id],
    corrente: contar([10, q.corrente], [100, q.corrente]), ...(q.linha ? { local: { nome: q.linha.nome, ...contar(q.linha.de, q.linha.ate) } } : {}),
  }
}

/** Contorno a tracejado, com cada traço de `traco` e intervalos de `falha`. */
function tracejar(pontos: Ponto[], traco: number, falha: number): Segmento[] {
  return pontos.flatMap((a, i) => {
    const b = pontos[(i + 1) % pontos.length], c = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round((c - traco) / (traco + falha))), passo = (c - traco) / n
    const em = (d: number): [number, number] => [a.x + ((b.x - a.x) * d) / c, a.y + ((b.y - a.y) * d) / c]
    // Cada lado começa e acaba com um traço, para os cantos fecharem
    return Array.from({ length: n + 1 }, (_, k): Segmento => [...em(k * passo), ...em(Math.min(c, k * passo + traco))])
  })
}
/** Zona e setas em mm do modelo. A correção completa é mais fina, para se distinguir também sem cor. */
export function formasPonte(p: PonteDesenhada, escala: number): Forma[] {
  const base = { layer: null, cor: p.corrigida ? '#1f6e4a' : '#b5371f' }, k = escala, fino = p.corrigida, ponta = (fino ? 2.4 : 3.6) * k, meia = ponta * 0.36
  return [
    { ...base, t: 'tracos', segmentos: tracejar(p.zona, 2 * k, 1.2 * k), espessura: (fino ? 0.3 : 0.5) * k },
    ...p.setas.flatMap(([a, b]): Forma[] => {
      const c = Math.hypot(b.x - a.x, b.y - a.y), [ux, uy] = [(b.x - a.x) / c, (b.y - a.y) / c], f = { x: b.x - ux * ponta, y: b.y - uy * ponta }
      return [{ ...base, t: 'tracos', segmentos: [[a.x, a.y, f.x, f.y]], espessura: (fino ? 0.35 : 0.7) * k }, { ...base, t: 'area', poligono: [b, { x: f.x - uy * meia, y: f.y + ux * meia }, { x: f.x + uy * meia, y: f.y - ux * meia }] }]
    }),
  ]
}
