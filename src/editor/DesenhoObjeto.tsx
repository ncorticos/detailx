// Desenha um objeto do documento em SVG, em milímetros do modelo (y invertido para o ecrã).
import { memo } from 'react'
import { pontosRotura } from '../modelo/geometria'
import { material, type Material } from '../modelo/materiais'
import { pecasDe, TRACO_FOLHA, tracosFolha } from '../modelo/pecas'
import type { Escala, Etiqueta, Objeto } from '../modelo/tipos'
import type { Segmento } from '../modelo/tramas'
import { CotaSimples, CotasElemento } from './DesenhoCotas'
import { DesenhoTrama } from './DesenhoTrama'

interface Props {
  o: Objeto; cor: string; escala: Escala; proprios: Material[]
  /** Contornos das peças retangulares, já sem juntas entre peças do mesmo material. */
  contornos?: Map<string, Segmento[]>
  /** Número da etiqueta na legenda. */
  numero?: number
}
export const RAIO_ETIQUETA = 2.2

export const DesenhoObjeto = memo(function DesenhoObjeto({ o, cor, escala: p, proprios, contornos, numero }: Props) {
  const traco = { stroke: cor, strokeWidth: 0.25 * p, fill: 'none', strokeLinejoin: 'round' as const }
  // Faixa invisível de 10 px para se acertar em linhas finas
  const alvo = { stroke: 'transparent', strokeWidth: 10, fill: 'none', vectorEffect: 'non-scaling-stroke' as const }
  return <g data-id={o.id} style={{ color: cor }} fill={cor}>{conteudo()}</g>

  function pecas() {
    const lista = pecasDe(o).map((q) => ({ q, m: material(q.materialId, proprios) }))
    return (
      <>
        {lista.map(({ q, m }) => (
          <g key={q.chave}>
            <polygon points={q.poligono.map((v) => `${v.x},${-v.y}`).join(' ')} fill={m.cor} />
            <DesenhoTrama nome={m.trama} poligono={q.poligono} escala={p} eixo={q.eixo} />
          </g>
        ))}
        {lista.filter(({ q }) => q.ret).sort((a, b) => a.m.contorno - b.m.contorno).map(({ q, m }) => {
          const { x, y, l, a } = q.ret!
          const segmentos: Segmento[] = contornos?.get(q.chave) ?? [[x, y, x + l, y], [x + l, y, x + l, y + a], [x, y + a, x + l, y + a], [x, y, x, y + a]]
          const folha = tracosFolha(q, p)
          return <path key={q.chave} d={(folha ?? segmentos).map(([a1, b1, a2, b2]) => `M${a1} ${-b1}L${a2} ${-b2}`).join('')} stroke={folha ? m.cor : cor} strokeWidth={(folha ? TRACO_FOLHA : m.contorno) * p} strokeLinecap={folha ? 'butt' : 'square'} fill="none" />
        })}
      </>
    )
  }

  function conteudo() {
    switch (o.tipo) {
      case 'linha': {
        const l = { x1: o.a.x, y1: -o.a.y, x2: o.b.x, y2: -o.b.y }
        return <><line {...l} {...traco} /><line {...l} {...alvo} /></>
      }
      case 'rotura': {
        const d = 'M' + pontosRotura(o, p).map((q) => `${q.x} ${-q.y}`).join('L')
        return <><path d={d} {...traco} /><path d={d} {...alvo} /></>
      }
      case 'polilinha': {
        const d = 'M' + o.pontos.map((q) => `${q.x} ${-q.y}`).join('L') + (o.fechada ? 'Z' : '')
        return <>{pecas()}<path d={d} {...traco} /><path d={d} {...alvo} /></>
      }
      case 'retangulo': {
        const r = { x: o.x, y: -(o.y + o.altura), width: o.largura, height: o.altura }
        return <>{o.materialId ? pecas() : <rect {...r} {...traco} strokeLinejoin="miter" />}<rect {...r} {...alvo} /></>
      }
      case 'circulo': {
        const c = { cx: o.centro.x, cy: -o.centro.y, r: o.raio }
        return <>{pecas()}<circle {...c} {...traco} /><circle {...c} {...alvo} /></>
      }
      case 'texto': return <text x={o.pos.x} y={-o.pos.y} fontSize={o.altura * p}>{o.conteudo}</text>
      case 'cota': return <CotaSimples c={o} escala={p} />
      case 'elemento': return <>{pecas()}{o.cotas && <CotasElemento e={o} escala={p} />}</>
      case 'etiqueta': return <DesenhoEtiqueta e={o} escala={p} numero={numero} />
    }
  }
})

function DesenhoEtiqueta({ e, escala: p, numero }: { e: Etiqueta; escala: Escala; numero?: number }) {
  const l = { x1: e.a.x, y1: -e.a.y, x2: e.b.x, y2: -e.b.y }
  return (
    <>
      <line {...l} stroke="currentColor" strokeWidth={0.15 * p} />
      <line {...l} stroke="transparent" strokeWidth={10} vectorEffect="non-scaling-stroke" />
      <circle cx={e.a.x} cy={-e.a.y} r={0.45 * p} />
      <circle cx={e.b.x} cy={-e.b.y} r={RAIO_ETIQUETA * p} fill="#fff" stroke="currentColor" strokeWidth={0.2 * p} />
      <text x={e.b.x} y={-e.b.y + 0.9 * p} fontSize={2.5 * p} fontWeight={600} textAnchor="middle">{numero ?? '?'}</text>
    </>
  )
}
