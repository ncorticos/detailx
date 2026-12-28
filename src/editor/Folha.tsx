// Vista da folha: mostra exatamente o SVG que se exporta e oferece PDF, SVG e DXF.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useEditor } from '../estado/editor'
import { descarregar } from '../estado/ficheiros'
import { escreverPdf } from '../exportar/pdf'
import { escreverSvg } from '../exportar/svg'
import { nomeFicheiro } from '../modelo/ficheiro'
import { A4, comporFolha } from '../modelo/folha'
import { nomeCompleto } from '../modelo/projeto'
import { ESCALAS, type Documento } from '../modelo/tipos'
import { qrDaFolha, type QrFolha } from '../partilha/qr'
import { t } from '../textos'
import { CampoTexto } from './Campos'
import { ExportarDxf } from './ExportarDxf'

const x = t.folha

/** Diz qual a maior escala em que o desenho cabe, se houver. */
const escalaQueCabe = (doc: Documento, data: Date) => ESCALAS.find((escala) => escala > doc.escala && comporFolha({ ...doc, escala }, t, data).desenhoCabe)

export function Folha({ aoVoltar }: { aoVoltar(): void }) {
  const doc = useEditor((s) => s.doc)
  const { detalhes } = useEditor((s) => s.projeto), ativo = useEditor((s) => s.ativo)
  const numero = detalhes.findIndex((d) => d.id === ativo) + 1, total = detalhes.length
  const { definirNome, definirProjeto, definirEscala } = useEditor.getState()
  const [dxf, setDxf] = useState(false)
  const voltar = useRef<HTMLButtonElement>(null)
  useEffect(() => voltar.current?.focus(), [])
  const data = useMemo(() => new Date(), [])
  const projeto = useEditor((s) => s.projeto)
  /** O QR faz-se à parte; enquanto não for o deste desenho, não se exporta. */
  const [qr, setQr] = useState<{ projeto: typeof projeto; q: QrFolha | undefined } | null>(null)
  useEffect(() => { let vivo = true; void qrDaFolha(projeto, ativo).then((q) => { if (vivo) setQr({ projeto, q }) }); return () => { vivo = false } }, [projeto, ativo])
  const q = qr?.projeto === projeto ? qr.q : undefined
  const folha = useMemo(() => comporFolha(doc, t, data, { numero, total, ...(q && 'qr' in q ? { qr: q } : {}) }), [doc, data, numero, total, q])
  const svg = useMemo(() => escreverSvg(folha.formas, A4.largura, A4.altura, doc.nome), [folha, doc.nome])
  const imagem = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, [svg])
  const outra = useMemo(() => (folha.desenhoCabe ? undefined : escalaQueCabe(doc, data)), [doc, folha, data])
  const vazio = !doc.objetos.length
  const pronta = qr?.projeto === projeto && folha.desenhoCabe && folha.legendaCabe && !vazio
  const nome = nomeFicheiro(nomeCompleto(doc))
  return (
    <div className="folha">
      <header>
        <button ref={voltar} onClick={aoVoltar}>{x.voltar}</button>
        <h1>{x.titulo}</h1>
        <CampoTexto opcional rotulo={x.projeto} valor={doc.projeto} aoMudar={definirProjeto} />
        <CampoTexto rotulo={x.detalhe} valor={doc.nome} aoMudar={definirNome} />
        <span className="espaco" />
        <button disabled={vazio} onClick={() => setDxf(true)}>DXF</button>
        <button disabled={!pronta} onClick={() => descarregar(svg, `${nome}.svg`, 'image/svg+xml')}>SVG</button>
        <button disabled={!pronta} className="principal" onClick={() => descarregar(escreverPdf([folha.formas], A4.largura, A4.altura, nomeCompleto(doc)), `${nome}.pdf`, 'application/pdf')}>PDF</button>
      </header>
      <div className="avisos" role="status">
        {vazio && <p className="erro">{x.vazia}</p>}
        {!folha.desenhoCabe && <p className="erro">{x.naoCabe} 1:{doc.escala}. {outra ? <button onClick={() => definirEscala(outra)}>{x.reduz} 1:{outra}</button> : x.divide} {x.soDxf}</p>}
        {!folha.legendaCabe && <p className="erro">{x.legendaNaoCabe} {x.soDxf}</p>}
        {folha.semLetra.length > 0 && <p className="erro">{x.semLetra} {folha.semLetra.join(' ')}</p>}
        {q && ('falta' in q || !folha.qrCabe) && <p className="erro">{t.partilhar.semQrNaFolha['falta' in q ? q.falta : 'espaco']}</p>}
        {pronta && <p className="nota">{x.imprimir}</p>}
      </div>
      <div className="vista-folha" role="main"><img src={imagem} alt={`${x.titulo}: ${doc.nome}`} /></div>
      {dxf && <ExportarDxf doc={doc} nome={nome} aoFechar={() => setDxf(false)} />}
    </div>
  )
}
