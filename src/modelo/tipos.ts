// Tipos do documento. Geometria em milímetros reais, com y para cima.
import type { Arte, Material } from './materiais'
import type { Fundo } from './fundo'
import type { Escolha, NomeLigacao } from './catalogo'
import type { Medidas, NomeModelo, Trocas } from './modelos'

export interface Ponto { x: number; y: number }
export const ESCALAS = [5, 10, 20] as const
export type Escala = (typeof ESCALAS)[number]
export type Grelha = 1 | 5 | 10
export type Direcao = 'vertical' | 'horizontal'

export interface Layer { id: string; nome: string; cor: string; visivel: boolean; bloqueado: boolean }
export interface Camada { id: string; materialId: string; espessura: number }

interface Base { id: string; layerId: string }
export interface Linha extends Base { tipo: 'linha'; a: Ponto; b: Ponto }
export interface Polilinha extends Base { tipo: 'polilinha'; pontos: Ponto[]; fechada: boolean; materialId?: string }
export interface Retangulo extends Base { tipo: 'retangulo'; x: number; y: number; largura: number; altura: number; materialId?: string }
export interface Circulo extends Base { tipo: 'circulo'; centro: Ponto; raio: number; materialId?: string }
/** `altura` em mm de papel. */
export interface Texto extends Base { tipo: 'texto'; pos: Ponto; conteudo: string; altura: number }
export interface Cota extends Base { tipo: 'cota'; a: Ponto; b: Ponto; pos: Ponto; direcao: Direcao }
/**
 * Parede, laje ou cobertura. (x, y) é o canto inferior esquerdo.
 * Vertical: camadas da esquerda para a direita. Horizontal: camadas de cima para baixo.
 */
export interface Elemento extends Base {
  tipo: 'elemento'; nome: string; x: number; y: number; comprimento: number
  direcao: Direcao; camadas: Camada[]; cotas: boolean
}
/** Chamada numerada: aponta para `a`, com o número em `b`. O número lê-se do material que está em `a`. */
export interface Etiqueta extends Base { tipo: 'etiqueta'; a: Ponto; b: Ponto; objetoId: string }
/** Linha de rotura: diz que o elemento continua. O ziguezague fica a meio, em mm de papel. */
export interface Rotura extends Base { tipo: 'rotura'; a: Ponto; b: Ponto }
export type Objeto = Rotura | Linha | Polilinha | Retangulo | Circulo | Texto | Cota | Elemento | Etiqueta

/** Diz que camadas entram nas contas: de `a`, do lado de fora, para `b`, do lado de dentro. É sempre horizontal ou vertical. */
export interface LinhaCalculo { id: string; a: Ponto; b: Ponto
  /** O lado de fora também é um espaço interior. */
  entreEspacos?: boolean
  /** Da caixa de ar mais próxima do exterior. Sem isto conta como não ventilada. */
  ventilacao?: Ventilacao
  vapor?: Vapor
  legal?: Legal
  passos?: Passos
  chuva?: EscolhaChuva }
/** Placas de XPS por cima da impermeabilização: juntas de topo, a meia madeira, com terra ou betão por cima, ou uma camada que corta a água, com ensaio. */
export const JUNTAS = ['topo', 'meia', 'fechada', 'ensaio'] as const
export type Juntas = (typeof JUNTAS)[number]
/** Escolhas da correção da chuva em coberturas invertidas. */
export interface EscolhaChuva {
  /** Sem isto, vale o que o desenho tiver por cima do XPS. */
  juntas?: Juntas
  /** f·x do ensaio. Só conta com fonte. */
  ensaio?: { valor?: number; fonte?: string }
  /** De outubro a maio, em mm/dia. */
  precipitacao?: { valor?: number; fonte?: string } }
export const CIMAS = ['fogo', 'comercio'] as const
export const PAREDES_QUARTO = ['tijolo150', 'tijolo220', 'betao200'] as const
/** Escolhas do som dos passos. O que faltar vale o valor inicial. */
export interface Passos {
  /** O que há por cima do quarto. */
  cima?: (typeof CIMAS)[number]; paredes?: (typeof PAREDES_QUARTO)[number]; /** m³ */ volume?: number
  /** ΔLw do fabricante, em dB, e a camada a que diz respeito. Só conta com fonte. */
  delta?: { valor?: number; fonte?: string; materialId: string; espessura: number }
  /** Ln,w do fabricante para o pavimento completo, em dB. Só conta com fonte. */
  ensaio?: { valor?: number; fonte?: string } }
export const EDIFICIOS = ['habitacao', 'isolada', 'servicos'] as const
export type Edificio = (typeof EDIFICIOS)[number]
/** Altura do edifício para a segurança contra incêndio: até 9 m, até 28 m e acima. */
export const ALTURAS = ['baixa', 'media', 'alta'] as const
export type Altura = (typeof ALTURAS)[number]
export const ZONAS = [1, 2, 3] as const
export type Zona = (typeof ZONAS)[number]
/** De que dependem as exigências legais. Sem `zona`, calcula-se pela NUTS III do concelho e pela altitude. */
export interface Legal { edificio: Edificio; altura: Altura; zona?: Zona
  /** Nome em `concelhos.ts`. Sem ele, vale a cidade do clima. */
  concelho?: string; /** Do edifício, em m. */ altitude?: number }
export const VENTILACOES = ['fraca', 'forte'] as const
export type Ventilacao = (typeof VENTILACOES)[number]
/** Condições da verificação das condensações. */
export interface Vapor {
  /** Id de um local de `clima.ts`, ou «outro» para usar os valores de `outro`. */
  local: string
  uso: Uso; outro?: { /** °C */ temperatura?: number; /** % */ humidade?: number; fonte?: string } }
/** Humidade relativa interior a 20 °C, em %. */
export const USOS = [55, 62, 70] as const
export type Uso = (typeof USOS)[number]

/** De que modelo veio o desenho. `pecas` são os ids dos objetos, pela ordem em que o modelo os desenha. */
export interface DeModelo { id: NomeModelo; medidas: Medidas; materiais: Trocas; pecas: string[] }
/** De que situação do catálogo de pontes térmicas veio o desenho. */
export interface DeLigacao { id: NomeLigacao; escolha: Escolha; pecas: string[] }
/** Nota presa a um ponto do desenho. A data está em ISO 8601. */
export interface Comentario { id: string; letra: string; ponto: Ponto; texto: string; data: string; resolvido: boolean }
/** O que uma versão guarda. Artes, materiais e fundo são os atuais do projeto. */
export interface DesenhoGuardado { escala: Escala; layers: Layer[]; objetos: Objeto[]; modelo?: DeModelo; ligacao?: DeLigacao; linhas?: LinhaCalculo[] }
export interface Versao extends DesenhoGuardado { numero: number; data: string; nota: string }
/** Ponte térmica linear de um detalhe, tal como a escreveu quem faz o relatório. */
export interface Psi { /** m */ comprimento?: number; /** W/(m·K) */ valor?: number; /** Ficha ou cálculo de onde vem o valor. */ referencia?: string; /** Isolamento da ficha, em mm. */ isolamento?: number
  /** Não entra no relatório. */
  fora?: true }
export const VIDROS = ['simples', 'duplo', 'baixo', 'ficha'] as const
export type Vidro = (typeof VIDROS)[number]
export const CAIXILHOS = ['aluCorte', 'aluSem', 'pvc3', 'pvc2', 'madeira'] as const
export type Caixilho = (typeof CAIXILHOS)[number]
/** Proteções solares por posição, de fora para dentro. */
export const PROTECOES = {
  fora: ['persianaPlastica', 'persianaIsolada', 'persianaMetal', 'persianaMadeira', 'venezianoMetal', 'venezianoMadeira', 'lonaOpaca', 'lonaPouco', 'lonaMuito', 'portadaOpaca', 'portadaRegulavel', 'portadaFixa'],
  entre: ['veneziano'],
  dentro: ['cortinaOpaca', 'cortinaLigeira', 'cortinaTransparente', 'cortinaMuito', 'estore', 'persiana', 'portadaOpaca'],
} as const
export const POSICOES = ['fora', 'entre', 'dentro'] as const
export type Posicao = (typeof POSICOES)[number]
export const CORES = ['clara', 'media', 'escura'] as const
export type Cor = (typeof CORES)[number]
export type TipoProtecao = (typeof PROTECOES)[Posicao][number]
/** Clara e móvel, se nada disser o contrário. */
export interface Protecao { tipo: TipoProtecao; cor?: Exclude<Cor, 'clara'>; fixa?: true }
export const ORIENTACOES = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] as const
export type Orientacao = (typeof ORIENTACOES)[number]
/** Só conta com fonte. */
export interface ValorComFonte { valor?: number; fonte?: string }
/** Janela de um detalhe, para comparar o Uw e o sol no verão com os máximos legais. Medidas em mm. */
export interface EscolhaJanela { modo: 'ficha' | 'pecas'
  /** Na cobertura, deitada. */
  horizontal?: true
  largura: number; altura: number; /** Vidros lado a lado. */ vidros: number; /** Largura do caixilho à vista. */ aro: number
  vidro: Vidro; caixilho: Caixilho; Uw?: ValorComFonte; Ug?: ValorComFonte; Uf?: ValorComFonte; protecoes?: Partial<Record<Posicao, Protecao>>
  /** Fator solar do vidro e do conjunto com as proteções todas fechadas, de fichas. */
  g?: ValorComFonte; gtot?: ValorComFonte
  /** Para onde está virada. Sem ela não se conclui o sol no verão. */
  virada?: Orientacao
  /** Do vidro à face de fora da parede. */
  recuo?: number; /** Pala ou varanda por cima, e a altura dela acima do vão. */ pala?: number; acima?: number; /** Palas ao lado, vistas de dentro para fora. */ esquerda?: number; direita?: number
  /** Só se teto, pavimento e paredes forem leves ou isolados por dentro. */
  fraca?: true
  /** m². Pavimento do espaço, em habitação, ou fachada, em serviços; e todos os vãos que contam. */
  base?: number; vaos?: number
  /** Só quando o detalhe não tem linha de cálculo onde o guardar. */
  legal?: Legal }
/** Um desenho do projeto. `varianteDe` é o id do detalhe de que foi copiado. */
export interface Detalhe { id: string; codigo: string; nome: string; nota: string; varianteDe?: string; escala: Escala; layers: Layer[]; objetos: Objeto[]; modelo?: DeModelo; ligacao?: DeLigacao; linhas?: LinhaCalculo[]; fundo?: Fundo; comentarios?: Comentario[]; versoes?: Versao[]
  /** Pôr na folha PDF o QR da versão igual ao desenho. */
  qr?: boolean; psi?: Psi; janela?: EscolhaJanela }
/** O que se guarda no ficheiro. */
export interface Projeto { versao: 2; nome: string; detalhes: Detalhe[]; artes: Arte[]; arteDeMaterial: Record<string, string>; materiais: Material[] }

/** Vista de um detalhe com o que é comum ao projeto: é sobre ela que o editor e as exportações trabalham. */
export interface Documento { codigo: string; nome: string
  /** Obra ou projeto, para a legenda da folha. */
  projeto: string; escala: Escala; layers: Layer[]; objetos: Objeto[]
  /** Artes do projeto, pela ordem da legenda. */
  artes: Arte[]
  /** Materiais que neste projeto mudaram de arte. */
  arteDeMaterial: Record<string, string>
  /** Cópia dos materiais próprios usados, para o ficheiro abrir noutro computador. */
  materiais: Material[]
  modelo?: DeModelo
  ligacao?: DeLigacao
  linhas?: LinhaCalculo[]
  fundo?: Fundo
  comentarios?: Comentario[]
}
export type Ferramenta = 'selecionar' | 'camadas' | 'linha' | 'polilinha' | 'retangulo' | 'circulo' | 'texto' | 'cota' | 'etiqueta' | 'rotura' | 'fundo' | 'comentario'
export interface Caixa { x1: number; y1: number; x2: number; y2: number }

let contador = 0
export const novoId = () => `${Date.now().toString(36)}-${(contador++).toString(36)}-${Math.random().toString(36).slice(2, 7)}`
