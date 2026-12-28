// Janela com o detalhe sem e com a correção da ponte térmica, e a folha A4 dos dois.
import { useEffect, useMemo, useRef } from 'react'
import { useEditor } from '../estado/editor'
import { descarregar } from '../estado/ficheiros'
import { escreverPdf } from '../exportar/pdf'
import { formasDesenho } from '../modelo/desenho'
import { nomeFicheiro } from '../modelo/ficheiro'
import { A4 } from '../modelo/folha'
import { comporComparacao, dizerZona, ladosDaPonte } from '../modelo/folhaComparacao'
import { formasPonte } from '../modelo/ponteTermica'
import { nomeCompleto } from '../modelo/projeto'
import { t } from '../textos'
import { ladoALado } from './ladoALado'

const x = t.ponte

export function CompararPonte({ aoFechar }: { aoFechar(): void }) {
  const janela = useRef<HTMLDialogElement>(null)
  useEffect(() => { const j = janela.current!; j.showModal(); return () => j.close() }, [])
  const doc = useEditor((s) => s.doc)
  const lados = useMemo(() => ladosDaPonte(doc, t), [doc])
  const imagens = useMemo(() => (lados ? ladoALado(lados.map((l) => [...formasDesenho(l.doc), ...formasPonte(l.ponte, l.doc.escala)])) : []), [lados])
  const folha = useMemo(() => lados && comporComparacao(lados, t, new Date()), [lados])
  const nome = `${nomeCompleto(doc)}, ${x.comESem}`
  return (
    <dialog ref={janela} className="larga comparar" aria-labelledby="titulo-ponte" onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <div className="cabeca"><h2 id="titulo-ponte">{nome}</h2><span className="espaco" />
        <button className="principal" disabled={!folha?.cabe} onClick={() => folha && descarregar(escreverPdf([folha.formas], A4.largura, A4.altura, nome), `${nomeFicheiro(nome)}.pdf`, 'application/pdf')}>{x.exportar}</button><button onClick={aoFechar}>{x.fechar}</button></div>
      {folha && !folha.cabe && <p className="erro">{x.naoCabe}</p>}
      <div className="lados">{lados?.map((l, i) => (
        <figure key={i}><h3>{i ? x.com : x.sem}</h3>{imagens[i] && <img src={imagens[i]} alt={i ? x.com : x.sem} />}
          <p>{x.lista[l.ponte.id][i ? 'corrige' : 'porque']}</p><p><b>{dizerZona(l.ponte, t)}</b></p></figure>
      ))}</div>
    </dialog>
  )
}
