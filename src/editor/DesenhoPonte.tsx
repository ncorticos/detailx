// Zona da ponte térmica e setas do calor por cima do desenho. Só se vê: não se seleciona nem se guarda.
import { useMemo } from 'react'
import { formasPonte, formasTemperaturas, type PonteDesenhada } from '../modelo/ponteTermica'
import type { Psi2D } from '../modelo/psi'
import type { Ponto } from '../modelo/tipos'

const pontos = (l: Ponto[]) => l.map((v) => `${v.x},${-v.y}`).join(' ')

export function DesenhoPonte({ p, escala, temperaturas }: { p: PonteDesenhada; escala: number; temperaturas?: Psi2D }) {
  const formas = useMemo(() => [...formasPonte(p, escala), ...(temperaturas ? formasTemperaturas(temperaturas, escala) : [])], [p, escala, temperaturas])
  return (
    <g pointerEvents="none" className="marca-ponte">
      <polygon points={pontos(p.zona)} fill={formas[0].cor} fillOpacity={0.09} />
      {formas.map((f, i) => (f.t === 'area' ? <polygon key={i} points={pontos(f.poligono)} fill={f.cor} />
        : f.t === 'tracos' && <path key={i} d={f.segmentos.map(([a, b, c, d]) => `M${a} ${-b}L${c} ${-d}`).join('')} stroke={f.cor} strokeWidth={f.espessura} fill="none" />))}
    </g>
  )
}
