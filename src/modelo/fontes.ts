// Fontes citadas nos dados e a ligação de cada uma.
import { citar } from '../textos/soltos'
import { ligacaoRegisto, registoCitado } from './registosCarbono'

/** Dia em que os valores genéricos foram confirmados na fonte. */
export const REVISAO = '2026-12-27'
export const REVISAO_CARBONO = '2026-12-28'
export const GUIA = (pagina: number) => citar(`Guia SCE, Parâmetros de Cálculo, p. ${pagina}, que cita o ITE 50 do LNEC`)
/** Quadros de valores de cálculo do LNEC. A página é a do Anexo I. */
export const ITE50 = (quadro: string, pagina: string) => citar(`ITE 50 do LNEC (versão atualizada de 2006), quadro ${quadro}, p. ${pagina}`)
export const MANUAL = citar('Manual SCE, p. 48 a 50 (EN ISO 6946)')
export const MANUAL_VENTILADA = citar('Manual SCE, p. 48, 51 e 52 (EN ISO 6946)')
export const MANUAL_ZONAS = citar('Manual SCE, p. 32 a 34, tabelas 7 e 9, e anexo II, tabela 116')
export const PORTARIA_138I = citar('Portaria 138-I/2021, anexo I, 1.2')
export const PORTARIA_JANELAS = citar('Portaria 138-I/2021, anexo I, 2.2, tabela 6')
/** Janelas: o método é o da EN ISO 10077-1, com os valores do Manual SCE. */
export const MANUAL_UW = citar('Manual SCE, p. 69, equação 15 (EN ISO 10077-1)')
export const MANUAL_PSI = citar('Manual SCE, p. 71, tabela 42 (EN ISO 10077-1)')
export const MANUAL_VIDROS = citar('Manual SCE, p. 74 e 75, tabela 46')
export const MANUAL_HORIZONTAL = citar('Manual SCE, p. 48 e 74: muda a resistência superficial interior')
export const MANUAL_PROTECAO = citar('Manual SCE, p. 73, equação 17 e tabela 45')
export const PORTARIA_SOL = citar('Portaria 138-I/2021, anexo I, 2.2, alíneas g) a m), e tabela 8')
export const PORTARIA_SOL_CONTA = citar('Portaria 138-I/2021, anexo I, 2.2, alínea g)')
export const PORTARIA_SOL_ALINEA = (a: string) => citar(`Portaria 138-I/2021, anexo I, 2.2, alínea ${a})`)
export const MANUAL_G = citar('Manual SCE, p. 82, tabela 51')
export const MANUAL_GTOT = (opaca: boolean) => citar(`Manual SCE, p. 76 a 78, equações ${opaca ? '21 a 23' : '19 e 20'} e tabela 48`)
export const MANUAL_GI = citar('Manual SCE, p. 78 e 79, equações 24 e 25')
export const MANUAL_GV = citar('Manual SCE, p. 79 a 81, equações 26 a 30 e tabelas 49 e 50')
export const MANUAL_RECUO = citar('Manual SCE, p. 84: o contorno do vão')
export const MANUAL_FO = citar('Manual SCE, p. 86, tabela 55')
export const MANUAL_FF = citar('Manual SCE, p. 86 a 88, equação 34 e tabela 57')
export const MANUAL_VERAO = citar('Manual SCE, p. 32 a 35, tabelas 8 e 10')
export const MANUAL_MEDIA = citar('Manual SCE, p. 74, equação 18')
export const ISO_10077_PVC = citar('EN ISO 10077-1, edição de 2006, quadro D.1')
export const RRAE = citar('RRAE (DL 129/2002, redação do DL 96/2008)')
export const RT_SCIE = citar('RT-SCIE (Portaria 1532/2008, redação da Portaria 135/2020)')
export const CTE_HR = citar('CTE DB-HR, Espanha, p. HR A-8, expressões A.15 e A.16')
export const CTE_MATERIAIS = (pagina: number) => citar(`Catálogo de Elementos Constructivos do CTE, Espanha, «Materiales y productos», p. ${pagina}`)
/** Som dos passos: a expressão, a correção, o quadro de K e os ensaios das camadas elásticas. */
export const EN12354_LAJE = citar('EN 12354-2:2000, com a correção de D. Mateus e P. Santos, Universidade de Coimbra, 2008 (169 em vez de 164)')
export const EN12354_K = citar('EN 12354-2:2000, quadro citado numa dissertação da FEUP de 2016, p. 87')
export const CTE_FLUTUANTE = citar('Catálogo de Elementos Constructivos do CTE, Espanha, 4.5.1, solução S01')
export const ISEP_CORTICA = citar('N. Silva, relatório de estágio, ISEP, 2016, tabela 3.7, p. 52 (betonilha de 40 mm com tacos de pinho)')
export const CTE_CONDENSACOES = citar('CTE, DA DB-HE/2, Espanha, p. 3 a 10 (baseado na EN ISO 13788)')
export const ISO_13788 = citar('EN ISO 13788:2012, secções 4 e 6 e anexo A')
export const ERA5 = citar('ERA5-Land (Copernicus), médias de 2015 a 2024, lidas em open-meteo.com')
/** Chuva nas coberturas invertidas. O valor por defeito leu-se no projeto de 2015 da norma, porque o boletim não o traz. */
export const F4 = citar('EN ISO 6946:2017, anexo F.4')
export const B6 = citar('EN ISO 6946, quadro B.6 (lido no projeto de 2015)')
export const BBA_CHUVA = citar('BBA, Information Bulletin 4, 2020 (EN ISO 6946:2017, anexo F.4)')
export const ERA5_CHUVA = citar('ERA5 (Copernicus), médias de 2015 a 2024, lidas em open-meteo.com')
/** Fichas de fabricantes com venda em Portugal. */
export const PRECERAM = citar('Preceram, tijolo Térmico e Acústico, características da gama')
export const CANHAMOR = citar('Cânhamor, ficha técnica dos ECOblocos, maio de 2026')
export const MOODLAM = citar('Itecons, ETA 23/0367, painéis CLT Moodlam')
export const ARTEBEL = { 'bloco-termoacustico': citar('Artebel, declaração de desempenho do Bloco Termoacústico'), 'bloco-termico': citar('Artebel, declaração de desempenho do Bloco TérmicoproETICS') } as const
/** O fabricante declara o U da parede: a resistência do bloco é o que sobra sem as duas superfícies. */
export const DO_U = (u: number) => citar(`, U de ${String(u).replace('.', ',')} W/(m²·K), a que se tiraram as resistências superficiais (0,13 + 0,04)`)
const LIGACOES: [inicio: string, url: string][] = [
  ['Guia SCE, Parâmetros de Cálculo', 'https://www.sce.pt/wp-content/uploads/2020/04/3.0-Guia-SCE-Par%C3%A2metros-de-C%C3%A1lculo_V1.pdf'],
  ['CTE DB-HR', 'https://www.codigotecnico.org/pdf/Documentos/HR/DBHR.pdf'],
  ['Catálogo de Elementos Constructivos do CTE', 'https://www.codigotecnico.org/pdf/Programas/CEC/CAT-EC-v06.3_marzo_10.pdf'],
  ['CTE, DA DB-HE/2', 'https://www.codigotecnico.org/pdf/Documentos/HE/DA-DB-HE-2_-_Condensaciones.pdf'],
  ['EN ISO 13788:2012', 'https://www.iso.org/standard/51615.html'],
  ['ERA5-Land', 'https://open-meteo.com/en/docs/historical-weather-api'],
  ['ERA5 (Copernicus)', 'https://open-meteo.com/en/docs/historical-weather-api'],
  ['BBA, Information Bulletin 4', 'https://www.bbacerts.co.uk/wp-content/uploads/2020/11/Datasheet_Bulletin_No4i8_2020_Final.pdf'],
  ['EN ISO 6946', 'https://www.iso.org/standard/65708.html'],
  ['EN ISO 10077-1', 'https://archive.org/details/et.iso.10077.1.2006'],
  ['ITE 50 do LNEC', 'http://livraria.lnec.pt/fichs/i_ite50_23ed.pdf'],
  [PRECERAM, 'https://preceram.pt/termico-e-acustico/'],
  [CANHAMOR, 'https://www.canhamorhemp.com/ficha-tecnica-ecoblocos/'], [MOODLAM, 'https://itecons.uc.pt/attachments/1135'],
  [ARTEBEL['bloco-termoacustico'], 'https://www.artebel.pt/storage/uploads/base/ficheiros/declaracao_desempenho_bloco_termoacustico.pdf'], [ARTEBEL['bloco-termico'], 'https://www.artebel.pt/storage/uploads/base/ficheiros/declaracao_desempenho_bloco_termoproetics.pdf'],
  ['Manual SCE', 'https://www.sce.pt/wp-content/uploads/2024/02/Manual-SCE-05022023.pdf'],
  ['Portaria 138-I/2021', 'https://files.diariodarepublica.pt/1s/2021/07/12602/0001200053.pdf'],
  [EN12354_LAJE, 'https://www.sea-acustica.es/archivo/publicaciones/Coimbra08_id114.pdf'], [EN12354_K, 'https://repositorio-aberto.up.pt/bitstream/10216/85449/2/144117.pdf'],
  ['RRAE', 'https://files.diariodarepublica.pt/1s/2008/06/11000/0335903372.pdf'],
  ['RT-SCIE', 'https://files.dre.pt/1s/2020/06/10700/0000200214.pdf'],
]
/** Endereço de uma fonte conhecida, ou o que o próprio texto trouxer. */
export function ligacaoDe(fonte: string): string | null {
  const r = registoCitado(fonte)
  return r ? ligacaoRegisto(r) : LIGACOES.find(([i]) => fonte.startsWith(i) || fonte.startsWith(citar(i)))?.[1] ?? /https?:\/\/[^\s,;)»"]+/.exec(fonte)?.[0] ?? null
}
