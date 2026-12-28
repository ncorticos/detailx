// Janela para exportar em DXF: escolhe-se como separar os layers e vê-se o que cada um leva.
import { useEffect, useMemo, useRef, useState } from 'react'
import { descarregar } from '../estado/ficheiros'
import { escreverDxf } from '../exportar/dxf'
import { ACI, layersDxf, MODOS_DXF, type ModoDxf } from '../exportar/layersDxf'
import type { Documento } from '../modelo/tipos'
import { t } from '../textos'

const x = t.dxf
export function ExportarDxf({ doc, nome, aoFechar }: { doc: Documento; nome: string; aoFechar(): void }) {
  const janela = useRef<HTMLDialogElement>(null)
  useEffect(() => { const j = janela.current!; j.showModal(); return () => j.close() }, [])
  const [modo, setModo] = useState<ModoDxf>('arte')
  const { layers } = useMemo(() => layersDxf(doc, t, modo), [doc, modo])
  return (
    <dialog ref={janela} className="larga" aria-labelledby="titulo-dxf" onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <h2 id="titulo-dxf">{x.titulo}</h2>
      <div className="escolhas" role="group" aria-label={x.separar}><b>{x.separar}</b>{MODOS_DXF.map((m) => <button key={m} aria-pressed={modo === m} onClick={() => setModo(m)}>{x.modos[m]}</button>)}</div>
      <p className="nota">{x.explica[modo]}</p>
      <div className="rolar"><table>
        <thead><tr><th scope="col">{x.layer}</th><th scope="col">{x.leva}</th></tr></thead>
        <tbody>{layers.map((l) => <tr key={l.nome}><td><i style={{ background: ACI.find((c) => c[0] === l.aci)![1] }} />{l.nome}</td><td>{l.leva}</td></tr>)}<tr><td><i style={{ background: '#000000' }} />LEGENDA</td><td>{x.legenda}</td></tr></tbody>
      </table></div>
      <p className="nota">{x.tramas}</p>
      <div className="botoes"><button onClick={aoFechar}>{x.fechar}</button><button className="principal" onClick={() => { descarregar(escreverDxf(doc, t, modo), `${nome}.dxf`, 'application/dxf'); aoFechar() }}>{x.descarregar}</button></div>
    </dialog>
  )
}
