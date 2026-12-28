// Página «Detalhes»: os detalhes do projeto, variantes e PDF com todas as folhas.
import { memo, useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { descarregar } from '../estado/ficheiros'
import { exportarProjeto } from '../exportar/pdfProjeto'
import { qrsDoProjeto } from '../partilha/qr'
import { nomeFicheiro } from '../modelo/ficheiro'
import { documentoDe, nomeCompleto } from '../modelo/projeto'
import type { Detalhe, Projeto } from '../modelo/tipos'
import { t } from '../textos'
import { CampoTexto } from './Campos'
import { Previsao } from './Previsao'

const x = t.detalhes
const Miniatura = memo(function Miniatura({ projeto, id }: { projeto: Projeto; id: string }) {
  const d = projeto.detalhes.find((y) => y.id === id)!
  // Só volta a desenhar quando muda este detalhe ou o que é comum
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const doc = useMemo(() => documentoDe(projeto, id), [d.objetos, d.layers, d.escala, projeto.artes, projeto.arteDeMaterial, projeto.materiais])
  return <Previsao doc={doc} />
})

export function Detalhes({ aoAbrir, aoCriar, aoNovoProjeto }: { aoAbrir(): void; aoCriar(): void; aoNovoProjeto(): void }) {
  const projeto = useEditor((s) => s.projeto)
  const a = useEditor.getState()
  const [mensagem, setMensagem] = useState<{ projeto: Projeto; titulo: string; linhas: string[]; erro: boolean } | null>(null)
  const abrir = (id: string) => { a.abrirDetalhe(id); aoAbrir() }
  const exportar = async () => {
    const r = exportarProjeto(projeto, t, new Date(), await qrsDoProjeto(projeto))
    if ('problemas' in r) { setMensagem({ projeto, titulo: x.naoExportou, linhas: r.problemas, erro: true }); return }
    descarregar(r.pdf, `${nomeFicheiro(projeto.nome || t.documento.projetoSemNome)}.pdf`, 'application/pdf')
    setMensagem({ projeto, titulo: `${x.exportou} ${projeto.detalhes.length}. ${t.folha.imprimir}`, linhas: r.avisos, erro: false })
  }
  const origem = (d: Detalhe) => projeto.detalhes.find((o) => o.id === d.varianteDe)?.codigo
  return (
    <section role="main" className="pagina galeria detalhes" aria-labelledby="titulo-detalhes">
      <div className="topo"><h1 id="titulo-detalhes">{x.titulo}</h1>
        <div className="botoes"><button onClick={aoNovoProjeto}>{x.novoProjeto}</button><button onClick={() => void exportar()}>{x.exportar}</button><button className="principal" onClick={aoCriar}>{x.novo}</button></div></div>
      <div role="status">{mensagem?.projeto === projeto && <div className={mensagem.erro ? 'diferente' : 'nota'}>{mensagem.titulo}{mensagem.linhas.length > 0 && <ul className="problemas">{mensagem.linhas.map((l) => <li key={l}>{l}</li>)}</ul>}</div>}</div>
      <ul className="cartoes">{projeto.detalhes.map((d) => {
        const nome = nomeCompleto(d), de = origem(d)
        return (
          <li key={d.id}>
            <button aria-label={`${x.abrir}: ${nome}`} onClick={() => abrir(d.id)}><Miniatura projeto={projeto} id={d.id} /></button>
            <strong>{nome}</strong>
            <span className="nota">{t.barra.escala} 1:{d.escala}{de && `. ${x.varianteDe} ${de}`}</span>
            <CampoTexto oculto opcional rotulo={`${x.descricao}: ${nome}`} sugestao={x.descricao} valor={d.nota} aoMudar={(nota) => a.definirNota(d.id, nota)} />
            <div className="ligacoes">
              <button className="simples" aria-label={`${x.abrir} ${nome}`} onClick={() => abrir(d.id)}>{x.abrir}</button>
              <button className="simples" aria-label={`${x.variante}: ${nome}`} onClick={() => a.criarVariante(d.id)}>{x.variante}</button>
              <button className="simples" aria-label={`${x.apagar}: ${nome}`} disabled={projeto.detalhes.length < 2} title={projeto.detalhes.length < 2 ? x.ultimo : undefined} onClick={() => a.apagarDetalhe(d.id)}>{x.apagar}</button>
            </div>
          </li>
        )
      })}</ul>
    </section>
  )
}
