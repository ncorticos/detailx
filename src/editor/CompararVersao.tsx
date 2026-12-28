// Janela que compara uma versão com o desenho atual, à mesma escala, e permite repô-la.
import { useEffect, useMemo, useRef } from 'react'
import { useEditor } from '../estado/editor'
import { escreverSvg } from '../exportar/svg'
import { caixaFormas, formasDesenho, transformar } from '../modelo/desenho'
import type { Documento, Versao } from '../modelo/tipos'
import { documentoDaVersao, mudancas } from '../modelo/versoes'
import { t } from '../textos'
import { diaHora } from './PainelRevisao'

const x = t.revisao
/** Os dois desenhos na mesma janela de medidas reais: mesma escala e mesma posição. */
function lado(a: Documento, b: Documento): (string | null)[] {
  const f = [a, b].map((d) => formasDesenho(d)), cs = f.map(caixaFormas), c = cs.filter((q) => q !== null)
  if (!c.length) return [null, null]
  const x1 = Math.min(...c.map((q) => q.x1)), y1 = Math.min(...c.map((q) => q.y1)), l = Math.max(...c.map((q) => q.x2)) - x1, h = Math.max(...c.map((q) => q.y2)) - y1, k = 280 / Math.max(l, h)
  return f.map((g, i) => cs[i] && `data:image/svg+xml;charset=utf-8,${encodeURIComponent(escreverSvg(transformar(g, k, 2 - x1 * k, 2 - y1 * k), Math.ceil(l * k + 4), Math.ceil(h * k + 4), ''))}`)
}

export function CompararVersao({ v, aoFechar }: { v: Versao; aoFechar(): void }) {
  const janela = useRef<HTMLDialogElement>(null)
  useEffect(() => { const j = janela.current!; j.showModal(); return () => j.close() }, [])
  const projeto = useEditor((s) => s.projeto), ativo = useEditor((s) => s.ativo), doc = useEditor((s) => s.doc)
  const antigo = useMemo(() => documentoDaVersao(projeto, ativo, v), [projeto, ativo, v])
  const linhas = useMemo(() => mudancas(antigo, doc, t), [antigo, doc]), imagens = useMemo(() => lado(antigo, doc), [antigo, doc])
  const nome = `${x.versao} ${v.numero}`
  return (
    <dialog ref={janela} className="larga comparar" aria-labelledby="titulo-comparar" onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <div className="cabeca"><h2 id="titulo-comparar">{nome} {x.e}</h2><button onClick={aoFechar}>{x.fechar}</button></div>
      {linhas.length ? <div className="rolar" tabIndex={0} role="region" aria-label={x.mudou}><table>
        <thead><tr><th scope="col">{x.mudou}</th><th scope="col">{nome}</th><th scope="col">{x.atual}</th></tr></thead>
        <tbody>{linhas.map((l, i) => <tr key={i}><td>{l.oque}</td><td>{l.antes}</td><td>{l.depois}</td></tr>)}</tbody>
      </table></div> : <p className="nota">{x.nadaMudou}</p>}
      <div className="lados">{imagens.map((src, i) => (
        <figure key={i}><figcaption><b>{i ? x.atual : nome}</b> {!i && diaHora(v.data)}</figcaption>{src ? <img src={src} alt={i ? x.atual : nome} /> : <p className="nota">{t.folha.vazia}</p>}</figure>
      ))}</div>
      <p className="repor"><button onClick={() => { useEditor.getState().reporVersao(v.numero); aoFechar() }}>{x.repor} {v.numero}</button> <span className="nota">{x.aoRepor}</span></p>
    </dialog>
  )
}
