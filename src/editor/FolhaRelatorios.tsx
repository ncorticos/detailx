// Relatórios de um detalhe em A4: mostra as páginas tal como saem no PDF.
import { useEffect, useMemo, useRef } from 'react'
import { descarregar } from '../estado/ficheiros'
import { escreverPdf } from '../exportar/pdf'
import { escreverSvg } from '../exportar/svg'
import { nomeFicheiro } from '../modelo/ficheiro'
import { A4_VERTICAL, comporRelatorios } from '../modelo/folhaRelatorios'
import { nomeCompleto } from '../modelo/projeto'
import type { Relatorio } from '../modelo/relatorio'
import type { Termica } from '../modelo/termica'
import type { Documento } from '../modelo/tipos'
import { t } from '../textos'

const { largura, altura } = A4_VERTICAL
export function FolhaRelatorios({ doc, conta, relatorios, aoVoltar, daObra = false }: { /** Do projeto inteiro, e não de um detalhe. */ daObra?: boolean; doc: Documento; conta: Termica | null; relatorios: Relatorio[]; aoVoltar(): void }) {
  const janela = useRef<HTMLDialogElement>(null)
  useEffect(() => { janela.current?.showModal() }, [])
  const { paginas, semLetra } = useMemo(() => comporRelatorios(doc, conta, relatorios, t, new Date()), [doc, conta, relatorios])
  const titulo = !daObra ? `${nomeCompleto(doc)}, ${t.relatorios.nomeFicheiro}` : `${doc.projeto || t.documento.projetoSemNome}, ${t.relatorios.abas.pontes.toLowerCase()}`
  const imagens = useMemo(() => paginas.map((p) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(escreverSvg(p, largura, altura, titulo))}`), [paginas, titulo])
  return (
    <dialog ref={janela} className="folha relatorio" aria-label={t.relatorios.folha} onClose={aoVoltar}>
      <header><button onClick={aoVoltar}>{t.relatorios.voltar}</button><h1>{t.relatorios.folha}</h1><span className="espaco" />
        <button className="principal" onClick={() => descarregar(escreverPdf(paginas, largura, altura, titulo), `${nomeFicheiro(titulo)}.pdf`, 'application/pdf')}>{t.relatorios.pdf}</button></header>
      <div className="avisos" role="status">{semLetra.length > 0 && <p className="erro">{t.folha.semLetra} {semLetra.join(' ')}</p>}<p className="nota">{t.folha.imprimir}</p></div>
      <div className="paginas-a4">{imagens.map((s, i) => <img key={i} src={s} alt={`${titulo}, ${t.folha.folha.toLowerCase()} ${i + 1} ${t.folha.de} ${imagens.length}`} />)}</div>
    </dialog>
  )
}
