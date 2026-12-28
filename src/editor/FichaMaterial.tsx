// Ficha de um material: dados comerciais e propriedades com fonte e data de revisão.
import { formatarValor } from '../modelo/numeros'
import { PROPRIEDADES, type Carbono, type Material, type NomePropriedade } from '../modelo/materiais'
import { t } from '../textos'

const x = t.biblioteca
export const UNIDADE_DE: Record<NomePropriedade, string> = { condutibilidade: 'W/(m·K)', difusao: '', massaVolumica: 'kg/m³', carbono: 'kg CO₂e' }
const data = (iso: string) => iso.split('-').reverse().join('/')

const deCarbono = (c: Carbono) => `${formatarValor(c.valor)} kg CO₂e/${c.por}${c.biogenico === undefined ? '' : `, ${x.biogenicoCurto} ${formatarValor(c.biogenico)}`}`

function Linha({ nome, valor, fonte }: { nome: string; valor?: string; fonte?: string }) {
  return <div><dt>{nome}</dt><dd>{valor ? <>{valor}{fonte && <small>{fonte}</small>}</> : <em>{t.materiais.porPreencher}</em>}</dd></div>
}
export function DadosMaterial({ m }: { m: Material }) {
  return (
    <>
      <dl>
        <Linha nome={x.fabricante} valor={m.fabricante} /><Linha nome={x.referencia} valor={m.referencia} />
        <Linha nome={x.unidade} valor={m.unidade} /><Linha nome={x.espessuras} valor={m.espessuras?.map(formatarValor).join(' · ')} />
      </dl>
      <h3>{t.materiais.propriedades}</h3>
      <dl>{PROPRIEDADES.map((n) => {
        const p = m.propriedades[n]
        return <Linha key={n} nome={t.materiais[n]} valor={p && (n === 'carbono' ? deCarbono(m.propriedades.carbono!) : `${formatarValor(p.valor)}${n === 'difusao' && m.propriedades.difusao!.ate ? ` ${x.a} ${formatarValor(m.propriedades.difusao!.ate)}` : ''} ${UNIDADE_DE[n]}`.trim())} fonte={p && `${p.fonte}, ${data(p.revisao)}`} />
      })}{m.resistencias?.map((r) => <Linha key={r.espessura} nome={`${t.relatorios.resistencia}, ${formatarValor(r.espessura)} mm`} valor={`${formatarValor(r.valor)} m²·K/W`} fonte={`${r.fonte}, ${data(r.revisao)}`} />)}</dl>
      <p className="nota">{x.nota}</p>
    </>
  )
}
