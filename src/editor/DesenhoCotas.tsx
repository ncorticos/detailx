// Mostra as cotas em SVG; a geometria vem de modelo/cotas, a mesma do PDF e do DXF.
import { ALTURA_COTA, cotaSimples, cotasElemento, TRACO_COTA, type DesenhoCota } from '../modelo/cotas'
import type { Cota, Elemento, Escala } from '../modelo/tipos'

function Cotas({ d, escala: p }: { d: DesenhoCota; escala: Escala }) {
  return (
    <>
      <path d={d.segmentos.map(([a, b, c, e]) => `M${a} ${-b}L${c} ${-e}`).join('')} fill="none" stroke="currentColor" strokeWidth={TRACO_COTA * p} />
      {d.textos.map((n, i) => <text key={i} x={n.x} y={-n.y} fontSize={ALTURA_COTA * p} textAnchor={n.ancora === 'meio' ? 'middle' : 'start'}>{n.texto}</text>)}
    </>
  )
}
export const CotasElemento = ({ e, escala }: { e: Elemento; escala: Escala }) => <Cotas d={cotasElemento(e, escala)} escala={escala} />
export const CotaSimples = ({ c, escala }: { c: Cota; escala: Escala }) => <Cotas d={cotaSimples(c, escala)} escala={escala} />
