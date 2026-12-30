// Fatores genéricos de carbono incorporado, copiados da ÖKOBAUDAT (BMWSB, Alemanha), edição 2024-III, módulos A1 a A3.
// Dados gratuitos e sem restrições; a fonte tem de vir citada e os valores não se alteram (aqui, só com 4 algarismos).
import { citado, comVirgula } from '../textos/idioma'
import { solto } from '../textos/soltos'
export interface RegistoCarbono {
  nome: string; uuid: string; versao: string
  /** Unidade a que se refere o fator, em kg CO₂e. */
  por: 'kg' | 'm²' | 'm³'; fossil: number; biogenico: number
  /** Último ano de validade do registo. */
  ate: number
  /** kg/m³ do registo. */
  massaVolumica?: number
  /** Num fator por m², a única espessura a que se aplica, em mm. Sem ela, vale uma camada do produto. */
  espessura?: number
  nota?: string
}
export const EDICAO = 'ÖKOBAUDAT 2024-III'
export const REGISTOS: Record<string, RegistoCarbono> = {
  brita: { nome: "Schotter 16/32", uuid: 'f4461491-586a-4770-9a04-716565e58c24', versao: '20.26.070', por: 'kg', fossil: 0.008247, biogenico: -2.908e-05, ate: 2026, massaVolumica: 1400 },
  areia: { nome: "Sand 0/2", uuid: '286b0072-1001-4e5f-baa2-282230755243', versao: '20.26.070', por: 'kg', fossil: 0.002741, biogenico: -3.363e-05, ate: 2026, massaVolumica: 1350 },
  'betao-armado': { nome: "Transportbeton C25/30", uuid: 'a71e60a5-b64b-4715-ae8a-c8c8819149d2', versao: '20.26.070', por: 'm³', fossil: 221.8, biogenico: -0.3489, ate: 2026, massaVolumica: 2300, nota: solto('sem armaduras') },
  tijolo: { nome: "Mauerziegel (ungefüllt)", uuid: '30514538-fcb4-483b-b5d5-c108d2037536', versao: '00.04.000', por: 'm³', fossil: 112.8, biogenico: 0.18, ate: 2026, massaVolumica: 575 },
  'bloco-betao': { nome: "Beton-Mauersteine", uuid: '2cdcffc6-84e9-4238-b8af-beebabea9a2d', versao: '20.26.070', por: 'm³', fossil: 229.1, biogenico: -0.6538, ate: 2026, massaVolumica: 2000 },
  argamassa: { nome: "Zementmörtel", uuid: '96171066-34d9-4b33-b1e6-3af1ea11db61', versao: '20.26.070', por: 'm³', fossil: 314.9, biogenico: -0.6216, ate: 2026, massaVolumica: 2000 },
  'madeira-lamelada': { nome: "Brettschichtholz Nadelholz (generisch)", uuid: '86138863-3c1c-4345-9ae9-03ba28a5f9a7', versao: '20.26.070', por: 'm³', fossil: 240.3, biogenico: -822.4, ate: 2026, massaVolumica: 515.2 },
  cortica: { nome: "Expandierter Kork", uuid: 'fdbe82c6-7073-4f8c-a540-c37a6bf16cd6', versao: '20.26.070', por: 'm³', fossil: 40.98, biogenico: -126.5, ate: 2026, massaVolumica: 80 },
  xps: { nome: "Extrudierter Polystyrol Dämmstoff (XPS)", uuid: 'c4ddfdbc-ee2b-4dd5-a754-b317cf06470a', versao: '20.26.070', por: 'm³', fossil: 101.6, biogenico: 0.4301, ate: 2026, massaVolumica: 32 },
  eps: { nome: "EPS-Hartschaumdämmung", uuid: '121c71e8-0f4c-4529-b72e-331198d15f0f', versao: '20.26.070', por: 'm³', fossil: 86.4, biogenico: 0.4878, ate: 2026, massaVolumica: 25 },
  pir: { nome: "PIR Hartschaum", uuid: '355dbd58-78dc-45cc-be8a-43d66d117e15', versao: '20.26.070', por: 'm³', fossil: 99.01, biogenico: -0.5368, ate: 2026, massaVolumica: 30 },
  'la-mineral': { nome: "Mineralwolle (Fassaden-Dämmung)", uuid: '50d421e2-3a7b-4659-92a4-f20d6a52fcf0', versao: '20.26.070', por: 'm³', fossil: 66.45, biogenico: 0.4922, ate: 2026, massaVolumica: 46.25 },
  'fibra-madeira': { nome: "Holzfaserdämmplatte (Nassverfahren)", uuid: 'c91aa879-2826-4078-8bfa-baae349549cb', versao: '20.26.070', por: 'm³', fossil: 115.4, biogenico: -278.2, ate: 2026, massaVolumica: 160 },
  'membrana-betuminosa': { nome: "Bitumenbahnen G 200 S4", uuid: '27ccffb8-02ec-466d-b925-f6db91d4ef71', versao: '20.26.070', por: 'm²', fossil: 3.301, biogenico: 0.03031, ate: 2026, espessura: 4 },
  'membrana-pvc': { nome: "PVC-Dachbahnen", uuid: 'ab14e105-1768-4cd7-bcd2-3436c16fad16', versao: '20.26.070', por: 'm²', fossil: 6.193, biogenico: 0.01472, ate: 2026, nota: '1500 g/m²' },
  'barreira-vapor': { nome: "Dampfbremse PE", uuid: '6869f7c1-1b2b-4f30-afc9-823a0104f1d9', versao: '20.26.070', por: 'm²', fossil: 0.4596, biogenico: -0.009829, ate: 2026, nota: '200 g/m²' },
  geotextil: { nome: "PE/PP Vlies", uuid: '42d6f768-fb28-4105-ad21-078cc7af27a6', versao: '20.26.070', por: 'm²', fossil: 1.32, biogenico: 0.03131, ate: 2026, nota: '500 g/m²' },
  'membrana-drenante': { nome: "PE-Noppenfolie zur Abdichtung", uuid: '5f0bc680-a252-46d6-a47a-a4b5a05318bc', versao: '20.26.070', por: 'm²', fossil: 4.449, biogenico: 0.02113, ate: 2026, nota: '1200 g/m²' },
  reboco: { nome: "Kalkzement Putzmörtel", uuid: 'dca9f05c-036b-40e5-ae81-c957c2420fd8', versao: '20.26.070', por: 'm³', fossil: 354.4, biogenico: -9.648, ate: 2026, massaVolumica: 1800 },
  betonilha: { nome: "Zementestrich", uuid: '86d919ee-8f30-4ca4-9b7e-717aecba6ac0', versao: '20.26.070', por: 'kg', fossil: 0.1844, biogenico: 0.0005362, ate: 2026, massaVolumica: 2400 },
  'cimento-cola': { nome: "Fliesenkleber", uuid: '8a115164-6717-4aec-84b1-f79b0b1a947b', versao: '20.26.070', por: 'kg', fossil: 0.3623, biogenico: -0.004854, ate: 2026, massaVolumica: 1500 },
  'pedra-natural': { nome: "Natursteinplatte, hart, Fassade (30mm)", uuid: 'e2e9d29e-c775-4eef-af57-de8194db7524', versao: '20.26.070', por: 'm²', fossil: 29.71, biogenico: 0.07439, ate: 2026, espessura: 30 },
  fibrocimento: { nome: "Faserzementplatte (Fassade)", uuid: '161e1abd-fe38-45f6-8658-8bf4fa88eb7c', versao: '20.26.070', por: 'm²', fossil: 8.747, biogenico: -1.443, ate: 2026, espessura: 10 },
  madeira: { nome: "Nadelschnittholz - getrocknet (Durchschnitt DE)", uuid: '2bd4c91f-16e5-4e01-b8b5-0c01aac363ce', versao: '00.00.034', por: 'm³', fossil: 55.03, biogenico: -796.3, ate: 2028, massaVolumica: 484.51 },
  contraplacado: { nome: "Sperrholzplatte (generisch)", uuid: '24b673e5-b737-4fe9-ab51-ca68391ccdd3', versao: '20.26.070', por: 'm³', fossil: 139.9, biogenico: -857.8, ate: 2026, massaVolumica: 490.6 },
  aluminio: { nome: "Aluminiumblech", uuid: '143a4df2-563e-4ef9-b75b-90e1cf9f7ef9', versao: '20.26.070', por: 'kg', fossil: 10.73, biogenico: 0.04363, ate: 2026, massaVolumica: 2700 },
  aco: { nome: "Stahl warmgewalzte Bleche (2-20mm)", uuid: 'fb5aca98-636a-4dcb-b0dd-9ed09117486e', versao: '20.26.070', por: 'kg', fossil: 2.742, biogenico: 0.001129, ate: 2026, massaVolumica: 7850 },
  'aco-inox': { nome: "Edelstahlblech", uuid: 'deae7522-47b9-47a8-b9a3-176db7c250ae', versao: '20.26.070', por: 'kg', fossil: 3.653, biogenico: 0.001729, ate: 2026, massaVolumica: 7900 },
  silicone: { nome: "Silikon-Dichtmasse", uuid: 'c5a154b1-c5af-4c43-a1a8-51113f608131', versao: '20.26.070', por: 'kg', fossil: 9.43, biogenico: 0.1096, ate: 2026, massaVolumica: 1100 },
}
export const ligacaoRegisto = ({ uuid, versao }: RegistoCarbono) => `https://oekobaudat.de/OEKOBAU.DAT/datasetdetail/process.xhtml?uuid=${uuid}&version=${versao}&stock=OBD_2024_III`
const descrever = (r: RegistoCarbono) => [r.massaVolumica && `${comVirgula(String(r.massaVolumica))} kg/m³`, r.espessura && `${r.espessura} mm`, r.nota].filter(Boolean).join(', ')
export const fonteRegisto = (r: RegistoCarbono) => `${EDICAO}, ${citado(r.nome)}, ${descrever(r)}`
/** O registo citado num texto de fonte, também depois de copiado para um material próprio. */
export const registoCitado = (fonte: string) => (fonte.startsWith(EDICAO) ? Object.values(REGISTOS).find((r) => fonte.startsWith(`${EDICAO}, «${r.nome}»`) || fonte.startsWith(`${EDICAO}, “${r.nome}”`)) : undefined)
