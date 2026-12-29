// Campos do painel: só gravam ao sair ou com Enter, para cada alteração ser um passo do histórico.
import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { formatarMm, formatarValor, lerMedida, lerNumero } from '../modelo/numeros'
import { useEditor } from '../estado/editor'
import { t } from '../textos'

const teclas = (repor: () => void) => (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'Enter') e.currentTarget.blur()
  if (e.key === 'Escape') { repor(); e.stopPropagation() }
}

export function CampoNumero({ rotulo, valor, aoMudar, positivo = false, oculto = false, limites }: {
  /** Fora disto fica o valor mais próximo. */
  limites?: { min: number; max: number }
  rotulo: string; valor: number; aoMudar(v: number): void; positivo?: boolean; oculto?: boolean
}) {
  const id = useId()
  const [texto, setTexto] = useState(formatarMm(valor))
  useEffect(() => setTexto(formatarMm(valor)), [valor])
  const confirmar = () => {
    if (texto === formatarMm(valor)) return
    const lido = positivo ? lerMedida(texto) : lerNumero(texto), n = lido === null || !limites ? lido : Math.min(limites.max, Math.max(limites.min, lido))
    if (n === null) { setTexto(formatarMm(valor)); useEditor.setState({ aviso: positivo ? t.avisos.medida : t.avisos.numero }); return }
    useEditor.setState({ aviso: null })
    aoMudar(n)
    setTexto(formatarMm(n))
  }
  return (
    <div className="campo">
      <label htmlFor={id} className={oculto ? 'so-leitor' : undefined}>{rotulo}</label>
      <input id={id} className="num" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)}
        onFocus={(e) => e.target.select()} onBlur={confirmar} onKeyDown={teclas(() => setTexto(formatarMm(valor)))} />
    </div>
  )
}

/** Número que pode ficar por preencher. */
export function CampoOpcional({ rotulo, valor, aoMudar, positivo = false, oculto = false, sugestao }: { sugestao?: string; rotulo: string; valor: number | undefined; aoMudar(v: number | undefined): void; positivo?: boolean; oculto?: boolean }) {
  const id = useId(), escrito = valor === undefined ? '' : formatarValor(valor)
  const [texto, setTexto] = useState(escrito)
  useEffect(() => setTexto(escrito), [escrito])
  const confirmar = () => {
    if (texto.trim() === escrito) { setTexto(escrito); return }
    const n = texto.trim() ? (positivo ? lerMedida(texto) : lerNumero(texto)) : undefined
    if (n === null) { setTexto(escrito); useEditor.setState({ aviso: positivo ? t.avisos.medida : t.avisos.numero }); return }
    useEditor.setState({ aviso: null })
    aoMudar(n)
  }
  return (
    <div className="campo">
      <label htmlFor={id} className={oculto ? 'so-leitor' : undefined}>{rotulo}</label>
      <input id={id} className="num" inputMode="decimal" placeholder={sugestao} value={texto} onChange={(e) => setTexto(e.target.value)} onFocus={(e) => e.target.select()} onBlur={confirmar} onKeyDown={teclas(() => setTexto(escrito))} />
    </div>
  )
}

export function CampoTexto({ rotulo, valor, aoMudar, oculto = false, opcional = false, sugestao }: { sugestao?: string; rotulo: string; valor: string; aoMudar(v: string): void; oculto?: boolean; opcional?: boolean }) {
  const id = useId()
  const [texto, setTexto] = useState(valor)
  useEffect(() => setTexto(valor), [valor])
  const confirmar = () => { const v = texto.trim(); if (!v && !opcional) setTexto(valor); else if (v !== valor) aoMudar(v) }
  return (
    <div className="campo">
      <label htmlFor={id} className={oculto ? 'so-leitor' : undefined}>{rotulo}</label>
      <input id={id} value={texto} placeholder={sugestao} onChange={(e) => setTexto(e.target.value)} onBlur={confirmar} onKeyDown={teclas(() => setTexto(valor))} />
    </div>
  )
}
