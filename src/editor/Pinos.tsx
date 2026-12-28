// Comentários presos ao desenho: quadrados com letra, à vista só no separador «Revisão».
import { useEditor } from '../estado/editor'
import { paraEcra, type Vista } from '../modelo/vista'

export function Pinos({ vista, clicavel }: { vista: Vista; clicavel: boolean }) {
  const { doc, revisao, comentario, pontoComentario } = useEditor()
  if (!revisao) return null
  const novo = pontoComentario && paraEcra(vista, pontoComentario)
  return (
    <g className="pinos" pointerEvents={clicavel ? undefined : 'none'}>
      {(doc.comentarios ?? []).map((c) => {
        const p = paraEcra(vista, c.ponto), l = Math.max(24, 12 + c.letra.length * 9)
        return (
          <g key={c.id} data-letra={c.letra} className={`${c.resolvido ? 'resolvido' : ''}${comentario === c.letra ? ' apontado' : ''}`} transform={`translate(${p.x} ${p.y})`}
            onPointerDown={(e) => { if (e.button) return; e.stopPropagation(); useEditor.setState({ comentario: c.letra }) }}>
            <rect x={-l / 2} y={-12} width={l} height={24} rx={4} /><text y={5} textAnchor="middle">{c.letra}</text>
          </g>
        )
      })}
      {novo && <g className="apontado" transform={`translate(${novo.x} ${novo.y})`} pointerEvents="none"><rect x={-12} y={-12} width={24} height={24} rx={4} /><text y={5} textAnchor="middle">+</text></g>}
    </g>
  )
}
