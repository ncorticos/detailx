// Réguas em mm e grelha de fundo.
import type { Grelha } from '../modelo/tipos'
import { passoRegua, type Vista } from '../modelo/vista'

export const REGUA = 22

export function FundoGrelha({ vista: v, grelha }: { vista: Vista; grelha: Grelha }) {
  // Se a grelha escolhida ficar demasiado apertada no ecrã, mostra-se um múltiplo legível
  const fino = Math.max(grelha, passoRegua(v.zoom, 5)) * v.zoom
  const forte = Math.max(grelha * 10, passoRegua(v.zoom, 5) * 10) * v.zoom
  const malha = (id: string, lado: number, cor: string) => (
    <pattern id={id} width={lado} height={lado} x={v.ox} y={v.oy} patternUnits="userSpaceOnUse">
      <path d={`M0 0H${lado}M0 0V${lado}`} stroke={cor} strokeWidth={1} fill="none" />
    </pattern>
  )
  return (
    <>
      <defs>{malha('grelha-fina', fino, '#edf1f2')}{malha('grelha-forte', forte, '#d3dcdf')}</defs>
      <rect width="100%" height="100%" fill="#fff" />
      <rect width="100%" height="100%" fill="url(#grelha-fina)" />
      <rect width="100%" height="100%" fill="url(#grelha-forte)" />
    </>
  )
}

export function Reguas({ vista: v, largura, altura }: { vista: Vista; largura: number; altura: number }) {
  const passo = passoRegua(v.zoom, 48)
  const menor = passo / 5
  const marcas = (de: number, ate: number) => {
    const r: { v: number; grande: boolean }[] = []
    for (let i = Math.ceil(de / menor); i * menor <= ate; i++) r.push({ v: Math.round(i * menor * 10) / 10, grande: i % 5 === 0 })
    return r
  }
  return (
    <g className="reguas" aria-hidden="true">
      <rect width={largura} height={REGUA} /><rect width={REGUA} height={altura} />
      {marcas((REGUA - v.ox) / v.zoom, (largura - v.ox) / v.zoom).map((m) => {
        const x = v.ox + m.v * v.zoom
        return <g key={m.v}><path d={`M${x} ${REGUA}v${m.grande ? -12 : -5}`} />{m.grande && <text x={x + 3} y={10}>{m.v}</text>}</g>
      })}
      {marcas((v.oy - altura) / v.zoom, (v.oy - REGUA) / v.zoom).map((m) => {
        const y = v.oy - m.v * v.zoom
        return <g key={m.v}><path d={`M${REGUA} ${y}h${m.grande ? -12 : -5}`} />{m.grande && <text transform={`translate(9 ${y - 3}) rotate(-90)`}>{m.v}</text>}</g>
      })}
      <rect width={REGUA} height={REGUA} />
    </g>
  )
}
