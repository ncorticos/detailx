// Janela «Partilhar»: ligação, QR e página sem rede de uma versão guardada do detalhe.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useEditor } from '../estado/editor'
import { descarregar } from '../estado/ficheiros'
import { escreverSvg } from '../exportar/svg'
import { nomeFicheiro } from '../modelo/ficheiro'
import { documentoDe, nomeCompleto } from '../modelo/projeto'
import type { Versao } from '../modelo/tipos'
import { proximaVersao } from '../modelo/versoes'
import { paginaObra } from '../obra/pagina'
import { escreverFragmento, ligacao, versaoAtual } from '../partilha/ligacao'
import { formasQr, imprimivel, qrDe, type Qr } from '../partilha/qr'
import { t } from '../textos'

const x = t.partilhar

function descarregarQr(qr: Qr, nome: string) {
  const m = 12, tela = Object.assign(document.createElement('canvas'), { width: qr.length * m, height: qr.length * m }), c = tela.getContext('2d')!
  c.fillStyle = '#fff'; c.fillRect(0, 0, tela.width, tela.height); c.fillStyle = '#000'
  qr.forEach((l, i) => l.forEach((sim, j) => { if (sim) c.fillRect(j * m, i * m, m, m) }))
  tela.toBlob((b) => { if (b) descarregar(b, nome, 'image/png') }, 'image/png')
}

function GuardarPrimeiro({ numero }: { numero: number }) {
  const [nota, setNota] = useState('')
  return (
    <>
      <p>{x.precisa}</p>
      <label htmlFor="nota-partilha">{t.revisao.nota}</label>
      <textarea id="nota-partilha" rows={2} value={nota} placeholder={t.revisao.exemplo} onChange={(e) => setNota(e.target.value)} />
      <button className="principal" onClick={() => useEditor.getState().guardarVersao(nota)}>{t.revisao.guardarVersao} {numero} {x.eContinuar}</button>
    </>
  )
}

function DaVersao({ v }: { v: Versao }) {
  const projeto = useEditor((s) => s.projeto), ativo = useEditor((s) => s.ativo), a = useEditor.getState()
  const doc = useMemo(() => documentoDe(projeto, ativo), [projeto, ativo]), d = projeto.detalhes.find((y) => y.id === ativo)!
  const [fragmento, setFragmento] = useState<string | null>(null), [copia, setCopia] = useState<boolean | null>(null)
  useEffect(() => {
    let vivo = true
    setCopia(null)
    escreverFragmento(doc, v).then((f) => { if (vivo) setFragmento(f) }, () => { if (vivo) setFragmento('') })
    return () => { vivo = false }
  }, [doc, v])
  const url = fragmento ? ligacao(fragmento) : '', qr = useMemo(() => (url ? qrDe(url) : null), [url])
  const imagem = useMemo(() => qr && `data:image/svg+xml;charset=utf-8,${encodeURIComponent(escreverSvg(formasQr(qr, 0, 0, 100), 100, 100, x.qr))}`, [qr])
  const nome = nomeFicheiro(`${nomeCompleto(doc)} ${t.revisao.versao.toLowerCase()} ${v.numero}`), cabe = !!qr && imprimivel(qr)
  if (fragmento === null) return null
  if (!fragmento) return <p className="erro">{x.falhou}</p>
  return (
    <div className="partilha">
      <div className="qr">{imagem ? <><img src={imagem} alt={x.qr} /><button onClick={() => descarregarQr(qr!, `${nome} QR.png`)}>{x.descarregarQr}</button></> : <p className="nota">{x.semQr}</p>}</div>
      <div>
        <h3 id="rotulo-ligacao">{x.ligacao}</h3>
        <input readOnly aria-labelledby="rotulo-ligacao" value={url} onFocus={(e) => e.target.select()} />
        <div className="acoes-fundo"><button className="principal" onClick={() => void (navigator.clipboard?.writeText(url) ?? Promise.reject()).then(() => setCopia(true), () => setCopia(false))}>{x.copiar}</button>
          <a className="botao" href={`./v/#${fragmento}`} target="_blank" rel="noopener">{x.ver}</a></div>
        <p role="status" className="nota">{copia === null ? '' : copia ? x.copiada : x.naoCopiou}</p>
        <label className="visto"><input type="checkbox" checked={!!d.qr} disabled={!cabe && !d.qr} onChange={(e) => a.porQr(e.target.checked)} /> {x.naFolha}</label>
        {!cabe && qr && <p className="nota">{x.grande}</p>}
        <h3>{x.oQueVai}</h3><p>{x.vai}</p>
        <h3>{x.antes}</h3><ul><li>{x.semServidor}</li><li>{x.quemTiver}</li><li>{x.sempre} {v.numero}. {x.seMudar}</li></ul>
      </div>
      <div className="semrede"><h3>{x.semRede}</h3><button onClick={() => descarregar(paginaObra(doc, v, t), `${nome}.html`, 'text/html')}>{x.pagina}</button> <span className="nota">{x.explicaPagina}</span></div>
    </div>
  )
}

export function Partilhar({ aoFechar }: { aoFechar(): void }) {
  const janela = useRef<HTMLDialogElement>(null)
  useEffect(() => { const j = janela.current!; j.showModal(); return () => j.close() }, [])
  const projeto = useEditor((s) => s.projeto), ativo = useEditor((s) => s.ativo)
  const d = projeto.detalhes.find((y) => y.id === ativo)!, v = useMemo(() => versaoAtual(projeto, ativo), [projeto, ativo])
  return (
    <dialog ref={janela} className="larga" aria-labelledby="titulo-partilhar" onCancel={(e) => { e.preventDefault(); aoFechar() }}>
      <div className="cabeca"><h2 id="titulo-partilhar">{x.titulo} {d.codigo}{v && `, ${t.revisao.versao.toLowerCase()} ${v.numero}`}</h2><button onClick={aoFechar}>{t.revisao.fechar}</button></div>
      {!d.objetos.length ? <p className="erro">{t.folha.vazia}</p> : v ? <DaVersao v={v} /> : <GuardarPrimeiro numero={proximaVersao(d)} />}
    </dialog>
  )
}
