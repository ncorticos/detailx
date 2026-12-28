// Fontes citadas nos dados e a ligação de cada uma.
import { ligacaoRegisto, registoCitado } from './registosCarbono'

/** Dia em que os valores genéricos foram confirmados na fonte. */
export const REVISAO = '2026-12-27'
export const REVISAO_CARBONO = '2026-12-28'
export const GUIA = (pagina: number) => `Guia SCE, Parâmetros de Cálculo, p. ${pagina}, que cita o ITE 50 do LNEC`
export const MANUAL = 'Manual SCE, p. 48 a 50 (EN ISO 6946)'
export const CTE_HR = 'CTE DB-HR, Espanha, p. HR A-8, expressões A.15 e A.16'
export const CTE_MATERIAIS = (pagina: number) => `Catálogo de Elementos Constructivos do CTE, Espanha, «Materiales y productos», p. ${pagina}`
/** A fonte dá um intervalo: a citação diz qual, e que conta o valor mais alto. */
export const INTERVALO = (de: number, a: number) => ` (de ${String(de).replace('.', ',')} a ${String(a).replace('.', ',')}: conta o mais alto)`
export const CTE_CONDENSACOES = 'CTE, DA DB-HE/2, Espanha, p. 3 a 10 (baseado na EN ISO 13788)'
export const ERA5 = 'ERA5-Land (Copernicus), médias de 2015 a 2024, lidas em open-meteo.com'
const LIGACOES: [inicio: string, url: string][] = [
  ['Guia SCE, Parâmetros de Cálculo', 'https://www.sce.pt/wp-content/uploads/2020/04/3.0-Guia-SCE-Par%C3%A2metros-de-C%C3%A1lculo_V1.pdf'],
  ['CTE DB-HR', 'https://www.codigotecnico.org/pdf/Documentos/HR/DBHR.pdf'],
  ['Catálogo de Elementos Constructivos do CTE', 'https://www.codigotecnico.org/pdf/Programas/CEC/CAT-EC-v06.3_marzo_10.pdf'],
  ['CTE, DA DB-HE/2', 'https://www.codigotecnico.org/pdf/Documentos/HE/DA-DB-HE-2_-_Condensaciones.pdf'],
  ['ERA5-Land', 'https://open-meteo.com/en/docs/historical-weather-api'],
  ['Manual SCE', 'https://www.sce.pt/wp-content/uploads/2021/07/Manual-SCE.pdf'],
]
/** Endereço de uma fonte conhecida, ou o que o próprio texto trouxer. */
export function ligacaoDe(fonte: string): string | null {
  const r = registoCitado(fonte)
  return r ? ligacaoRegisto(r) : LIGACOES.find(([i]) => fonte.startsWith(i))?.[1] ?? /https?:\/\/[^\s,;)»"]+/.exec(fonte)?.[0] ?? null
}
