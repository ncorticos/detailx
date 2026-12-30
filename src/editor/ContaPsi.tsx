// ψ e temperatura do ponto mais frio, e a escolha do que se vê no desenho: só ele, a ponte térmica ou as temperaturas.
import type { VistaPonte } from '../modelo/ponteTermica'
import { decimal, enumerar } from '../modelo/relatorio'
import type { Documento } from '../modelo/tipos'
import { t } from '../textos'
import { usePsi } from './usePsi'

const x = t.ponte
/** Superfície a 80% de humidade com 20 °C e 50% no ar: EN ISO 13788. */
export const BOLOR = 12.6

export const VistasPonte = ({ vista, aoMudar }: { vista: VistaPonte; aoMudar(v: VistaPonte): void }) => (
  <div className="segmentos vistas" role="group" aria-label={x.vista}>{(Object.keys(x.vistas) as VistaPonte[]).map((v) => <button key={v} aria-pressed={v === vista} onClick={() => aoMudar(v)}>{x.vistas[v]}</button>)}</div>
)

export function ContaPsi({ doc }: { doc: Documento }) {
  const r = usePsi(doc)
  if (r === null) return null
  if (r && !r.ok) return <p className="nota" aria-live="polite">{r.faltam.length ? x.faltaPsi.replace('{x}', enumerar(r.faltam, t.relatorios.e)) : x.semPsi}</p>
  const v = r?.valor
  return (
    <div className="conta-psi" aria-live="polite">
      <p className="valor-psi"><strong>ψ = {v ? decimal(v.psi, 2) : '…'}</strong> <span>{v ? x.unidade : x.aCalcular}</span></p>
      <p className="nota">{x.cada}</p>
      {v && <>
        <dl><dt>{x.fria}</dt><dd>{decimal(v.fria.T, 1)} °C</dd></dl>
        <p className="nota">{x.graus}</p>
        {v.fria.T < BOLOR && <p className="diferente">{x.bolor}</p>}
        <details><summary>{x.como}</summary>
          <p>{x.norma}</p>{v.notas.map((n) => <p key={n}>{x.notas[n]}</p>)}
          {v.aproximados.length > 0 && <p>{x.aproximado.replace('{x}', enumerar(v.aproximados, t.relatorios.e))}</p>}
          <p>ψ = {decimal(v.L2D, 3)} − {v.elementos.map((e) => `${decimal(e.U, 3)} × ${decimal(e.comprimento, 2)}`).join(' − ')} = {decimal(v.psi, 3)}</p>
        </details>
      </>}
    </div>
  )
}
/** Uma linha, para os cartões dos modelos. */
export function PsiCurto({ doc }: { doc: Documento }) {
  const r = usePsi(doc)
  return <span className="nota ponte-curta">{r?.ok ? x.curto.replace('{n}', decimal(r.valor.psi, 2)) : r === undefined ? x.titulo : ''}</span>
}
