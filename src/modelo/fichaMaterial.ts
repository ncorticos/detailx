// Ficha de um material próprio: leitura validada, e formulário com valores que só entram com fonte e data.
import { PROPRIEDADES, UNIDADES, UNIDADES_CARBONO, type Carbono, type Difusao, type Material, type NomePropriedade, type Propriedade, type Resistencia, type Unidade } from './materiais'
import { formatarValor, lerMedida, lerNumero } from './numeros'
import { novoId } from './tipos'
import { NOMES_TRAMAS } from './tramas'
import { cor, falhar, id, lista, medida, numero, objeto, semRepetir, texto, um, type Dados } from './validar'

const PREFIXO = 'meu-'
export const eProprio = (materialId: string) => materialId.startsWith(PREFIXO)
export const novoIdMaterial = () => PREFIXO + novoId()

const dataValida = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s)
const cheio = (v: unknown, onde: string) => texto(v, onde).trim() || falhar(onde)

function comFonte(q: Dados, onde: string): Propriedade {
  const revisao = texto(q.revisao, `${onde}.revisao`)
  if (!dataValida(revisao)) falhar(`${onde}.revisao`)
  return { valor: medida(q.valor, `${onde}.valor`), fonte: cheio(q.fonte, `${onde}.fonte`), revisao }
}

/** Um material impermeável tem μ infinito, que o JSON só sabe guardar como `null`. */
function lerDifusao(q: Dados, onde: string): Difusao {
  if (q.valor === null || q.valor === Infinity) return { ...comFonte({ ...q, valor: 1 }, onde), valor: Infinity }
  const d = comFonte(q, onde), ate = q.ate === undefined ? undefined : medida(q.ate, `${onde}.ate`)
  if (ate !== undefined && ate < d.valor) falhar(`${onde}.ate`)
  return { ...d, ...(ate === undefined ? {} : { ate }) }
}
const anoValido = (n: number) => Number.isInteger(n) && n >= 1990 && n <= 2100
/** Os materiais guardados antes de haver unidade no fator eram todos por kg. */
function lerCarbono(q: Dados, onde: string): Carbono {
  const c = comFonte(q, onde), opcional = (n: 'massaVolumica' | 'espessura') => (q[n] === undefined ? {} : { [n]: medida(q[n], `${onde}.${n}`) })
  const ate = q.ate === undefined ? undefined : numero(q.ate, `${onde}.ate`)
  if (ate !== undefined && !anoValido(ate)) falhar(`${onde}.ate`)
  return { ...c, por: q.por === undefined ? 'kg' : um(q.por, UNIDADES_CARBONO, `${onde}.por`), ...(q.biogenico === undefined ? {} : { biogenico: numero(q.biogenico, `${onde}.biogenico`) }), ...opcional('massaVolumica'), ...opcional('espessura'), ...(ate === undefined ? {} : { ate }) }
}

/** Lê um material próprio. Os campos saem sempre pela mesma ordem, para se poderem comparar fichas. */
export function lerMaterial(v: unknown, onde: string): Material {
  const m = objeto(v, onde), em = (c: string) => `${onde}.${c}`
  const chave = id(m.id, em('id'))
  if (!eProprio(chave)) falhar(em('id'))
  const contorno = medida(m.contorno, em('contorno'))
  if (contorno > 2) falhar(em('contorno'))
  const opcional = (c: 'fabricante' | 'referencia') => { const s = m[c] === undefined ? '' : texto(m[c], em(c)).trim(); return s ? { [c]: s } : {} }
  const p = objeto(m.propriedades, em('propriedades'))
  const propriedades: Material['propriedades'] = {}
  for (const nome of PROPRIEDADES) {
    if (p[nome] === undefined) continue
    const q = objeto(p[nome], em(nome))
    if (nome === 'carbono') propriedades.carbono = lerCarbono(q, em(nome))
    else if (nome === 'difusao') propriedades.difusao = lerDifusao(q, em(nome))
    else propriedades[nome] = comFonte(q, em(nome))
  }
  const resistencias = (m.resistencias === undefined ? [] : lista(m.resistencias, em('resistencias'))).map((r, i): Resistencia => {
    const o = em(`resistencias[${i}]`), q = objeto(r, o)
    return { espessura: medida(q.espessura, `${o}.espessura`), ...comFonte(q, o) }
  }).sort((a, b) => a.espessura - b.espessura)
  semRepetir(resistencias.map((r) => String(r.espessura)), em('resistencias'))
  const espessuras = m.espessuras === undefined ? [] : [...new Set(lista(m.espessuras, em('espessuras')).map((e) => medida(e, em('espessuras'))))].sort((a, b) => a - b)
  return {
    id: chave, nome: cheio(m.nome, em('nome')), arte: texto(m.arte, em('arte')), cor: cor(m.cor, em('cor')), trama: um(m.trama, NOMES_TRAMAS, em('trama')), contorno,
    ...opcional('fabricante'), ...opcional('referencia'),
    ...(m.unidade === undefined ? {} : { unidade: um(m.unidade, UNIDADES, em('unidade')) }),
    ...(espessuras.length ? { espessuras } : {}), propriedades, ...(resistencias.length ? { resistencias } : {}),
  }
}
export const mesmaFicha = (a: Material, b: Material) => JSON.stringify(a) === JSON.stringify(b)

export interface CamposPropriedade { valor: string; fonte: string; revisao: string }
export interface CamposCarbono extends CamposPropriedade { por: Carbono['por']; biogenico: string; massaVolumica: string; espessura: string; ate: string }
export interface CamposResistencia extends CamposPropriedade { espessura: string }
export interface Formulario {
  nome: string; fabricante: string; referencia: string; espessuras: string; unidade: Unidade | ''
  propriedades: Record<Exclude<NomePropriedade, 'carbono'>, CamposPropriedade> & { carbono: CamposCarbono }
  /** Uma linha por espessura; as que ficarem em branco não contam. */
  resistencias: CamposResistencia[]
}
export type ErroForm = 'nome' | 'espessuras' | 'valor' | 'fonte' | 'data' | 'futura' | 'espessura' | 'repetida' | 'biogenico' | 'ano'
/** `campo` é o nome do campo a corrigir, para lhe dar o foco. */
export type LeituraForm = { material: Material } | { erro: ErroForm; campo: string }

const escrito = (n: number | undefined) => (n === undefined ? '' : formatarValor(n))
const campos = (p: Propriedade | undefined): CamposPropriedade => ({ valor: escrito(p?.valor), fonte: p?.fonte ?? '', revisao: p?.revisao ?? '' })
const camposCarbono = (c: Carbono | undefined): CamposCarbono => ({ ...campos(c), por: c?.por ?? 'kg', biogenico: escrito(c?.biogenico), massaVolumica: escrito(c?.massaVolumica), espessura: escrito(c?.espessura), ate: escrito(c?.ate) })
export const formularioDe = (m: Material): Formulario => ({
  nome: m.nome, fabricante: m.fabricante ?? '', referencia: m.referencia ?? '', espessuras: (m.espessuras ?? []).map(formatarValor).join(' '), unidade: m.unidade ?? '',
  propriedades: { condutibilidade: campos(m.propriedades.condutibilidade), difusao: campos(m.propriedades.difusao), massaVolumica: campos(m.propriedades.massaVolumica), carbono: camposCarbono(m.propriedades.carbono) },
  resistencias: (m.resistencias ?? []).map((r) => ({ espessura: formatarValor(r.espessura), valor: formatarValor(r.valor), fonte: r.fonte, revisao: r.revisao })),
})

/** Medidas separadas por espaços; a vírgula é decimal. Null se alguma não se perceber. */
export function lerEspessuras(s: string): number[] | null {
  const partes = s.split(/[;\s]+|,\s+/).map((p) => p.replace(/,$/, '')).filter(Boolean)
  const n = partes.map((p) => {
    const v = lerMedida(p)
    // «40,60» é quase de certeza uma lista mal separada, não 40,60 mm
    return v !== null && v >= 5 && /,\d{2}/.test(p) ? null : v
  })
  return n.includes(null) ? null : (n as number[])
}

/** `aparencia` dá id, arte, cor, trama e contorno. `hoje` em aaaa-mm-dd. */
export function lerFormulario(f: Formulario, aparencia: Pick<Material, 'id' | 'arte' | 'cor' | 'trama' | 'contorno'>, hoje: string): LeituraForm {
  if (!f.nome.trim()) return { erro: 'nome', campo: 'nome' }
  const espessuras = lerEspessuras(f.espessuras)
  if (!espessuras) return { erro: 'espessuras', campo: 'espessuras' }
  const propriedades: Material['propriedades'] = {}
  /** Null se estiver em branco. */
  const ler = (n: string, p: CamposPropriedade): Propriedade | { erro: ErroForm; campo: string } | null => {
    const fonte = p.fonte.trim(), valor = n === 'difusao' && /^(∞|infinito)$/i.test(p.valor.trim()) ? Infinity : lerMedida(p.valor)
    if (!p.valor.trim() && !fonte && !p.revisao) return null
    if (valor === null) return { erro: 'valor', campo: `${n}.valor` }
    if (!fonte) return { erro: 'fonte', campo: `${n}.fonte` }
    if (!dataValida(p.revisao)) return { erro: 'data', campo: `${n}.revisao` }
    if (p.revisao > hoje) return { erro: 'futura', campo: `${n}.revisao` }
    return { valor, fonte, revisao: p.revisao }
  }
  for (const n of PROPRIEDADES) {
    const p = ler(n, f.propriedades[n])
    if (p && 'erro' in p) return p
    if (n !== 'carbono') { if (p) propriedades[n] = p; continue }
    const c = f.propriedades.carbono, extras = [c.biogenico, c.massaVolumica, c.espessura, c.ate].map((s) => s.trim())
    if (!p) { if (extras.some(Boolean)) return { erro: 'valor', campo: 'carbono.valor' }; continue }
    const [biogenico, massaVolumica, espessura, ate] = extras.map((s, i) => (s ? (i === 0 || i === 3 ? lerNumero(s) : lerMedida(s)) : undefined))
    if (biogenico === null) return { erro: 'biogenico', campo: 'carbono.biogenico' }
    if (massaVolumica === null) return { erro: 'valor', campo: 'carbono.massaVolumica' }
    if (c.por === 'm²' && espessura === null) return { erro: 'valor', campo: 'carbono.espessura' }
    if (ate === null || (ate !== undefined && !anoValido(ate))) return { erro: 'ano', campo: 'carbono.ate' }
    // A espessura só faz sentido num fator por m²
    propriedades.carbono = { ...p, por: c.por, biogenico, massaVolumica, espessura: c.por === 'm²' ? espessura ?? undefined : undefined, ate }
  }
  const resistencias: Resistencia[] = []
  for (const [i, r] of f.resistencias.entries()) {
    const n = `resistencias.${i}`, p = ler(n, r)
    // Uma espessura sozinha não diz nada: a linha conta como em branco
    if (!p) continue
    if ('erro' in p) return p
    const espessura = lerMedida(r.espessura)
    if (espessura === null) return { erro: 'espessura', campo: `${n}.espessura` }
    if (resistencias.some((x) => x.espessura === espessura)) return { erro: 'repetida', campo: `${n}.espessura` }
    resistencias.push({ espessura, ...p })
  }
  const { id: chave, arte, cor: tom, trama, contorno } = aparencia
  return { material: lerMaterial({ id: chave, arte, cor: tom, trama, contorno, nome: f.nome, fabricante: f.fabricante, referencia: f.referencia, espessuras, unidade: f.unidade || undefined, propriedades, resistencias }, 'material') }
}
