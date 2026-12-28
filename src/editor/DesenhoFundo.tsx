// Desenho de fundo no ecrã: um caminho por layer, com traço fino em qualquer zoom.
import { memo, useMemo } from 'react'
import { caminho, type Fundo } from '../modelo/fundo'

export const DesenhoFundo = memo(function DesenhoFundo({ f }: { f: Fundo }) {
  const { layers, tracos, textos } = f
  const caminhos = useMemo(() => layers.map((_, i) => caminho(tracos.filter((x) => x.layer === i))), [tracos, layers.length])
  return (
    <g className="fundo" opacity={f.intensidade / 100} transform={`translate(${f.dx} ${-f.dy})`} pointerEvents="none">
      {layers.map((l, i) => l.visivel && (
        <g key={l.nome}>
          <path d={caminhos[i]} vectorEffect="non-scaling-stroke" />
          {textos.filter((x) => x.layer === i).map((x, j) => <text key={j} transform={`translate(${x.x} ${-x.y}) rotate(${-x.rotacao})`} fontSize={x.altura / 0.72}>{x.texto}</text>)}
        </g>
      ))}
    </g>
  )
})
