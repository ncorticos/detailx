// Catálogo de pontes térmicas: tipos de ligação, o que se pode escolher em cada um e a ficha do Itecons correspondente.
// Os desenhos são próprios e a app não traz valores de ψ: a ficha abre-se no catálogo.
import type { Textos } from '../../textos/pt'
import type { GrupoPonte } from '../modelos'
import type { Desenhado } from '../modelos/pecasModelo'
import { novoId, type Documento, type Objeto } from '../tipos'
import { coberturas } from './coberturas'
import { VAO_CATALOGO, vaos } from './vaos'
import { VAOS } from '../verga'
import { material } from '../materiais'
import { blocoDe, espessuraAlvenaria, paredes, PRODUTOS } from './paredes'
import { pavimentos } from './pavimentos'
import { varandas } from './varandas'

export type NomeLigacao = keyof Textos['catalogo']['lista']
export type NomeEixo = keyof Textos['catalogo']['eixos']
export type NomeExplicacao = keyof Textos['catalogo']['explicacoes']
export type Escolha = Partial<Record<NomeEixo, string>>
/** O que se escolhe, os valores possíveis e o de partida, que é o primeiro se não se disser. */
export type Eixo = [id: NomeEixo, opcoes: string[], inicial?: string]
type P = [x: number, y: number]
/** Cantos inferior esquerdo e superior direito, em mm. */
export type Retangulo = [x1: number, y1: number, x2: number, y2: number]
export interface MarcaSituacao { zona: P[]; setas: [de: P, ate: P][]
  /** Altura a que se mede a parede corrente. */
  corrente: number; largura: number
  /** Só nos vãos: o caixilho, por onde a conta do ψ não passa, e a caixa de estore, com ar quase à temperatura exterior. */
  aro?: Retangulo; caixa?: Retangulo }
export interface TipoLigacao {
  id: NomeLigacao; grupo: GrupoPonte
  /** Página do tipo no catálogo do Itecons e quantas situações lá tem. */
  pagina: number; situacoes: number
  eixos(e: Escolha): Eixo[]
  /** Página da situação; null se o catálogo não a tiver. */
  ficha(e: Escolha): number | null
  desenhar(e: Escolha, t: Textos): { desenho: Desenhado; marca: MarcaSituacao }
  explicar(e: Escolha): { chave: NomeExplicacao; /** O isolamento passa sem interrupção. */ bom: boolean }
  /** Que mudança mostra o efeito da correção: a situação má e a boa. */
  par(e: Escolha): [sem: Escolha, com: Escolha] | null
}
export const ligacoes: TipoLigacao[] = [...paredes, ...pavimentos, ...varandas, ...coberturas, ...vaos]
export const ligacaoDe = (id: string | undefined) => ligacoes.find((l) => l.id === id)
export const enderecoFicha = (id: number) => `https://www.itecons.uc.pt/catalogoptl/index.php?module=nivs&id=${id}`

export const mesmaEscolha = (a: Escolha, b: Escolha) => { const k = Object.keys(a) as NomeEixo[]; return k.length === Object.keys(b).length && k.every((x) => a[x] === b[x]) }
/** O que se pode ajustar sem mudar de situação: não muda a ficha, mas as espessuras e os materiais deixam de ser os de partida. */
export function ajustesDe(l: TipoLigacao, e: Escolha): Eixo[] {
  const simples = e.parede === 'exterior' || e.parede === 'interior', temAlvenaria = l.eixos(e).some(([k]) => k === 'alvenaria'), bloco = e.parede === 'termico' && e.bloco !== 'isolado', [m, partida] = bloco ? blocoDe(e) : [e.alvenaria ?? 'tijolo', espessuraAlvenaria(e.alvenaria ?? 'tijolo')], de = String(partida)
  // Nas coberturas, o isolamento por dentro da parede e o da cobertura são o mesmo material: não se troca um sem o outro
  const isolada = l.eixos(e).some(([k]) => k === 'isolamento') && !(l.grupo === 'coberturas' && e.parede !== 'exterior')
  return [
    ...(simples && !temAlvenaria ? [['alvenaria', ALVENARIAS, 'tijolo'] as Eixo] : []),
    ...(bloco ? [['alvenaria', ['bloco-leve', ...Object.keys(PRODUTOS)], 'bloco-leve'] as Eixo] : []),
    ...(simples || bloco ? [['espessura', m in PRODUTOS ? doProduto({ ...e, alvenaria: m })!.map(String) : [...new Set([de, ...(bloco ? [] : ['150']), '200', '220', '240', '250', '300'])].sort((a, b) => +a - +b), de] as Eixo] : []),
    ...(isolada ? [['isolante', ISOLANTES, isolanteDe(e)] as Eixo] : []),
    // Só aqui se vê a verga: a altura dela sai do vão
    ...(l.id === 'caixaEstore' && e.parede === 'exterior' ? [['vao', VAOS.map(String), String(VAO_CATALOGO)] as Eixo] : []),
  ]
}
const ALVENARIAS = ['tijolo', 'tijolo-macico', 'bloco-betao', 'bloco-leve', 'pedra', 'betao-armado', ...Object.keys(PRODUTOS)], ISOLANTES = ['cortica', 'eps', 'xps', 'pir', 'la-mineral', 'fibra-madeira']
/** Isolamento da parede com que cada tipo é desenhado. */
const isolanteDe = (e: Escolha) => (e.parede === 'interior' || e.parede === 'dupla' ? 'xps' : 'cortica')
/** Uma parede só de bloco ou tijolo térmico, sem outro isolamento, não se oferece mais fina do que isto. */
const MINIMA = 190
const doProduto = (e: Escolha) => (e.alvenaria && e.alvenaria in PRODUTOS ? material(e.alvenaria, []).espessuras!.filter((x) => e.parede !== 'termico' || x >= MINIMA) : null)
/** Espessuras, em mm, que se podem escrever além das que se oferecem. Um produto só tem as do fabricante. */
export const LIMITES = (k: NomeEixo, e: Escolha): [number, number] | null => (k === 'isolamento' ? (e.parede === 'dupla' ? [30, 60] : [40, 160]) : k !== 'espessura' ? null : doProduto(e) ? [doProduto(e)![0], doProduto(e)!.at(-1)!] : [e.parede === 'termico' ? MINIMA : 150, 300])
export function serve(k: NomeEixo, opcoes: string[], v: string | undefined, e: Escolha): v is string {
  const l = LIMITES(k, e)
  return v !== undefined && (opcoes.includes(v) || (!!l && !(k === 'espessura' && doProduto(e)) && /^\d{2,3}$/.test(v) && +v >= l[0] && +v <= l[1]))
}
/** Escolha completa e possível: o que deixou de servir passa ao valor de partida. Os ajustes só ficam se forem diferentes dele. */
export function acertar(l: TipoLigacao, e: Escolha): Escolha {
  const n: Escolha = Object.fromEntries(l.eixos(e).map(([k, o, inicial = o[0]]) => [k, serve(k, o, e[k], e) ? e[k] : inicial]))
  for (const [k, o, inicial] of ajustesDe(l, { ...n, ...(e.alvenaria ? { alvenaria: n.alvenaria ?? e.alvenaria } : {}) })) if (serve(k, o, e[k], n) && e[k] !== inicial) n[k] = e[k]
  return mesmaEscolha(n, e) ? n : acertar(l, n)
}
/** Todas as escolhas possíveis de um tipo, a partir da inicial. */
export function todasEscolhas(l: TipoLigacao): Escolha[] {
  const r = [acertar(l, {})]
  for (let i = 0; i < r.length; i++) for (const [k, o] of l.eixos(r[i])) for (const v of o) { const e = acertar(l, { ...r[i], [k]: v }); if (!r.some((x) => mesmaEscolha(x, e))) r.push(e) }
  return r
}
/** Escolhas acrescentadas depois da primeira versão, com o valor que os ficheiros antigos desenhavam. */
export const ANTES: Escolha = { bloco: 'simples', pilar: 'face', sitio: 'peitoril', caixilho: 'contacto', revestimento: 'chapa', desvao: 'sem', platibanda: 'volta' }
/** As construções de cada ficha do catálogo do Itecons, com as medidas de partida. */
export function situacoesDe(l: TipoLigacao): { escolha: Escolha; ficha: number }[] {
  const r = new Map<string, { escolha: Escolha; ficha: number }>()
  for (const escolha of todasEscolhas(l)) {
    const ficha = l.ficha(escolha), k = JSON.stringify({ ficha, ...escolha, isolamento: undefined })
    if (ficha !== null && !r.has(k)) r.set(k, { ficha, escolha })
  }
  return [...r.values()]
}
/** Onde está o isolamento da fachada. É por aqui que se procura na galeria. */
export type Posicao = keyof Textos['catalogo']['posicoes']
export const posicaoDe = (e: Escolha): Posicao => (e.parede === 'exterior' || e.parede === 'dupla' || e.parede === 'interior' ? e.parede : 'outras')
/** Uma situação por parede, na de partida, e quantos desenhos há de cada. */
export function porParede(l: TipoLigacao): { escolha: Escolha; quantos: number; /** O Itecons tem esta parede nesta ligação. */ temFicha: boolean }[] {
  const todas = desenhosDe(l), ordem = ['exterior', 'dupla', 'interior'], lugar = (p: string) => (ordem.includes(p) ? ordem.indexOf(p) : ordem.length)
  return [...new Set(todas.map((s) => s.escolha.parede!))].sort((a, b) => lugar(a) - lugar(b)).map((parede) => ({ escolha: acertar(l, { parede }), quantos: todas.filter((s) => s.escolha.parede === parede).length, temFicha: todas.some((s) => s.escolha.parede === parede && s.ficha !== null) }))
}
/** O que se mostra na galeria e na lista: as situações do Itecons e, para as paredes que ele não tem numa ligação, os desenhos da app. */
export function desenhosDe(l: TipoLigacao): { escolha: Escolha; ficha: number | null }[] {
  const feitas = situacoesDe(l), com = new Set(feitas.map((s) => s.escolha.parede)), vistas = new Set<string>()
  const proprias = todasEscolhas(l).filter((e) => { const k = JSON.stringify({ ...e, isolamento: undefined }); return !com.has(e.parede) && !vistas.has(k) && !!vistas.add(k) })
  return [...feitas, ...proprias.map((escolha) => ({ escolha, ficha: null }))]
}
export function criarSituacao(l: TipoLigacao, escolha: Escolha, t: Textos): Documento {
  const e = acertar(l, escolha), { desenho: { lugares, ...doc }, marca: { corrente: y, largura } } = l.desenhar(e, t)
  const de = isolanteDe(e), trocar = <T extends { materialId?: string }>(x: T): T => (x.materialId === de ? { ...x, materialId: e.isolante } : x)
  const objetos = e.isolante ? doc.objetos.map((o): Objeto => (o.tipo === 'elemento' ? { ...o, camadas: o.camadas.map(trocar) } : 'materialId' in o ? trocar(o) : o)) : doc.objetos
  // Com mais de 10 cm no pavimento, as etiquetas sobem: os textos por cima dele sobem com elas
  const sobe = Math.max(0, Number(e.isolamento ?? 0) - 100), afastados = sobe ? objetos.map((o): Objeto => (o.tipo === 'texto' && o.pos.y > 250 && o.pos.y < 420 ? { ...o, pos: { x: o.pos.x, y: o.pos.y + sobe } } : o)) : objetos
  return { ...doc, objetos: afastados, linhas: [{ id: novoId(), a: { x: 20, y }, b: { x: largura - 5, y } }], ligacao: { id: l.id, escolha: e, pecas: lugares } }
}
