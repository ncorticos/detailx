// Desenha a trama de uma peça: um traço para as linhas e um por tamanho de ponto.
import { memo, useMemo } from 'react'
import { gerarTrama, type NomeTrama } from '../modelo/tramas'
import type { Ponto } from '../modelo/tipos'

const n = (v: number) => Math.round(v * 100) / 100

export const DesenhoTrama = memo(function DesenhoTrama({ nome, poligono, escala, eixo }: { nome: NomeTrama; poligono: Ponto[]; escala: number; eixo: number }) {
  const { linhas, pontos } = useMemo(() => {
    const t = gerarTrama(nome, poligono, escala, eixo)
    const porRaio = new Map<number, string>()
    for (const p of t.pontos) porRaio.set(p.raio, (porRaio.get(p.raio) ?? '') + `M${n(p.x)} ${n(-p.y)}h0`)
    return { linhas: t.segmentos.map(([a, b, c, d]) => `M${n(a)} ${n(-b)}L${n(c)} ${n(-d)}`).join(''), pontos: [...porRaio] }
  }, [nome, poligono, escala, eixo])
  return (
    <g stroke="currentColor" fill="none" opacity={0.6} pointerEvents="none">
      {linhas && <path d={linhas} strokeWidth={0.12 * escala} />}
      {pontos.map(([raio, d]) => <path key={raio} d={d} strokeWidth={raio * 2} strokeLinecap="round" />)}
    </g>
  )
}, (a, b) => a.nome === b.nome && a.escala === b.escala && a.eixo === b.eixo && a.poligono.length === b.poligono.length
  && a.poligono.every((p, i) => p.x === b.poligono[i].x && p.y === b.poligono[i].y))

const QUADRO: Ponto[] = [{ x: 0, y: -22 }, { x: 34, y: -22 }, { x: 34, y: 0 }, { x: 0, y: 0 }]
export function Amostra({ cor, trama }: { cor: string; trama: NomeTrama }) {
  return (
    <svg className="amostra" width={34} height={22} viewBox="0 0 34 22" aria-hidden="true">
      <rect width={34} height={22} fill={cor} />
      <DesenhoTrama nome={trama} poligono={QUADRO} escala={3.6} eixo={0} />
    </svg>
  )
}
