// Janela para importar um DXF como fundo: unidades, layers a trazer e o que fica de fora.
import { REGIAO } from '../textos/idioma'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useEditor } from '../estado/editor'
import { caixaTracos, caminho, criarFundo, ESCALAS_FOLHA, escolher, MAX_FUNDO, pesoDe, UNIDADES_FUNDO, unidadeProvavel } from '../modelo/fundo'
import type { DxfLido } from '../modelo/lerDxf'
import { enumerar } from '../modelo/relatorio'
import { t } from '../textos'
import { quantos } from './PainelFundo'

const x = t.fundo
export function ImportarDxf({ nome, dxf, aoFechar }: { nome: string; dxf: DxfLido; aoFechar(): void }) {
  const janela = useRef<HTMLDialogElement>(null), raiz = useId()
  useEffect(() => { const j = janela.current!; j.showModal(); return () => j.close() }, [])
  const [unidade, setUnidade] = useState(() => unidadeProvavel(dxf))
  const [escala, setEscala] = useState(() => (dxf.folha ? useEditor.getState().doc.escala as number : 1))
  const [layers, setLayers] = useState(() => new Set(dxf.layers.filter((l) => l.visivel).map((l) => l.nome)))
  const escolhido = useMemo(() => escolher(dxf, layers), [dxf, layers]), c = useMemo(() => caixaTracos(escolhido.tracos, escolhido.textos), [escolhido])
  const grande = pesoDe(escolhido) > MAX_FUNDO, desenho = useMemo(() => caminho(escolhido.tracos), [escolhido])
  const opcoes = [...new Set([...UNIDADES_FUNDO, unidade, ...(dxf.unidade ? [dxf.unidade] : [])])].sort((a, b) => a - b)
  const fora = Object.entries(Object.entries(dxf.fora).reduce<Record<string, number>>((s, [k, n]) => { const q = x.tipos[k] ? k : 'outros'; return { ...s, [q]: (s[q] ?? 0) + n } }, {})).map(([k, n]) => quantos(n, x.tipos[k]))
  const milimetros = (v: number) => Math.round(v * unidade * escala).toLocaleString(REGIAO)
  const por = () => {
    const e = useEditor.getState(), f = criarFundo(dxf, nome, unidade, layers, e.doc, escala)
    if (typeof f === 'object') { e.porFundo(f); aoFechar() }
  }
  const folga = c ? Math.max(c.x2 - c.x1, c.y2 - c.y1, 1e-6) * 0.04 : 0
  return (
    <dialog ref={janela} className="larga" aria-labelledby={`${raiz}t`} onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <h2 id={`${raiz}t`}>{x.importarTitulo}</h2>
      <div className="duas">
        <div>
          <p><b>{nome}</b></p>
          <div className="previa-fundo">{c && desenho && <svg role="img" aria-label={x.previsao} viewBox={`${c.x1 - folga} ${-c.y2 - folga} ${c.x2 - c.x1 + 2 * folga} ${c.y2 - c.y1 + 2 * folga}`} className="fundo"><path d={desenho} vectorEffect="non-scaling-stroke" /></svg>}</div>
          {c && <p className="nota">{x.tamanho}: {milimetros(c.x2 - c.x1)} × {milimetros(c.y2 - c.y1)} mm</p>}
        </div>
        <div>
          <div className="campo"><label htmlFor={`${raiz}u`}>{x.unidades}</label>
            <select id={`${raiz}u`} value={unidade} onChange={(e) => setUnidade(Number(e.target.value))}>{opcoes.map((u) => <option key={u} value={u}>{x.nomesUnidades[String(u)]}{u === dxf.unidade ? ` (${x.lido})` : ''}</option>)}</select></div>
          {dxf.folha && <div className="campo"><label htmlFor={`${raiz}e`}>{x.escala}</label>
            <select id={`${raiz}e`} value={escala} onChange={(e) => setEscala(Number(e.target.value))}>{ESCALAS_FOLHA.map((v) => <option key={v} value={v}>1:{v}</option>)}</select></div>}
          <p className={dxf.unidade && !dxf.folha ? 'nota' : 'diferente'}>{dxf.folha ? x.folha : dxf.unidade ? x.muda : x.confirma}</p>
          <h3>{x.trazer}</h3>
          <div className="lista-layers">{dxf.layers.map((l) => (
            <label key={l.nome} className="opcao-layer"><input type="checkbox" checked={layers.has(l.nome)} onChange={() => setLayers((s) => { const n = new Set(s); if (!n.delete(l.nome)) n.add(l.nome); return n })} /><span>{l.nome}</span><small>{quantos(l.objetos, x.objetos)}</small></label>
          ))}</div>
        </div>
      </div>
      {fora.length > 0 && <p className="diferente">{x.naoEntram}: {enumerar(fora, x.e)}. {x.entram}</p>}
      {(grande || !c) && <p className="erro" role="alert">{grande ? x.grande : x.nenhum}</p>}
      <div className="botoes"><button onClick={aoFechar}>{x.cancelar}</button><button className="principal" disabled={!c || grande} onClick={por}>{x.por}</button></div>
    </dialog>
  )
}
