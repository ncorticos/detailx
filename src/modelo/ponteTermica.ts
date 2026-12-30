// Pontes térmicas dos modelos: onde ficam no desenho, por onde sai o calor e quanto se perde. As posições são as de `modelos/pontesTermicas.ts`.
import type { Textos } from '../textos/pt'
import { criarSituacao, enderecoFicha, ligacaoDe, type Escolha, type NomeLigacao, type Retangulo } from './catalogo'
import type { Forma } from './desenho'
import { modelos, type NomeModelo, type NomeParametro } from './modelos'
import { mover } from './geometria'
import { deslocacao, lerAtual, materiaisDe, numeros, porLugar } from './modelos/remodelar'
import { calcularPsi, type Ambito, type Psi2D, type ResultadoPsi } from './psi'
import { calcularTermica } from './termica'
import type { Documento, Objeto, Ponto } from './tipos'
import { pecasDe } from './pecas'
import type { Segmento } from './tramas'
import { alturaVerga } from './verga'

/** O que se vê por cima do desenho. */
export type VistaPonte = 'desenho' | 'ponte' | 'temperaturas'
type P = [x: number, y: number]
interface Marca {
  zona: P[]; setas: [de: P, ate: P][]
  /** Altura da parede corrente e, onde a conta camada a camada serve, a linha que atravessa a zona. */
  corrente: number; /** A zona corrente é a cobertura: a conta corta-a na vertical, neste x. */ cobertura?: true; linha?: { nome: 'betao' | 'tampa'; de: P; ate: P }
}
/** O que a conta do ψ precisa de saber além do desenho. */
interface Conta2D { aro?: Retangulo; abrigos?: Retangulo[]; retirar?: string[]; planta?: boolean }
const RI = Infinity
/** Peças pontuais ou por onde o calor não passa de dentro para fora: não contam. */
const RETIRAR = ['aluminio', 'aco-inox', 'vidro', 'silicone', 'epdm'], METAL_SOLTO = 'aco'
/** Fachada ventilada: a pedra e o suporte não contam, e a caixa de ar é ar abrigado. */
const VENTILADA: Conta2D = { abrigos: [[-RI, -RI, 0, RI]], retirar: ['pedra-natural', 'poliamida'] }
const DE_MODELO: Partial<Record<NomeModelo, Conta2D>> = {
  pilar: { planta: true }, paredeBloco: { planta: true }, estore: { aro: [82, -RI, 146, -285], abrigos: [[0, -270, 150, 0]] },
  caixilho: { aro: [0, 40, 76, RI] }, claraboia: { aro: [-154, 0, RI, RI] },
  ventilada: VENTILADA, ventiladaArranque: VENTILADA, ventiladaTopo: VENTILADA, ventiladaPeitoril: { ...VENTILADA, aro: [0, 40, 76, RI] }, ventiladaPadieira: { ...VENTILADA, aro: [0, -RI, 76, -40] }, ventiladaOmbreira: { ...VENTILADA, aro: [0, -RI, 76, -40], planta: true },
}
const rect = (x1: number, y1: number, x2: number, y2: number): P[] => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]
/** Os outros modelos com ponte térmica. `boa` diz se o isolamento passa sem interrupção. */
const OUTRAS: Partial<Record<NomeModelo, { boa: boolean; marca(v: Record<NomeParametro, number>): Marca }>> = {
  parede: { boa: true, marca: ({ isolamento: g, alvenaria: a, laje: h }) => ({ zona: rect(-g - 22, -h - 29, a + 29, 14), setas: [[[a + 175, -30], [-g - 68, -30]]], corrente: 250 }) },
  cobertura: { boa: false, marca: ({ isolamento: g, isolamentoCobertura: c, platibanda: p }) => { const H = 117 + c + p; return { zona: rect(-g - 22, -214, 226, H + 14), setas: [[[330, -300], [100, c + 30]], [[75, c + 130], [75, H + 8]]], corrente: -340 } } },
  coberturaAjardinada: { boa: false, marca: ({ isolamento: g }) => ({ zona: rect(-g - 22, -214, 226, 300), setas: [[[330, -300], [100, 130]]], corrente: -340 }) },
  claraboia: { boa: false, marca: ({ isolamentoCobertura: c, isolamentoMurete: g, murete: m }) => ({ zona: rect(-g - 176, -229, 29, 117 + c + m + 14), setas: [[[120, -120], [-100, c + 170]]], corrente: -650, cobertura: true }) },
  caixilho: { boa: true, marca: ({ isolamento: g, alvenaria: a }) => ({ zona: rect(-g - 22, -24, a + 29, 54), setas: [[[a + 100, -20], [-g - 60, 30]]], corrente: -155 }) },
  fundacao: { boa: true, marca: ({ isolamento: g, isolamentoPavimento: p }) => ({ zona: rect(-g - 22, -p - 215, 254, 14), setas: [[[290, 60], [-g - 60, -190]]], corrente: 95 }) },
  ventilada: { boa: true, marca: ({ isolamento: g, alvenaria: a, laje: h }) => ({ zona: rect(-g - 14, -h - 29, a + 29, 14), setas: [[[a + 175, -30], [-g - 30, -30]]], corrente: 250 }) },
  ventiladaArranque: { boa: true, marca: ({ isolamento: g, isolamentoPavimento: p }) => ({ zona: rect(-g - 22, -p - 215, 254, 14), setas: [[[290, 60], [-g - 60, -190]]], corrente: 200 }) },
  ventiladaTopo: { boa: false, marca: ({ isolamento: g, isolamentoCobertura: c, platibanda: p }) => { const H = 117 + c + p; return { zona: rect(-g - 14, -214, 226, H + 14), setas: [[[330, -300], [100, c + 30]], [[75, c + 130], [75, H + 8]]], corrente: -350 } } },
  ventiladaPeitoril: { boa: true, marca: ({ isolamento: g, alvenaria: a }) => ({ zona: rect(-g - 14, -24, a + 29, 54), setas: [[[a + 100, -20], [-g - 10, 20]]], corrente: -155 }) },
  ventiladaPadieira: { boa: true, marca: ({ isolamento: g, alvenaria: a, vao }) => ({ zona: rect(-g - 14, -76, a + 29, alturaVerga(vao) + 14), setas: [[[a + 100, 40], [-g - 25, 40]]], corrente: 315 }) },
  ventiladaOmbreira: { boa: true, marca: ({ isolamento: g, alvenaria: a }) => ({ zona: rect(-g - 14, -76, a + 29, 24), setas: [[[a + 100, 10], [-g - 25, 10]]], corrente: 150 }) },
  paredeBloco: { boa: true, marca: ({ isolamento: g }) => ({ zona: rect(-g - 22, 236, 337, 564), setas: [[[480, 450], [-g - 68, 450]]], corrente: 150 }) },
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
  corrente: Conta; /** A zona corrente é a cobertura, não a parede. */ cobertura?: true; local?: Conta & { nome: 'betao' | 'tampa' }; catalogo: string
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
/** Ponte dos outros modelos, onde o isolamento não se troca aqui. */
export interface PonteModelo extends PonteDesenhada { modelo: keyof Textos['ponte']['modelos'] }
export type QualquerPonte = Ponte | PonteSituacao | PonteModelo
type Origem = Pick<Documento, 'modelo' | 'ligacao'>
/** Página do catálogo do Itecons com a situação ou o tipo de ligação, ou a do catálogo inteiro. */
export function catalogoDe({ modelo, ligacao }: Origem): string {
  const l = ligacaoDe(ligacao?.id), n = l ? l.ficha(ligacao!.escolha) ?? l.pagina : modelo && PONTES[modelo.id]?.catalogo
  return n ? enderecoFicha(n) : CATALOGO_PTL
}
export const temPonte = (d: Origem) => !!d.ligacao || ePonte(d.modelo?.id) || eOutra(d.modelo?.id)
const eOutra = (id?: string): id is PonteModelo['modelo'] => !!id && !!OUTRAS[id as NomeModelo]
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
export const lerMarca = (doc: Documento, t: Textos): QualquerPonte | null => lerPonte(doc, t) ?? lerSituacao(doc, t) ?? lerOutra(doc, t)

/** Desenho de partida, com as medidas de agora, e quanto foi arrastado. */
function deModelo(doc: Documento, t: Textos) {
  const id = doc.modelo?.id, atual = lerAtual(doc, t), m = modelos.find((x) => x.id === id)
  if (!id || !m || !atual) return null
  const base = m.criar(atual.medidas, t, atual.materiais), medidas = { ...Object.fromEntries(m.parametros.map((p) => [p.id, p.inicial])), ...atual.medidas } as Record<NomeParametro, number>
  return { id, base, medidas, desvio: deslocacao(doc, porLugar(base)) }
}
function lerOutra(doc: Documento, t: Textos): PonteModelo | null {
  const id = doc.modelo?.id
  if (!eOutra(id)) return null
  const d = deModelo(doc, t)
  if (!d) return null
  const { boa, marca } = OUTRAS[id]!, q = marca(d.medidas), [dx, dy] = d.desvio, em = ([x, y]: P): Ponto => ({ x: x + dx, y: y + dy })
  return { modelo: id, corrigida: boa, zona: q.zona.map(em), setas: q.setas.map(([a, b]) => [em(a), em(b)]), catalogo: catalogoDe(doc), ...t.ponte.modelos[id],
    ...(q.cobertura ? { cobertura: true, corrente: contaEm(doc, em([q.corrente, -190]), em([q.corrente, 100])) } : { corrente: contaEm(doc, em([10, q.corrente]), em([100, q.corrente])) }) }
}

// ψ calculado: EN ISO 10211

/** Onde o desenho acaba, o que é interior e exterior, e o que não conta. */
export function ambitoDe(doc: Documento, t: Textos): Ambito | null {
  let base: Documento, desvio: [number, number], c: Conta2D
  const l = ligacaoDe(doc.ligacao?.id)
  if (l) {
    const e = doc.ligacao!.escolha, { marca } = l.desenhar(e, t)
    base = criarSituacao(l, e, t); desvio = deslocacaoSituacao(doc, t)
    c = { aro: marca.aro, abrigos: marca.caixa && [marca.caixa], retirar: e.parede === 'aco' ? [] : [METAL_SOLTO], planta: l.grupo === 'paredes' || e.sitio === 'ombreira' }
  } else {
    const d = temPonte(doc) ? deModelo(doc, t) : null
    if (!d) return null
    base = d.base; desvio = d.desvio; c = { ...DE_MODELO[d.id] }
    if (d.id === 'claraboia') { const { isolamentoCobertura: i, murete: m } = d.medidas; c.aro = [-154, 117 + i + m, RI, RI] }
  }
  const [dx, dy] = desvio, mexer = ([x1, y1, x2, y2]: Retangulo): Retangulo => [x1 + dx, y1 + dy, x2 + dx, y2 + dy], cortes: Ambito['cortes'] = {}
  // Os cortes do vidro não são do edifício: só os que ficam na ponta do desenho e fora do caixilho
  const x = base.objetos.filter((o) => o.tipo !== 'circulo').flatMap(pecasDe).flatMap((q) => q.poligono), meio = { x: (Math.min(...x.map((p) => p.x)) + Math.max(...x.map((p) => p.x))) / 2, y: (Math.min(...x.map((p) => p.y)) + Math.max(...x.map((p) => p.y))) / 2 }
  for (const o of base.objetos) {
    if (o.tipo !== 'rotura' || (c.aro && (o.a.x + o.b.x) / 2 >= c.aro[0] && (o.a.x + o.b.x) / 2 <= c.aro[2] && (o.a.y + o.b.y) / 2 >= c.aro[1] && (o.a.y + o.b.y) / 2 <= c.aro[3])) continue
    if (Math.abs(o.a.y - o.b.y) < 0.01) { if (o.a.y > meio.y) cortes.cima = Math.max(cortes.cima ?? -RI, o.a.y + dy); else cortes.baixo = Math.min(cortes.baixo ?? RI, o.a.y + dy) }
    else if (o.a.x > meio.x) cortes.direita = Math.max(cortes.direita ?? -RI, o.a.x + dx); else cortes.esquerda = Math.min(cortes.esquerda ?? RI, o.a.x + dx)
  }
  const nomes = t.modelos.textos, tipos = { [nomes.exterior]: 'exterior', [nomes.interior]: 'interior', [nomes.naoUtil]: 'naoUtil' } as const
  return {
    cortes, aro: c.aro && mexer(c.aro), abrigos: (c.abrigos ?? []).map(mexer), retirar: [...RETIRAR, ...(c.retirar ?? [])], planta: !!c.planta,
    espacos: base.objetos.flatMap((o) => (o.tipo === 'texto' && tipos[o.conteudo] ? [{ onde: { x: o.pos.x + dx, y: o.pos.y + dy }, tipo: tipos[o.conteudo] }] : [])),
  }
}
/** Isotérmicas, do azul ao vermelho, e o ponto mais frio por dentro. */
export function formasTemperaturas({ isotermicas, fria }: Psi2D, escala: number): Forma[] {
  const { x, y } = fria.onde, disco = (r: number, cor: string): Forma => ({ t: 'area', layer: null, cor, poligono: Array.from({ length: 24 }, (_, i) => ({ x: x + r * escala * Math.cos((i * Math.PI) / 12), y: y + r * escala * Math.sin((i * Math.PI) / 12) })) })
  return [...isotermicas.map(({ T, segmentos }): Forma => ({ t: 'tracos', layer: null, cor: corDe(T), segmentos, espessura: 0.3 * escala })), disco(1.5, '#ffffff'), disco(1.1, '#1f5fd0')]
}
/** De 2 °C, azul, a 18 °C, vermelho. */
const CORES = ['#1f5fd0', '#1a86c4', '#0f9e9e', '#2fa35a', '#7fa61f', '#b99a08', '#d57f12', '#d95a1e', '#c8321f']
export const corDe = (T: number) => CORES[Math.min(8, Math.max(0, Math.round(T / 2) - 1))]
const contas = new WeakMap<Objeto[], { chave: string; r: ResultadoPsi | null }>()
const chaveDe = (doc: Documento) => JSON.stringify([doc.materiais, doc.layers, doc.modelo?.id, doc.ligacao?.id, doc.ligacao?.escolha])
/** A conta, se já estiver feita. */
export const psiFeito = (doc: Documento) => { const f = contas.get(doc.objetos); return f?.chave === chaveDe(doc) ? f.r : undefined }
/** ψ do detalhe; null se não tiver ponte térmica. A mesma lista de objetos dá a mesma conta: não se repete. */
export function psiDe(doc: Documento, t: Textos): ResultadoPsi | null {
  const chave = chaveDe(doc), feita = contas.get(doc.objetos)
  if (feita?.chave === chave) return feita.r
  const a = ambitoDe(doc, t), r = a && calcularPsi(doc, a)
  contas.set(doc.objetos, { chave, r })
  return r
}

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
