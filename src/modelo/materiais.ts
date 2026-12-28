// Biblioteca genérica: nome, arte, cor, trama e espessura do contorno (mm de papel).
// Propriedades físicas só entram com fonte citada; até lá mostram-se «por preencher».
import { CTE_MATERIAIS, INTERVALO, GUIA, REVISAO, REVISAO_CARBONO } from './fontes'
import { fonteRegisto, REGISTOS } from './registosCarbono'
import type { NomeTrama } from './tramas'

/** Só com fonte. `revisao` em aaaa-mm-dd. */
export interface Propriedade { valor: number; fonte: string; revisao: string }
/** Resistência térmica de uma peça não homogénea, em m²·K/W. Só vale para a espessura indicada, em mm. */
export interface Resistencia extends Propriedade { espessura: number }
export const UNIDADES_CARBONO = ['kg', 'm²', 'm³'] as const
/** Fator de carbono fóssil do fabrico (A1 a A3), em kg CO₂e por kg, m² ou m³. */
export interface Carbono extends Propriedade {
  por: (typeof UNIDADES_CARBONO)[number]
  /** Mesma unidade; pode ser negativo. */
  biogenico?: number
  /** kg/m³ da própria fonte. Sem ela usa-se a do material. */
  massaVolumica?: number
  /** Num fator por m², a única espessura a que se aplica, em mm. */
  espessura?: number
  /** Último ano de validade. */
  ate?: number
}
/** Resistência à difusão do vapor, μ, sem unidade. Num material impermeável é Infinity, que o JSON guarda como `null`. */
export interface Difusao extends Propriedade {
  /** Valor mais alto, quando a fonte dá um intervalo. */
  ate?: number
}
export const PROPRIEDADES = ['condutibilidade', 'difusao', 'massaVolumica', 'carbono'] as const
export type NomePropriedade = (typeof PROPRIEDADES)[number]
export const UNIDADES = ['m²', 'm³', 'm', 'kg', 'un'] as const
export type Unidade = (typeof UNIDADES)[number]
export interface Material {
  id: string; nome: string; arte: string; cor: string; trama: NomeTrama; contorno: number
  fabricante?: string; referencia?: string; unidade?: Unidade
  /** Espessuras comerciais, em mm. */
  espessuras?: number[]
  propriedades: Partial<Record<Exclude<NomePropriedade, 'carbono' | 'difusao'>, Propriedade>> & { difusao?: Difusao; carbono?: Carbono }
  resistencias?: Resistencia[]
}
export interface Arte { id: string; nome: string }

export const artesIniciais = (): Arte[] => [
  { id: 'terreno', nome: 'Terreno e enchimentos' }, { id: 'estruturas', nome: 'Estruturas' }, { id: 'alvenarias', nome: 'Alvenarias' },
  { id: 'isolamentos', nome: 'Isolamentos' }, { id: 'impermeabilizacao', nome: 'Impermeabilização' }, { id: 'revestimentos', nome: 'Revestimentos' },
  { id: 'carpintaria', nome: 'Carpintaria' }, { id: 'serralharia', nome: 'Serralharia' }, { id: 'vidro', nome: 'Vidro' }, { id: 'instalacoes', nome: 'Instalações' },
]

/** W/(m·K) e página do Guia SCE. */
const CONDUTIBILIDADES: Record<string, [valor: number, pagina: number]> = {
  cortica: [0.045, 17], 'reboco-armado': [1.8, 17], ceramico: [1.3, 17], reboco: [1.3, 21], argamassa: [1.3, 21], 'betao-armado': [2, 21], xps: [0.037, 21], betonilha: [1.3, 25],
}
/** W/(m·K) e página do catálogo espanhol, para o que o Guia SCE não traz. A brita e a areia ficam de fora: lá só há o valor do solo compacto. Com intervalo, conta o valor mais alto, que isola menos; o terceiro número é o mais baixo. */
const CONDUTIBILIDADES_CTE: Record<string, [valor: number, pagina: number, desde?: number]> = {
  'betao-limpeza': [2, 5, 1.65], 'betao-leve': [1.35, 5, 1.15], 'aco-estrutural': [50, 3], 'madeira-lamelada': [0.15, 4], 'bloco-betao': [1.18, 7], 'bloco-leve': [0.45, 7],
  eps: [0.039, 9, 0.029], pir: [0.03, 9, 0.027], 'la-mineral': [0.05, 9, 0.031], 'fibra-madeira': [0.07, 4],
  'barreira-vapor': [0.33, 10], 'membrana-betuminosa': [0.23, 11], 'membrana-pvc': [0.17, 10], 'gesso-cartonado': [0.25, 8], telha: [1, 12],
  madeira: [0.15, 4], contraplacado: [0.15, 4], osb: [0.13, 4], mdf: [0.2, 4, 0.18],
  aco: [50, 3], aluminio: [230, 3], zinco: [110, 3], 'aco-inox': [17, 3], poliamida: [0.3, 10], pvc: [0.17, 10], epdm: [0.25, 11], vidro: [1, 13], silicone: [0.5, 11],
}
/** μ, página do catálogo espanhol e, quando há intervalo, o valor mais alto. */
const DIFUSAO: Record<string, [valor: number, pagina: number, ate?: number]> = {
  brita: [50, 2], areia: [50, 2], 'betao-armado': [80, 5], 'betao-limpeza': [70, 5, 80], 'betao-leve': [60, 5], 'aco-estrutural': [Infinity, 3], 'madeira-lamelada': [20, 4], clt: [20, 4, 110],
  tijolo: [10, 14], 'tijolo-macico': [10, 14], 'bloco-betao': [10, 16], 'bloco-leve': [6, 16], argamassa: [10, 7],
  cortica: [5, 5], xps: [100, 9, 220], eps: [20, 9, 100], pir: [60, 9, 150], 'la-mineral': [1, 9], 'fibra-madeira': [2, 4, 6],
  'membrana-betuminosa': [50000, 11], 'membrana-pvc': [50000, 10], 'barreira-vapor': [100000, 10],
  'reboco-armado': [10, 7], reboco: [10, 7], 'gesso-cartonado': [4, 8], betonilha: [10, 7], ceramico: [30, 12], telha: [30, 12],
  madeira: [20, 4, 50], contraplacado: [70, 4, 110], osb: [30, 4], mdf: [20, 4],
  aco: [Infinity, 3], aluminio: [Infinity, 3], zinco: [Infinity, 3], 'aco-inox': [Infinity, 3], poliamida: [50000, 10], pvc: [50000, 10], epdm: [6000, 11], vidro: [Infinity, 13], silicone: [5000, 11],
}
const comPagina = (id: string): Pick<Material['propriedades'], 'condutibilidade' | 'difusao'> => {
  const l = CONDUTIBILIDADES[id], c = CONDUTIBILIDADES_CTE[id], d = DIFUSAO[id]
  return {
    ...(l ? { condutibilidade: { valor: l[0], fonte: GUIA(l[1]), revisao: REVISAO } } : c ? { condutibilidade: { valor: c[0], fonte: CTE_MATERIAIS(c[1]) + (c[2] ? INTERVALO(c[2], c[0]) : ''), revisao: REVISAO_CARBONO } } : {}),
    ...(d ? { difusao: { valor: d[0], fonte: CTE_MATERIAIS(d[1]), revisao: REVISAO_CARBONO, ...(d[2] ? { ate: d[2] } : {}) } } : {}),
  }
}
/** Paredes inteiras de tijolo maciço, com as juntas: mm e m²·K/W (catálogo espanhol, p. 14). */
const MACICO: [espessura: number, valor: number][] = [[115, 0.12], [130, 0.12], [240, 0.17], [280, 0.17]]
/** mm, m²·K/W e página do Guia SCE. */
const RESISTENCIAS: Record<string, [espessura: number, valor: number, pagina: number][]> = { tijolo: [[110, 0.27, 22], [150, 0.39, 21]], 'bloco-leve': [[200, 0.49, 17]] }

const doRegisto = (id: string): { massaVolumica?: Propriedade; carbono?: Carbono } => {
  const r = REGISTOS[id]
  if (!r) return {}
  const { fossil, por, biogenico, massaVolumica, espessura, ate } = r
  const fonte = fonteRegisto(r)
  return { ...(massaVolumica ? { massaVolumica: { valor: massaVolumica, fonte, revisao: REVISAO_CARBONO } } : {}), carbono: { valor: fossil, fonte, revisao: REVISAO_CARBONO, por, biogenico, ...(massaVolumica ? { massaVolumica } : {}), ...(espessura ? { espessura } : {}), ate } }
}

type Linha = [id: string, nome: string, cor: string, trama: NomeTrama, contorno?: number]
const grupo = (arte: string, linhas: Linha[]): Material[] =>
  linhas.map(([id, nome, cor, trama, contorno = 0.2]) => ({
    id, nome, arte, cor, trama, contorno,
    propriedades: { ...comPagina(id), ...doRegisto(id) },
    ...(RESISTENCIAS[id] ? { resistencias: RESISTENCIAS[id].map(([espessura, valor, p]) => ({ espessura, valor, fonte: GUIA(p), revisao: REVISAO })) } : {}),
    ...(id === 'tijolo-macico' ? { resistencias: MACICO.map(([espessura, valor]) => ({ espessura, valor, fonte: CTE_MATERIAIS(14), revisao: REVISAO_CARBONO })) } : {}),
  }))

export const materiais: Material[] = [
  ...grupo('terreno', [
    ['terreno', 'Terreno natural', '#cbb89a', 'terreno'], ['aterro', 'Aterro compactado', '#d6c7ab', 'pontos-grossos'],
    ['brita', 'Brita', '#d2d2cc', 'brita'], ['areia', 'Areia', '#eadfbd', 'pontos-finos'],
    ['terra-vegetal', 'Terra vegetal', '#a9977c', 'pontos-grossos'],
  ]),
  ...grupo('estruturas', [
    ['betao-armado', 'Betão armado', '#c3c9c8', 'betao-armado', 0.4], ['betao-limpeza', 'Betão de limpeza', '#d5d8d4', 'brita'],
    ['betao-leve', 'Betão leve', '#dcdfdb', 'pontos-grossos'], ['aco-estrutural', 'Aço estrutural', '#8fa3b0', 'metal', 0.4],
    ['madeira-lamelada', 'Madeira lamelada colada', '#d8b07a', 'fibras', 0.4], ['clt', 'Madeira lamelada cruzada (CLT)', '#e0be8e', 'fibras', 0.4],
  ]),
  ...grupo('alvenarias', [
    ['tijolo', 'Tijolo cerâmico furado', '#e6b8a4', 'diagonal', 0.4], ['tijolo-macico', 'Tijolo cerâmico maciço', '#d99a80', 'diagonal-densa', 0.4],
    ['bloco-betao', 'Bloco de betão', '#cfd3d2', 'diagonal', 0.4], ['bloco-leve', 'Bloco de betão leve', '#dfe0d8', 'diagonal-larga', 0.4],
    ['bloco-canhamo', 'Bloco de cânhamo', '#d3cda6', 'pontos-grossos', 0.4],
    ['pedra', 'Alvenaria de pedra', '#c9c1b2', 'pedra', 0.4], ['argamassa', 'Argamassa de assentamento', '#dedacf', 'pontos-finos'],
  ]),
  ...grupo('isolamentos', [
    ['cortica', 'Aglomerado de cortiça expandida', '#d9b98c', 'cruzada'], ['xps', 'XPS (poliestireno extrudido)', '#cfe0ea', 'cruzada'],
    ['eps', 'EPS (poliestireno expandido)', '#eef1f2', 'cruzada-larga'], ['pir', 'PIR (poliisocianurato)', '#efe3b4', 'cruzada'],
    ['la-mineral', 'Lã mineral', '#eadf9f', 'la'], ['fibra-madeira', 'Fibra de madeira', '#d9c39b', 'la'],
    ['banda-resiliente', 'Banda resiliente', '#8b9aa3', 'cheio'],
  ]),
  ...grupo('impermeabilizacao', [
    ['membrana-betuminosa', 'Membrana betuminosa', '#3a4043', 'cheio'], ['membrana-pvc', 'Membrana de PVC', '#69757b', 'cheio'],
    ['barreira-vapor', 'Barreira de vapor', '#4a6b8a', 'cheio'], ['geotextil', 'Geotêxtil', '#a9b3a5', 'cheio'],
    ['membrana-drenante', 'Membrana drenante', '#55646b', 'cheio'],
  ]),
  ...grupo('revestimentos', [
    ['reboco-armado', 'Reboco armado sobre isolamento', '#e9e4d8', 'pontos-finos'], ['reboco', 'Reboco interior', '#efebe1', 'pontos-finos'],
    ['gesso-cartonado', 'Gesso cartonado', '#ecebe6', 'pontos-finos'], ['betonilha', 'Betonilha', '#d8d6cd', 'pontos-medios'],
    ['ceramico', 'Ladrilho cerâmico', '#dcae93', 'diagonal-densa'], ['cimento-cola', 'Cimento-cola', '#c9c8c2', 'pontos-finos'],
    ['pedra-natural', 'Pedra natural', '#d9d6cf', 'diagonal-larga'], ['fibrocimento', 'Placa de fibrocimento', '#bfc4c2', 'pontos-finos'],
    ['telha', 'Telha cerâmica', '#cf8566', 'diagonal-densa'],
  ]),
  ...grupo('carpintaria', [
    ['madeira', 'Madeira maciça', '#d3a468', 'fibras'], ['contraplacado', 'Contraplacado', '#dcb887', 'fibras'],
    ['osb', 'OSB', '#d9b77c', 'fibras'], ['mdf', 'MDF', '#c9a883', 'pontos-finos'],
  ]),
  ...grupo('serralharia', [
    ['aco', 'Aço', '#9fb0ba', 'metal'], ['aluminio', 'Alumínio', '#c5ced3', 'metal'], ['zinco', 'Zinco', '#93a0a6', 'cheio'], ['aco-inox', 'Aço inoxidável', '#b7c4ca', 'metal'],
    ['poliamida', 'Poliamida (corte térmico)', '#4f565a', 'cheio'], ['pvc', 'PVC rígido (caixilho)', '#e4e8e9', 'vazio'], ['epdm', 'Vedante de EPDM', '#2f3437', 'cheio'],
  ]),
  ...grupo('vidro', [['vidro', 'Vidro', '#cfe8ea', 'vidro'], ['silicone', 'Silicone', '#7c8a8f', 'cheio']]),
  ...grupo('instalacoes', [['tubo-pvc', 'Tubo de PVC', '#c4cbd0', 'vazio'], ['tubo-multicamada', 'Tubo multicamada', '#dfe5e8', 'vazio']]),
]
const porId = new Map(materiais.map((m) => [m.id, m]))
/** Procura primeiro nos materiais próprios do documento e depois nos genéricos. */
export const material = (id: string, proprios: Material[]): Material =>
  proprios.find((m) => m.id === id) ?? porId.get(id) ?? { id, nome: id, arte: '', cor: '#ffffff', trama: 'vazio', contorno: 0.2, propriedades: {} }

export const simplificar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
