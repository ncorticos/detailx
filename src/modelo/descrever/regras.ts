// Regras que leem uma descrição em português. O que não entra fica registado, nunca se perde em silêncio.
import { simplificar } from '../materiais'
import type { NomeModelo, NomeParametro, NomeParte } from '../modelos'
import { limitesDe as limitesDoModelo, modeloDe, type Interpretacao, type Origem, type Pergunta } from './interpretacao'
import { AJARDINADA, ALVENARIAS, CLARABOIA, COMUNS, CORRIMAO, CORRIMAOS, DITADO, ESCADA, ESCADA_MADEIRA, ESCADA_METALICA, ESCADAS, EXTENSO, FORA, GUARDA, GUARDA_CORTE, GUARDA_MADEIRA, GUARDA_METALICA, GUARDA_PATAMAR, GUARDAS, ISOLANTES, MATERIAIS, MODELOS, NAO_ESCADA, PALAVRAS, PONTES, REMATES, semErro, VENTILADA, type Palavra } from './palavras'

/** Texto sem acentos, com o mesmo comprimento do original. */
export const simples = (s: string) => s.split('').map((c) => simplificar(c).charAt(0) || ' ').join('')
interface Trecho { de: number; ate: number }
interface Mencao extends Trecho { palavra?: Palavra; material?: string }
export interface Medida extends Trecho { n: number; unidade?: 'mm' | 'cm' | 'm'; /** Por extenso, em mm possíveis. */ mm: number[] }
const inteira = (s: string, de: number, ate: number) => !/[a-z0-9]/.test(s[de - 1] ?? ' ') && !/[a-z0-9]/.test(s[ate] ?? ' ')
const achar = (s: string, re: RegExp): Trecho[] => [...s.matchAll(new RegExp(re.source, 'g'))].map((m) => ({ de: m.index, ate: m.index + m[0].length })).filter((x) => inteira(s, x.de, x.ate))
const semSobrepor = <T extends Trecho>(l: T[]): T[] => l.sort((a, b) => a.de - b.de || b.ate - a.ate).reduce<T[]>((r, x) => (r.length && x.de < r[r.length - 1].ate ? r : [...r, x]), [])

const PAREDE = (m: string) => ISOLANTES.has(m) || ALVENARIAS.has(m) || m === 'betao-armado'
/** Se «palavra de material» é uma coisa só. */
const junta = (p: Palavra, m?: string) => !!m && (p === 'laje' || p === 'sapata' ? m === 'betao-armado' : p === 'parede' ? PAREDE(m) : p.startsWith('isolamento') ? ISOLANTES.has(m) : p === 'pavimento' ? !ISOLANTES.has(m) && (m === 'pedra-natural' || !ALVENARIAS.has(m)) : p !== 'cobertura' && p !== 'platibanda' && p !== 'largura' && p !== 'altura')
const FATOR = { mm: 1, cm: 10, m: 1000 }
const PALAVRA_NUMERO = [...EXTENSO.keys()].sort((a, b) => b.length - a.length).join('|')
/** Medidas escritas na frase. Os números por extenso só contam com unidade. */
export function medidasDe(frase: string): Medida[] {
  const s = simples(frase.normalize('NFC')), un = '(mm|milimetros?|cm|centimetros?|m|metros?)(?![a-z0-9])'
  const re = new RegExp(`(?<![a-wyz0-9.,]|[a-z]x)(?:(\\d+(?:[.,]\\d+)?)(?:\\s*${un})?|(${PALAVRA_NUMERO})\\s+${un})`, 'g')
  const l = [...s.matchAll(re)].map((m): Medida => {
    const u = m[2] ?? m[4], unidade = u ? (/^mm|^mil/.test(u) ? 'mm' : /^c/.test(u) ? 'cm' : 'm') : undefined
    return { de: m.index, ate: m.index + m[0].length, n: m[1] ? Number(m[1].replace(',', '.')) : EXTENSO.get(m[3])!, unidade, mm: [] }
  })
  // «60 x 30 cm»: a unidade do segundo vale para o primeiro
  l.forEach((x, i) => { if (!x.unidade && l[i + 1] && /^\s*(x|por)\s*$/.test(s.slice(x.ate, l[i + 1].de))) x.unidade = l[i + 1].unidade })
  // «vidro 10+10»: as duas folhas e a película de 1,5 mm
  for (let i = 0; i < l.length - 1; i++) if (/^\s*\+\s*$/.test(s.slice(l[i].ate, l[i + 1].de)) && /vidros?( laminad[oa]s?| temperad[oa]s?| de| e)*\s*$/.test(s.slice(0, l[i].de))) l.splice(i, 2, { ...l[i], ate: l[i + 1].ate, n: l[i].n + l[i + 1].n + 1.5, unidade: 'mm' })
  return l.map((x) => ({ ...x, mm: (x.unidade ? [FATOR[x.unidade]] : [10, 1]).map((f) => Math.round(x.n * f * 10) / 10) }))
}

/** Palavras e materiais do vocabulário, pela ordem da frase. As posições são as do texto já corrigido. */
const mencoesEm = (s: string) => semSobrepor<Mencao>([...PALAVRAS.flatMap(([palavra, re]) => achar(s, re).map((x) => ({ ...x, palavra }))), ...MATERIAIS.flatMap(([material, re]) => achar(s, re).map((x) => ({ ...x, material })))])
export const mencoesDe = (frase: string) => mencoesEm(corrigida(frase.normalize('NFC')).s)
/** A guarda, quando a frase é sobre ela: em «varanda com guarda», o desenho é o da varanda. */
const guardaEm = (s: string): Trecho | undefined => { const [g] = achar(s, GUARDA), v = s.search(/varandas?/); return g && !/escadas?|rampas?|patamar/.test(s) && (v < 0 || g.de < v) ? g : undefined }
const escadaEm = (s: string): Trecho | undefined => (NAO_ESCADA.test(s) || !/escadas?/.test(s) ? undefined : achar(s, ESCADA)[0])
/** O corrimão, quando a frase é sobre ele: em «escada com corrimão», o desenho é o da escada. */
const corrimaoEm = (s: string): Trecho | undefined => { const [c] = achar(s, CORRIMAO), e = s.search(/escadas?|paredes?|fachadas?/); return c && !/varandas?|guardas?|rampas?/.test(s) && (e < 0 || c.de < e || /suportes?|fixacao/.test(s.slice(0, c.de))) ? c : undefined }
/** A guarda da escada. «Escada com guarda» continua a ser a escada. */
const guardaEscadaEm = (s: string): Trecho | undefined => { const [g] = achar(s, GUARDA), e = s.search(/escadas?|degraus?|lancos?|patamar/); return g && (e > g.de || (/patamar/.test(s) && !/escadas?/.test(s))) && !/varandas?|rampas?|paredes?|fachadas?/.test(s) ? g : undefined }
const daGuarda = (id?: NomeModelo) => /^escada(Madeira|Metalica)?Guarda/.test(id ?? '')
const temDegraus = (id: NomeModelo) => id.startsWith('escada') || id === 'corrimaoEscada'
/** O que a frase pede e nenhum modelo sabe desenhar. */
const semModelo = (s: string, pontes = PONTES, id?: NomeModelo): Trecho | undefined => { const ventilada = id?.startsWith('ventilada') || achar(s, VENTILADA).length > 0, l = pontes.flatMap(([, re]) => achar(s, re)); return achar(s, FORA).find((x) => !(ventilada && /^caixa/.test(s.slice(x.de, x.ate))) && !l.some((p) => x.de >= p.de && x.ate <= p.ate)) }
/** `id` é o pormenor em que se está: o nome dele não fica de fora. */
export function foraDe(frase: string, id?: NomeModelo): string | null { const o = frase.normalize('NFC'), { s, pos } = corrigida(o), x = (id?.startsWith('guarda') && guardaEm(s)) || (id?.startsWith('escada') && !NAO_ESCADA.test(s)) || (id === 'claraboia' && achar(s, CLARABOIA).length) || (id?.startsWith('corrimao') && corrimaoEm(s)) || (daGuarda(id) && guardaEscadaEm(s)) ? undefined : semModelo(s, PONTES.filter(([p]) => p === id), id); return x ? o.slice(pos[x.de], pos[x.ate]).trim() : null }

export type Leitura = { interpretacao: Interpretacao } | { fora: string } | { qual: NomeModelo[] }

/** Que pormenor é. Com mais do que um candidato, pergunta-se. */
function modeloDa(s: string, trecho: (x: Trecho) => string): { id: NomeModelo; t: Trecho } | Exclude<Leitura, { interpretacao: unknown }> {
  const guarda = guardaEm(s), escada = escadaEm(s), proprio = guarda ?? escada
  if (proprio) {
    // A escada é de betão, salvo se a frase disser outra coisa
    const troca: Partial<Record<NomeModelo, NomeModelo>> = achar(s, ESCADA_METALICA).length ? { escadaArranque: 'escadaMetalicaArranque', escadaChegada: 'escadaMetalicaChegada' } : ESCADA_MADEIRA.test(s) ? { escadaArranque: 'escadaMadeiraArranque', escadaChegada: 'escadaMadeiraChegada' } : {}
    const pontas = guarda ? GUARDAS : ESCADAS.map(([id, re]): [NomeModelo, RegExp] => [troca[id] ?? id, re])
    const l = pontas.flatMap(([id, re]) => achar(s, re).slice(0, 1).map((x) => ({ id, x })))
    return l.length === 1 ? { id: l[0].id, t: { de: Math.min(proprio.de, l[0].x.de), ate: Math.max(proprio.ate, l[0].x.ate) } } : { qual: [...pontas.map(([id]) => id), ...(guarda && !l.length && !/varandas?/.test(s) ? [/vidros?/.test(s) ? 'escadaGuardaVidro' as const : 'escadaGuarda' as const] : [])] }
  }
  const deEscada = guardaEscadaEm(s)
  if (deEscada) { const [e] = achar(s, ESCADA), [c] = achar(s, GUARDA_CORTE), de = achar(s, GUARDA_METALICA).length ? 'escadaMetalica' : achar(s, GUARDA_MADEIRA).length ? 'escadaMadeira' : 'escada'; if (achar(s, GUARDA_PATAMAR).some((x) => s.slice(x.de, x.ate).includes('patamar')) || (/patamar/.test(s) && !/escadas?/.test(s))) { const [p] = achar(s, /patamar(es)?/g); return { id: /vidros?/.test(s) ? 'escadaGuardaPatamarVidro' : 'escadaGuardaPatamar', t: { de: deEscada.de, ate: Math.max(deEscada.ate, p.ate) } } } return { id: `${de}Guarda${/vidros?/.test(s) ? 'Vidro' : ''}${c ? 'Corte' : ''}` as NomeModelo, t: { de: deEscada.de, ate: Math.max(deEscada.ate, e?.ate ?? 0) } } }
  const corrimao = corrimaoEm(s)
  if (corrimao) {
    const l = CORRIMAOS.flatMap(([id, re]) => achar(s, re).slice(0, 1).map((x) => ({ id, x })))
    return l.length ? { id: l[0].id, t: { de: Math.min(corrimao.de, l[0].x.de), ate: Math.max(corrimao.ate, l[0].x.ate) } } : { qual: CORRIMAOS.map(([id]) => id) }
  }
  const [claraboia] = achar(s, CLARABOIA)
  if (claraboia) return { id: 'claraboia', t: claraboia }
  const [ajardinada] = achar(s, AJARDINADA)
  if (ajardinada) return { id: 'coberturaAjardinada', t: ajardinada }
  const fora = semModelo(s)
  if (fora) return { fora: trecho(fora) }
  const [ventilada] = achar(s, VENTILADA)
  if (ventilada) {
    const remates = REMATES.flatMap(([ids, re]) => achar(s, re).slice(0, 1).map((t) => ({ ids, t }))), ids = [...new Set(remates.flatMap((r) => r.ids))]
    // «peitoril da janela»: a janela já está dita
    const certos = remates.filter((r) => r.ids.length === 1).map((r) => r.ids[0]), l = [...new Set(certos.length ? certos : ids)]
    return l.length > 1 ? { qual: l } : l.length ? { id: l[0], t: { de: Math.min(ventilada.de, remates[0].t.de), ate: Math.max(ventilada.ate, remates[0].t.ate) } } : { id: 'ventilada', t: ventilada }
  }
  const l = MODELOS.flatMap(([id, re]) => achar(s, re).slice(0, 1).map((t) => ({ id, t })))
  const especificos = l.filter((x) => x.id !== 'parede'), bons = especificos.length ? especificos : l
  return bons.length === 1 ? bons[0] : { qual: bons.map((x) => x.id) }
}

/** Texto simples com os erros de escrita corrigidos, e a posição de cada letra no original. */
export function corrigida(original: string): { s: string; pos: number[] } {
  let s = ''; const pos: number[] = []
  for (const [p] of simples(original).matchAll(/[a-z]+|[^a-z]+/g)) { const de = pos.length ? pos[pos.length - 1] : 0, c = DITADO[p] ?? semErro(p) ?? p; if (!pos.length) pos.push(0); for (let k = 1; k <= c.length; k++) pos.push(k === c.length ? de + p.length : de + Math.min(k, p.length)); s += c }
  return { s, pos }
}

export function lerDescricao(frase: string, escolhido?: NomeModelo): Leitura {
  const original = frase.normalize('NFC'), { s, pos } = corrigida(original), trecho = (x: Trecho) => original.slice(pos[x.de], pos[x.ate]).trim()
  const qual = escolhido ? { id: escolhido, t: null } : modeloDa(s, trecho)
  if (!('id' in qual)) return qual
  // «tijolo 15 laje 22» ou «15 tijolo 22 laje»: fica a leitura que deixa menos coisas de fora
  const a = interpretar(s, trecho, qual, true), b = interpretar(s, trecho, qual, false), custo = (i: Interpretacao) => i.faltas.length * 2 + i.porVerificar.length - Object.keys(i.medidas).length
  return { interpretacao: custo(b) < custo(a) ? b : a }
}

type Limites = typeof limitesDoModelo
/** Materiais e medidas de uma fachada, com os limites de quem pergunta. Serve às situações do catálogo. */
export function lerFachada(frase: string, limites: Limites): Interpretacao {
  const original = frase.normalize('NFC'), { s, pos } = corrigida(original), trecho = (x: Trecho) => original.slice(pos[x.de], pos[x.ate]).trim(), ler = (p: boolean) => interpretar(s, trecho, { id: 'parede', t: null }, p, limites)
  const a = ler(true), b = ler(false), custo = (i: Interpretacao) => i.faltas.length * 2 + i.porVerificar.length - Object.keys(i.medidas).length
  return custo(b) < custo(a) ? b : a
}

const DA_ESCADA = new Set<Palavra>(['chapa', 'prancha', 'perna', 'espelho', 'cobertor', 'garganta', 'degrau'])
function interpretar(s: string, trecho: (x: Trecho) => string, qual: { id: NomeModelo; t: Trecho | null }, seguintePrimeiro: boolean, limitesDe: Limites = limitesDoModelo): Interpretacao {
  // Os remates da fachada ventilada leem-se como o pormenor corrente a que se parecem
  const { id } = qual, como: NomeModelo = id === 'ventiladaTopo' || id === 'coberturaAjardinada' || id === 'claraboia' ? 'cobertura' : id === 'ventiladaArranque' ? 'fundacao' : id === 'ventiladaPeitoril' || id === 'ventiladaPadieira' || id === 'ventiladaOmbreira' ? 'caixilho' : id
  const i: Interpretacao = { modelo: { valor: id, origem: qual.t ? { tipo: 'frase', trecho: trecho(qual.t) } : { tipo: 'escolha' } }, medidas: {}, materiais: {}, perguntas: [], faltas: [], porVerificar: [], semUso: [] }

  const mencoes = mencoesEm(s).filter((m) => (m.palavra !== 'corteTermico' || id === 'varanda') && (m.palavra !== 'caixaAr' || id.startsWith('ventilada')) && (m.palavra !== 'terra' || id === 'coberturaAjardinada') && (!m.palavra || !DA_ESCADA.has(m.palavra) || temDegraus(id)) && (m.palavra !== 'diametro' && m.palavra !== 'afastamento' || id.startsWith('corrimao') || (m.palavra === 'diametro' && /Guarda(Vidro)?$/.test(id))) && (m.palavra !== 'murete' && m.palavra !== 'isolamentoMurete' || id === 'claraboia'))
  // «laje de betão», «isolamento em lã mineral»: a palavra e o material são uma coisa só
  let grupos: Mencao[] = []
  for (const m of mencoes) {
    const a = grupos[grupos.length - 1]
    if (a?.palavra && junta(a.palavra, m.material) && !a.material && /^\s*(termico|exterior|interior|corrida|simples)?\s*((e )?(feit[oa]|executad[oa]|realizad[oa]|construid[oa]|compost[oa]))?\s*(de|em|a|com|da|do|por)?\s*$/.test(s.slice(a.ate, m.de))) { a.ate = m.ate; a.material = m.material } else grupos.push({ ...m })
  }
  const negados = new Set(grupos.filter((g) => /(^|\s)sem\s+(o\s+|a\s+|qualquer\s+)?$/.test(s.slice(0, g.de))))
  for (const g of negados) if (g.palavra === 'corteTermico') i.medidas.corteTermico = { valor: 0, origem: { tipo: 'frase', trecho: `sem ${trecho(g)}` } }; else i.faltas.push({ trecho: `sem ${trecho(g)}`, motivo: 'sem' })

  const medidas = medidasDe(s).filter((x) => !grupos.some((g) => x.de < g.ate && x.ate > g.de))
  // Onde está o isolamento: «XPS na cobertura», «PIR com 10 cm por fora da parede»
  const eIsolamento = (g: Mencao) => !!g.palavra?.startsWith('isolamento') || (!g.palavra && !!g.material && ISOLANTES.has(g.material))
  const juntos: Trecho[] = []
  const ONDE: Partial<Record<Palavra, Palavra>> = { parede: 'isolamentoParede', platibanda: 'isolamentoParede', cobertura: 'isolamentoCobertura', pavimento: 'isolamentoPavimento' }
  for (let k = 0; k + 1 < grupos.length; k++) {
    const g = grupos[k], l = grupos[k + 1], onde = l.palavra && !l.material && ONDE[l.palavra]
    if (!onde || !eIsolamento(g) || (g.palavra && g.palavra !== 'isolamento')) continue
    const x = medidas.find((m) => m.de >= g.ate && m.ate <= l.de), entre = x ? `${s.slice(g.ate, x.de)}#${s.slice(x.ate, l.de)}` : s.slice(g.ate, l.de)
    if (!/^\s*(\(?\s*(de|com|em|a)?\s*#\s*\)?)?\s*(da|na|do|no|por fora da|para [ao])?\s*$/.test(entre) || (l.palavra === 'platibanda' && !/(da|na)\s*$/.test(entre))) continue
    g.palavra = onde; if (!x) g.ate = l.ate
    grupos.splice(k + 1, 1)
  }
  // «isolamento do pavimento com 10 cm de XPS» é uma coisa só; em «o pavimento com 10 cm de isolamento», o sítio vem antes
  for (let k = 0; k + 1 < grupos.length; k++) {
    const g = grupos[k], l = grupos[k + 1], x = medidas.find((m) => m.de >= g.ate && m.ate <= l.de)
    if (!x || !/^\s*(de|com|em|a|tem|leva)?\s*(uns)?\s*#\s*(de|com|em)?\s*$/.test(`${s.slice(g.ate, x.de)}#${s.slice(x.ate, l.de)}`)) continue
    const onde = g.palavra && !g.material && ONDE[g.palavra]
    if (g.palavra?.startsWith('isolamento') && !g.material && !l.palavra && l.material && ISOLANTES.has(l.material)) { g.material = l.material; juntos.push(l); grupos.splice(k + 1, 1) }
    else if (onde && g.palavra !== 'platibanda' && eIsolamento(l) && !/com\s*$/.test(s.slice(x.ate, l.de)) && (!l.palavra || l.palavra === 'isolamento')) { l.palavra = onde; grupos.splice(k, 1) }
  }
  // «7 cm na parede», «o do chão com 9»: a palavra «isolamento» já ficou para trás
  if (como === 'cobertura' || como === 'fundacao') grupos.forEach((g, k) => {
    const onde = g.palavra !== 'platibanda' && g.palavra && !g.material && ONDE[g.palavra]
    if (onde && grupos.slice(0, k).some(eIsolamento) && (/(^|\s)o d[ao]\s*$/.test(s.slice(0, g.de)) || medidas.some((m) => m.de >= g.ate && /^\s*(com|de|a|tem)?\s*(uns)?\s*$/.test(s.slice(g.ate, m.de))) || medidas.some((m) => m.ate <= g.de && /^\s*(na|no|da|do|para [ao])?\s*$/.test(s.slice(m.ate, g.de))))) g.palavra = onde
  })
  grupos = grupos.filter((g) => g.palavra !== 'cobertura')
  const dito = (p: Palavra) => grupos.some((g) => g.palavra === p)

  const partes = new Map(modeloDe(id).partes.map((p) => [p.id, p]))
  const daParede = (g: Mencao): NomeParametro => (g.palavra === 'isolamentoParede' || g.palavra === 'parede' ? 'isolamento' : g.palavra === 'pavimento' && como === 'fundacao' ? 'isolamentoPavimento' : dito('isolamentoPavimento') || (!g.material && dito('isolamentoCobertura')) ? 'isolamento' : como === 'cobertura' ? (g.material && g.material !== 'xps' ? 'isolamento' : 'isolamentoCobertura') : como === 'fundacao' && g.material === 'xps' ? 'isolamentoPavimento' : 'isolamento')
  /** Medida do modelo a que o grupo se refere. */
  const alvo = (g: Mencao): NomeParametro | null => {
    if (g.palavra === 'corteTermico' || g.palavra === 'caixaAr' || g.palavra === 'terra' || g.palavra === 'espelho' || g.palavra === 'cobertor' || g.palavra === 'garganta' || g.palavra === 'murete' || g.palavra === 'prancha' || g.palavra === 'perna' || g.palavra === 'chapa' || g.palavra === 'diametro' || g.palavra === 'afastamento' || g.palavra === 'isolamentoMurete') return g.palavra
    if (g.palavra === 'degrau') return 'espelho'
    if (g.material === 'vidro' && /Guarda(VidroCorte|PatamarVidro)$/.test(id)) return 'vidro'
    // Nestes, o XPS é a faixa à frente do betão
    if ((id === 'pilar' || id === 'viga') && g.material === 'xps') return 'isolamentoBetao'
    if (g.palavra === 'isolamentoCobertura' || g.palavra === 'isolamentoPavimento') return g.palavra
    if (g.palavra?.startsWith('isolamento') || (g.material && ISOLANTES.has(g.material))) return daParede(g)
    if (g.material === 'betao-armado' && !g.palavra && partes.get('alvenaria')?.opcoes.includes('betao-armado') && (como === 'caixilho' || dito('laje') || /vista/.test(s.slice(g.de, g.ate)))) return 'alvenaria'
    if (g.palavra === 'alvenaria' || (g.material && ALVENARIAS.has(g.material) && g.palavra !== 'pavimento' && !(g.material === 'pedra-natural' && g.palavra !== 'parede')) || (g.palavra === 'parede' && g.material === 'betao-armado')) return 'alvenaria'
    if (g.palavra === 'laje' || g.palavra === 'platibanda' || g.palavra === 'balanco') return g.palavra
    if (g.material === 'betao-armado' && !g.palavra) return 'laje'
    if (g.material === 'betonilha') return 'betonilha'
    if (g.palavra === 'largura' || g.palavra === 'sapata') return 'sapataLargura'
    if (g.palavra === 'altura') return id === 'claraboia' ? 'murete' : id === 'corrimaoEscada' || (daGuarda(id) && /corrimao/.test(s.slice(g.de, g.ate))) ? 'alturaCorrimao' : como === 'fundacao' ? 'sapataAltura' : 'platibanda'
    return null
  }
  const indefinido = (g: Mencao) => como === 'fundacao' && g.palavra === 'isolamento' && !g.material && !dito('isolamentoPavimento')

  // Medidas: «8 cm de cortiça» liga ao que vem a seguir, «tijolo de 22» ao que vem antes
  const usados = new Set<Mencao>()
  const cabe = (p: NomeParametro, x: Medida) => { const l = limitesDe(id, p); return !!l && x.mm.some((v) => v >= l[0] && v <= l[1]) }
  const guardar = (p: NomeParametro, x: Medida, onde: string) => {
    const limites = limitesDe(id, p)!, ok = x.mm.findIndex((v) => v >= limites[0] && v <= limites[1])
    if (i.medidas[p]) i.faltas.push({ trecho: onde, motivo: 'repetido' })
    else if (ok < 0) i.faltas.push({ trecho: onde, motivo: 'limites', min: limites[0], max: limites[1] })
    else i.medidas[p] = { valor: x.mm[ok], origem: { tipo: 'frase', trecho: onde, ...(x.unidade ? {} : { lido: ok ? 'mm' as const : 'cm' as const }) } }
  }
  medidas.forEach((x, k) => {
    const par = medidas[k - 1] && /^\s*(x|por)\s*$/.test(s.slice(medidas[k - 1].ate, x.de))
    if (par && como === 'fundacao' && i.medidas.sapataLargura) { guardar('sapataAltura', x, trecho({ de: medidas[k - 1].de, ate: x.ate })); return }
    // «degraus de 17 por 29»: a medida que não cabe no espelho é a do cobertor
    if (par && temDegraus(id)) { guardar(i.medidas.espelho && !i.medidas.cobertor ? 'cobertor' : 'espelho', x, trecho({ de: medidas[k - 1].de, ate: x.ate })); return }
    const seguinte = grupos.find((g) => g.de >= x.ate), anterior = [...grupos].reverse().find((g) => g.ate <= x.de)
    const ligacao = seguinte && !negados.has(seguinte) ? s.slice(x.ate, seguinte.de) : null
    const colado = !!anterior && !usados.has(anterior) && !(anterior.palavra === 'parede' && !anterior.material) && /^[\s(:]*(de|com|a|em)?\s*$/.test(s.slice(anterior.ate, x.de))
    // «balanço de 4 cm da pedra»: a medida é do que está antes
    const antes = colado && /^\s*([dn][ao]|para a)\s*$/.test(ligacao ?? '') && !seguinte?.palavra?.startsWith('isolamento')
    const direto = ligacao !== null && !antes && (/^\s*((de|do|da|em|no|na|para [ao])( [oa])?)?\s*((camada|placas?|pain(el|eis)|pano|espessura) de)?\s*$/.test(ligacao) && /[a-z]/.test(ligacao) || (/^\s*$/.test(ligacao) && (seguintePrimeiro || !colado))) ? seguinte! : null
    const entre = anterior ? s.slice(anterior.ate, x.de) : ''
    const g = direto ?? (anterior && !negados.has(anterior) && !usados.has(anterior) && !/\d|[.;]/.test(entre) ? anterior : null)
    if (!g || /^\s*(%|graus|pisos?|andar)/.test(s.slice(x.ate))) { i.faltas.push({ trecho: trecho(x), motivo: 'solto' }); return }
    usados.add(g)
    const onde = trecho({ de: Math.min(g.de, x.de), ate: Math.max(g.ate, x.ate) }), p0 = alvo(g), p = p0 === 'sapataLargura' && g.palavra === 'sapata' && !cabe(p0, x) && cabe('sapataAltura', x) ? 'sapataAltura' : g.palavra === 'degrau' && !cabe('espelho', x) && cabe('cobertor', x) ? 'cobertor' : g.palavra === 'altura' && temDegraus(id) && cabe('espelho', x) ? 'espelho' : p0
    // «corrimão a 5 cm da parede»
    if (id === 'corrimaoParede' && g.palavra === 'parede' && !g.material && x.ate <= g.de) guardar('afastamento', x, onde)
    else if (g.palavra === 'parede' && !g.material) i.faltas.push({ trecho: onde, motivo: 'parede' })
    else if (indefinido(g)) {
      const opcoes = (['isolamento', 'isolamentoPavimento'] as const).flatMap((parametro) => { const l = limitesDe(id, parametro)!, valor = x.mm.find((v) => v >= l[0] && v <= l[1]); return valor === undefined ? [] : [{ parametro, valor }] })
      if (opcoes.length) i.perguntas.push({ tipo: 'qualIsolamento', opcoes }); else guardar('isolamento', x, onde)
    } else if (p && limitesDe(id, p)) guardar(p, x, onde)
    else {
      const material = g.material ?? (g.palavra === 'laje' ? 'betao-armado' : g.palavra === 'alvenaria' ? 'tijolo' : null)
      if (material) i.porVerificar.push({ trecho: onde, material, medidas: x.mm }); else i.faltas.push({ trecho: onde, motivo: 'fixo' })
    }
  })

  // «com corte térmico», sem medida: a espessura do isolamento da parede
  const corte = grupos.find((g) => g.palavra === 'corteTermico')
  if (corte && !i.medidas.corteTermico) { i.medidas.corteTermico = { valor: limitesDe(id, 'corteTermico')![1], origem: { tipo: 'frase', trecho: trecho(corte) } }; usados.add(corte) }

  // Materiais
  for (const g of grupos) {
    if (negados.has(g)) continue
    const p = alvo(g), origem: Origem = { tipo: 'frase', trecho: trecho(g) }
    const nome: NomeParte | null = p === 'isolamento' || p === 'alvenaria' ? p : id === 'parede' && (g.palavra === 'pavimento' || g.material === 'madeira' || g.material === 'ceramico') ? 'pavimento' : null
    const parte = nome && partes.get(nome)
    if (!g.material) {
      const pergunta: Pergunta | null = p === 'isolamento' && parte && !indefinido(g) ? { tipo: 'material', parte: parte.id, opcoes: parte.opcoes } : null
      if (pergunta) i.perguntas.push(pergunta)
      continue
    }
    // O corrimão é sempre de madeira; de metal só há o suporte
    if (id.startsWith('corrimao') && /^(aco|aluminio)/.test(g.material) && !/(suportes?|bracos?)( d[oe] corrima(o|os))?\s+(d[eo]|em)?\s*$/.test(s.slice(0, g.de))) { i.faltas.push({ trecho: trecho(g), motivo: 'material' }); continue }
    // No patamar, o material da escada não muda o desenho
    if (id.startsWith('escadaGuardaPatamar') && g.material && /(escadas?|lancos?)( interior(es)?)?( (de|em))?\s*$/.test(s.slice(0, g.de))) continue
    // A guarda da escada é de aço; de madeira só há o corrimão
    if (daGuarda(id) && g.material === 'madeira' && !(!id.startsWith('escadaGuarda') && g.palavra && DA_ESCADA.has(g.palavra)) && !(id.startsWith('escadaGuarda') ? /corrima(o|os)\s+(de|em)?\s*$/ : /(corrima(o|os)|escadas?|lancos?|interior(es)?|degraus?|cobertor(es)?|pranchas?|pernas?)\s+(de|em)?\s*$/).test(s.slice(0, g.de))) { i.faltas.push({ trecho: trecho(g), motivo: 'material' }); continue }
    // Nas escadas de madeira e de aço os degraus são de madeira; a pedra é a do pavimento
    if (/^escada(Madeira|Metalica)/.test(id) && g.material !== 'madeira' && (g.palavra === 'degrau' || g.palavra === 'cobertor' || g.palavra === 'prancha' || /(degraus?|cobertor(es)?|pranchas?)\s+(de|em)\s*$/.test(s.slice(0, g.de)))) { i.faltas.push({ trecho: trecho(g), motivo: 'material' }); continue }
    // Estes isolamentos são sempre XPS: ter cortiça na parede não chega para cumprir o pedido
    if ((p === 'isolamentoCobertura' || p === 'isolamentoPavimento' || p === 'isolamentoMurete') && g.material !== 'xps') { i.faltas.push({ trecho: trecho(g), motivo: 'material' }); continue }
    const material = nome === 'alvenaria' && g.material === 'pedra-natural' ? 'pedra' : g.material
    if (parte?.opcoes.includes(material)) {
      const ja = i.materiais[parte.id]
      if (!ja) i.materiais[parte.id] = { valor: material, origem }
      else if (ja.valor !== material) i.faltas.push({ trecho: trecho(g), motivo: 'repetido' })
    } else if (!i.porVerificar.some((v) => v.trecho.includes(trecho(g)))) i.porVerificar.push({ trecho: trecho(g), material })
  }
  // Uma pergunta por parte, e só se o material não estiver noutro sítio da frase
  i.perguntas = i.perguntas.filter((p, k, l) => (p.tipo === 'material' ? !i.materiais[p.parte] : true) && l.findIndex((q) => JSON.stringify(q) === JSON.stringify(p)) === k)

  const lidos: Trecho[] = [...grupos, ...juntos, ...medidas, ...[...MODELOS.map(([, re]) => re), ...(id.startsWith('guarda') ? [GUARDA, ...GUARDAS.map(([, re]) => re)] : id.startsWith('escada') ? [ESCADA, ...(id.startsWith('escadaMetalica') ? [ESCADA_METALICA] : []), ...(daGuarda(id) ? [/vidros?( laminad[oa]s?| temperad[oa]s?| e| de)*/g, GUARDA, GUARDA_CORTE, GUARDA_PATAMAR, ...(id.startsWith('escadaGuardaPatamar') ? [/patamar(es)?/g] : []), CORRIMAO] : ESCADAS.map(([, re]) => re))] : id.startsWith('corrimao') ? [CORRIMAO, ESCADA, ...CORRIMAOS.map(([, re]) => re)] : id === 'claraboia' ? [CLARABOIA] : id === 'coberturaAjardinada' ? [AJARDINADA] : id.startsWith('ventilada') ? REMATES.map(([, re]) => re) : [])].flatMap((re) => achar(s, re))]
  i.semValor = grupos.filter((g) => g.palavra && !g.material && !usados.has(g) && !negados.has(g) && !['parede', 'pavimento', 'cobertura', 'degrau'].includes(g.palavra)).map(trecho)
  i.semUso = [...new Set([...s.matchAll(/[a-z][a-z0-9]{2,}/g)].filter((m) => !COMUNS.has(m[0]) && !lidos.some((x) => m.index >= x.de && m.index < x.ate)).map((m) => trecho({ de: m.index, ate: m.index + m[0].length })))]
  return i
}
