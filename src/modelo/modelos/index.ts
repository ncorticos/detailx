// Lista dos modelos: medidas que se podem escolher, valores de partida e função que desenha.
import type { Textos } from '../../textos/pt'
import { novoId, type Documento, type Objeto, type Ponto, type Vapor, type Ventilacao } from '../tipos'
import { modeloBanho } from './banho'
import { modeloCaixilho } from './caixilho'
import { modeloClaraboia } from './claraboia'
import { modeloCobertura } from './cobertura'
import { modeloCoberturaAjardinada } from './coberturaAjardinada'
import { modeloCorrimaoEscada, modeloCorrimaoParede } from './corrimao'
import { modeloEscadaArranque, modeloEscadaChegada, type MedidasEscada } from './escada'
import { modeloMadeiraArranque, modeloMadeiraChegada, type MedidasMadeira } from './escadaMadeira'
import { modeloMetalicaArranque, modeloMetalicaChegada, type MedidasMetalica } from './escadaMetalica'
import { modeloFundacao } from './fundacao'
import { modeloGuardaFrente, modeloGuardaTopo } from './guarda'
import { modeloEscadaGuarda, modeloEscadaGuardaVidro, modeloEscadaGuardaCorte } from './guardaEscada'
import { modeloGuardaPatamar } from './guardaPatamar'
import { modeloMadeiraGuarda, modeloMadeiraGuardaCorte, modeloMadeiraGuardaVidro, modeloMadeiraGuardaVidroCorte, modeloMetalicaGuarda, modeloMetalicaGuardaCorte, modeloMetalicaGuardaVidro, modeloMetalicaGuardaVidroCorte } from './guardaEscadaPernas'
import { modeloParede } from './parede'
import { modeloParedeBloco, modeloParedeNaoUtil } from './paredeBloco'
import type { Desenhado } from './pecasModelo'
import { modeloVentilada } from './ventilada'
import { VAOS } from '../verga'
import { modeloVentiladaArranque, modeloVentiladaOmbreira, modeloVentiladaPadieira, modeloVentiladaPeitoril, modeloVentiladaTopo } from './ventiladaRemates'
import { modeloEstore, modeloPavimento, modeloPilar, modeloPlatibanda, modeloVaranda, modeloViga } from './pontesTermicas'

export type NomeModelo = keyof Textos['modelos']['lista']
export type NomeParametro = keyof Textos['modelos']['parametros']
export interface Parametro { id: NomeParametro; opcoes: readonly number[]; inicial: number }
export type Medidas = Partial<Record<NomeParametro, number>>
/** Parte do modelo que pode mudar de material. */
export type NomeParte = 'isolamento' | 'alvenaria' | 'pavimento'
export type Trocas = Partial<Record<NomeParte, string>>
export interface Parte { id: NomeParte; inicial: string; opcoes: readonly string[] }
/** Os modelos de pontes térmicas dizem em que parte do edifício estão. */
export type GrupoPonte = keyof Textos['modelos']['grupos']
export interface Modelo { id: NomeModelo; ponte?: GrupoPonte; parametros: Parametro[]; partes: Parte[]; criar(m: Medidas, t: Textos, trocas?: Trocas): Documento }

const ISOLANTES = ['cortica', 'eps', 'xps', 'pir', 'la-mineral', 'fibra-madeira']
const ALVENARIAS = ['tijolo', 'tijolo-macico', 'bloco-betao', 'bloco-leve', 'pedra']
const DA_PONTE: Parte[] = [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }]
const DA_VENTILADA: Parte[] = [{ id: 'isolamento', inicial: 'la-mineral', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: [...ALVENARIAS, 'betao-leve'] }]
const PARTES: Record<NomeModelo, Parte[]> = {
  parede: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: [...ALVENARIAS, 'betao-armado'] }, { id: 'pavimento', inicial: 'madeira', opcoes: ['madeira', 'ceramico', 'pedra-natural'] }],
  cobertura: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  coberturaAjardinada: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  caixilho: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: [...ALVENARIAS, 'betao-armado'] }],
  fundacao: [{ id: 'isolamento', inicial: 'cortica', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  ventilada: DA_VENTILADA, ventiladaArranque: DA_VENTILADA, ventiladaTopo: DA_VENTILADA, ventiladaPeitoril: DA_VENTILADA, ventiladaPadieira: DA_VENTILADA, ventiladaOmbreira: DA_VENTILADA,
  claraboia: [], guardaFrente: [], guardaTopo: [], escadaArranque: [], escadaChegada: [], escadaMadeiraArranque: [], escadaMadeiraChegada: [], escadaMetalicaArranque: [], escadaMetalicaChegada: [], corrimaoEscada: [], escadaGuarda: [], escadaGuardaCorte: [], escadaMadeiraGuarda: [], escadaMadeiraGuardaCorte: [], escadaMetalicaGuarda: [], escadaMetalicaGuardaCorte: [], escadaGuardaPatamar: [], escadaGuardaPatamarVidro: [], escadaGuardaVidro: [], escadaGuardaVidroCorte: [], escadaMadeiraGuardaVidro: [], escadaMadeiraGuardaVidroCorte: [], escadaMetalicaGuardaVidro: [], escadaMetalicaGuardaVidroCorte: [],
  corrimaoParede: [{ id: 'alvenaria', inicial: 'tijolo', opcoes: [...ALVENARIAS, 'betao-armado'] }],
  paredeBloco: [{ id: 'isolamento', inicial: 'xps', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'bloco-termico', opcoes: ['bloco-termico', 'bloco-termoacustico', 'tijolo-termico', 'bloco-leve', 'tijolo'] }],
  paredeNaoUtil: [{ id: 'isolamento', inicial: 'la-mineral', opcoes: ISOLANTES }, { id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  banho: [{ id: 'alvenaria', inicial: 'tijolo', opcoes: ALVENARIAS }],
  pilar: DA_PONTE, viga: DA_PONTE, varanda: DA_PONTE, pavimento: DA_PONTE, platibanda: DA_PONTE, estore: DA_PONTE,
}
/** Por onde passam as linhas de cálculo de cada modelo. Basta tocar no elemento: a conta segue até às duas faces. */
const deitada = (y: number): [de: Ponto, ate: Ponto] => [{ x: 10, y }, { x: 100, y }]
/** Fachada ventilada. Começa bem fora, para apanhar a pedra do outro lado da caixa de ar. */
const ventilada = (y: number): [de: Ponto, ate: Ponto, ventilacao: Ventilacao] => [{ x: -400, y }, { x: 100, y }, 'forte']
const LINHAS: Partial<Record<NomeModelo, [de: Ponto, ate: Ponto, ventilacao?: Ventilacao][]>> = {
  parede: [deitada(250)], cobertura: [[{ x: 640, y: -50 }, { x: 640, y: -150 }]], coberturaAjardinada: [[{ x: 640, y: -50 }, { x: 640, y: -150 }]], claraboia: [[{ x: -500, y: -50 }, { x: -500, y: -150 }], [{ x: -100, y: 330 }, { x: -50, y: 330 }]], caixilho: [deitada(-155)], fundacao: [deitada(95)],
  ventilada: [ventilada(250)], ventiladaArranque: [ventilada(200)], ventiladaTopo: [ventilada(-350), [{ x: 640, y: -50 }, { x: 640, y: -150 }]], ventiladaPeitoril: [ventilada(-155)], ventiladaPadieira: [ventilada(315)], ventiladaOmbreira: [ventilada(150)],
  // Atravessa a caixa de ar até ao forro
  paredeBloco: [[{ x: 10, y: 150 }, { x: 318, y: 150 }], [{ x: 10, y: 350 }, { x: 318, y: 350 }]], paredeNaoUtil: [deitada(300)],
  // Parede corrente e, onde a conta camada a camada serve, a zona do betão
  pilar: [deitada(700), deitada(345)], viga: [deitada(210), deitada(-360)], varanda: [deitada(210)], pavimento: [deitada(210)], platibanda: [deitada(-600)], estore: [deitada(400)],
}
/** Local e uso de partida na verificação das condensações. */
const VAPOR: Partial<Record<NomeModelo, Vapor>> = { paredeBloco: { local: 'santarem', uso: 55 }, paredeNaoUtil: { local: 'santarem', uso: 55 } }
function comTrocas(doc: Documento, partes: Parte[], trocas: Trocas): Documento {
  const novo = new Map(partes.flatMap((p) => { const m = trocas[p.id]; return m && m !== p.inicial ? [[p.inicial, m]] : [] }))
  const trocar = <T extends { materialId?: string }>(x: T): T => (x.materialId && novo.has(x.materialId) ? { ...x, materialId: novo.get(x.materialId) } : x)
  if (!novo.size) return doc
  return { ...doc, objetos: doc.objetos.map((o): Objeto => (o.tipo === 'elemento' ? { ...o, camadas: o.camadas.map(trocar) } : 'materialId' in o ? trocar(o) : o)) }
}

function definir<P extends NomeParametro>(id: NomeModelo, desenhar: (v: Record<P, number>, t: Textos['modelos']) => Desenhado, parametros: Record<P, [inicial: number, opcoes: number[]]>, ponte?: GrupoPonte): Modelo {
  const lista = (Object.entries(parametros) as [P, [number, number[]]][]).map(([nome, [inicial, opcoes]]) => ({ id: nome, inicial, opcoes }))
  const iniciais = Object.fromEntries(lista.map((p) => [p.id, p.inicial])) as Record<P, number>
  return { id, ...(ponte ? { ponte } : {}), parametros: lista, partes: PARTES[id], criar: (m, t, trocas = {}) => {
    const { lugares, ...desenho } = desenhar({ ...iniciais, ...m }, t.modelos), doc = comTrocas(desenho, PARTES[id], trocas), linhas = LINHAS[id]
    return { ...doc, ...(linhas ? { linhas: linhas.map(([a, b, ventilacao]) => ({ id: novoId(), a, b, ...(ventilacao ? { ventilacao } : {}), ...(VAPOR[id] ? { vapor: VAPOR[id] } : {}) })) } : {}), modelo: { id, medidas: { ...iniciais, ...m }, materiais: { ...Object.fromEntries(PARTES[id].map((p) => [p.id, p.inicial])), ...trocas }, pecas: lugares } }
  } }
}
const PAREDE: [number, number[]] = [80, [60, 80, 100, 120]], CAIXA: [number, number[]] = [40, [40, 50, 60, 80]]

const ESCADA: Record<keyof MedidasEscada, [number, number[]]> = { espelho: [170, [160, 170, 175, 180]], cobertor: [290, [280, 290, 300, 320]], garganta: [150, [150, 180, 200]], laje: [200, [180, 200, 220]], betonilha: [60, [50, 60, 80]], recuo: [20, [0, 20, 35]] }
/** Duas folhas de 8 ou de 10 mm, coladas por uma película de 1,5 mm. */
const VIDRO: [number, number[]] = [21.5, [17.5, 21.5]]
const DIAMETRO: [number, number[]] = [40, [35, 40, 45, 50]]
const MADEIRA: Record<keyof MedidasMadeira, [number, number[]]> = { espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, prancha: [40, [30, 40, 50]], perna: [280, [260, 280, 300]], laje: ESCADA.laje, betonilha: ESCADA.betonilha }
const METALICA: Record<keyof MedidasMetalica, [number, number[]]> = { espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, chapa: [6, [5, 6, 8]], prancha: [30, [30, 40]], perna: [240, [240, 260, 280]], laje: ESCADA.laje, betonilha: ESCADA.betonilha }

export const modelos: Modelo[] = [
  definir('parede', modeloParede, { isolamento: [80, [60, 80, 100, 120, 140, 160]], alvenaria: [220, [150, 200, 220, 240]], laje: [200, [150, 200, 250, 300]], betonilha: [60, [50, 60, 80]] }),
  definir('cobertura', modeloCobertura, { isolamentoCobertura: [100, [80, 100, 120, 140, 160]], isolamento: PAREDE, platibanda: [250, [200, 250, 300]], balanco: [40, [40, 50, 60]] }),
  definir('coberturaAjardinada', modeloCoberturaAjardinada, { terra: [100, [80, 100, 150, 200]], isolamentoCobertura: [100, [80, 100, 120, 140, 160]], isolamento: PAREDE, platibanda: [250, [250, 300]], balanco: [40, [40, 50, 60]] }),
  // 200 mm acima da brita é o mínimo do CTE, DB HS 1, 2.4.4.1.2
  definir('claraboia', modeloClaraboia, { isolamentoCobertura: [100, [80, 100, 120, 140, 160]], murete: [200, [200, 250, 300]], isolamentoMurete: [60, [40, 60, 80]] }),
  definir('caixilho', modeloCaixilho, { isolamento: PAREDE, alvenaria: [220, [200, 220, 240]], balanco: [40, [40, 50, 60]] }),
  definir('fundacao', modeloFundacao, { isolamentoPavimento: [80, [60, 80, 100, 120]], isolamento: PAREDE, sapataLargura: [620, [500, 620, 700, 800]], sapataAltura: [300, [300, 350, 400]] }),
  definir('ventilada', modeloVentilada, { isolamento: PAREDE, caixaAr: CAIXA, alvenaria: [220, [150, 200, 220, 240]], laje: [200, [150, 200, 250, 300]] }),
  definir('ventiladaArranque', modeloVentiladaArranque, { isolamento: PAREDE, caixaAr: CAIXA, isolamentoPavimento: [80, [60, 80, 100, 120]] }),
  definir('ventiladaTopo', modeloVentiladaTopo, { isolamento: PAREDE, caixaAr: CAIXA, isolamentoCobertura: [100, [80, 100, 120, 140, 160]], platibanda: [250, [200, 250, 300]] }),
  definir('ventiladaPeitoril', modeloVentiladaPeitoril, { isolamento: PAREDE, caixaAr: CAIXA, alvenaria: [220, [200, 220, 240]] }),
  definir('ventiladaPadieira', modeloVentiladaPadieira, { isolamento: PAREDE, caixaAr: CAIXA, alvenaria: [220, [200, 220, 240]], vao: [2000, VAOS] }),
  definir('ventiladaOmbreira', modeloVentiladaOmbreira, { isolamento: PAREDE, caixaAr: CAIXA, alvenaria: [220, [200, 220, 240]] }),
  definir('banho', modeloBanho, { alvenaria: [110, [110, 150]], betonilha: [60, [50, 60, 80]], laje: [200, [150, 200, 250]] }),
  definir('guardaFrente', modeloGuardaFrente, { laje: [180, [150, 180, 200]], betonilha: [60, [50, 60, 80]] }),
  definir('guardaTopo', modeloGuardaTopo, { laje: [180, [150, 180, 200]], betonilha: [60, [50, 60, 80]] }),
  // Os limites são os do DL 163/2006, secção 2.4.3: espelho até 180 mm e cobertor a partir de 280 mm
  definir('escadaArranque', modeloEscadaArranque, ESCADA), definir('escadaChegada', modeloEscadaChegada, ESCADA),
  definir('escadaMadeiraArranque', modeloMadeiraArranque, MADEIRA), definir('escadaMadeiraChegada', modeloMadeiraChegada, MADEIRA),
  definir('escadaMetalicaArranque', modeloMetalicaArranque, METALICA), definir('escadaMetalicaChegada', modeloMetalicaChegada, METALICA),
  // DL 163/2006: 850 a 900 mm acima do focinho (2.4.9), 35 a 50 mm de diâmetro (4.11.1) e pelo menos 35 mm até à parede (4.11.2)
  definir('corrimaoEscada', modeloCorrimaoEscada, { alturaCorrimao: [870, [850, 870, 900]], diametro: DIAMETRO, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, betonilha: ESCADA.betonilha }),
  definir('corrimaoParede', modeloCorrimaoParede, { diametro: DIAMETRO, afastamento: [50, [35, 40, 50, 60]], alvenaria: [150, [110, 150, 220]] }),
  // Alturas sobre os degraus e no patamar: ver a nota do modelo
  definir('escadaGuarda', modeloEscadaGuarda, { alturaCorrimao: [870, [850, 870, 900]], diametro: DIAMETRO, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, betonilha: ESCADA.betonilha }),
  definir('escadaGuardaCorte', modeloEscadaGuardaCorte, { alturaCorrimao: [870, [850, 870, 900]], pedraCobertor: [30, [20, 30, 40]], espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, garganta: ESCADA.garganta }),
  definir('escadaMadeiraGuarda', modeloMadeiraGuarda, { alturaCorrimao: [870, [850, 870, 900]], diametro: DIAMETRO, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, prancha: MADEIRA.prancha, perna: MADEIRA.perna, betonilha: ESCADA.betonilha }),
  definir('escadaMadeiraGuardaCorte', modeloMadeiraGuardaCorte, { alturaCorrimao: [870, [850, 870, 900]], prancha: MADEIRA.prancha, perna: MADEIRA.perna, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor }),
  definir('escadaMetalicaGuarda', modeloMetalicaGuarda, { alturaCorrimao: [870, [850, 870, 900]], diametro: DIAMETRO, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, chapa: METALICA.chapa, prancha: METALICA.prancha, perna: METALICA.perna, betonilha: ESCADA.betonilha }),
  definir('escadaMetalicaGuardaCorte', modeloMetalicaGuardaCorte, { alturaCorrimao: [870, [850, 870, 900]], chapa: METALICA.chapa, prancha: METALICA.prancha, perna: METALICA.perna, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor }),
  definir('escadaGuardaPatamar', modeloGuardaPatamar, { alturaCorrimao: [870, [850, 870, 900]], laje: ESCADA.laje, betonilha: ESCADA.betonilha }), definir('escadaGuardaPatamarVidro', modeloGuardaPatamar, { alturaCorrimao: [870, [850, 870, 900]], laje: ESCADA.laje, betonilha: ESCADA.betonilha, vidro: VIDRO }),
  definir('escadaGuardaVidro', modeloEscadaGuardaVidro, { alturaCorrimao: [870, [850, 870, 900]], diametro: DIAMETRO, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, betonilha: ESCADA.betonilha }),
  definir('escadaGuardaVidroCorte', modeloEscadaGuardaCorte, { alturaCorrimao: [870, [850, 870, 900]], pedraCobertor: [30, [20, 30, 40]], espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, garganta: ESCADA.garganta, vidro: VIDRO }),
  definir('escadaMadeiraGuardaVidro', modeloMadeiraGuardaVidro, { alturaCorrimao: [870, [850, 870, 900]], diametro: DIAMETRO, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, prancha: MADEIRA.prancha, perna: MADEIRA.perna, betonilha: ESCADA.betonilha }),
  definir('escadaMadeiraGuardaVidroCorte', modeloMadeiraGuardaVidroCorte, { alturaCorrimao: [870, [850, 870, 900]], prancha: MADEIRA.prancha, perna: MADEIRA.perna, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, vidro: VIDRO }),
  definir('escadaMetalicaGuardaVidro', modeloMetalicaGuardaVidro, { alturaCorrimao: [870, [850, 870, 900]], diametro: DIAMETRO, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, chapa: METALICA.chapa, prancha: METALICA.prancha, perna: METALICA.perna, betonilha: ESCADA.betonilha }),
  definir('escadaMetalicaGuardaVidroCorte', modeloMetalicaGuardaVidroCorte, { alturaCorrimao: [870, [850, 870, 900]], chapa: METALICA.chapa, prancha: METALICA.prancha, perna: METALICA.perna, espelho: ESCADA.espelho, cobertor: ESCADA.cobertor, vidro: VIDRO }),
  definir('paredeBloco', modeloParedeBloco, { isolamento: [100, [60, 80, 100, 120, 140]] }),
  definir('paredeNaoUtil', modeloParedeNaoUtil, { isolamento: [80, [60, 80, 100]], alvenaria: [110, [110, 150]] }),
  // Pontes térmicas: abrem sem correção, para se ver o problema
  definir('pilar', modeloPilar, { isolamentoBetao: [0, [0, 30, 80]] }, 'paredes'),
  definir('viga', modeloViga, { isolamentoBetao: [0, [0, 30, 80]] }, 'pavimentos'),
  definir('varanda', modeloVaranda, { corteTermico: [0, [0, 80]] }, 'varandas'),
  definir('pavimento', modeloPavimento, { isolamentoViga: [0, [0, 80]] }, 'pavimentos'),
  definir('platibanda', modeloPlatibanda, { isolamentoPlatibanda: [0, [0, 50]] }, 'coberturas'),
  definir('estore', modeloEstore, { isolamentoCaixa: [0, [0, 30]], vao: [2500, VAOS] }, 'vaos'),
]
export const medidasIniciais = (m: Modelo): Medidas => Object.fromEntries(m.parametros.map((p) => [p.id, p.inicial]))
