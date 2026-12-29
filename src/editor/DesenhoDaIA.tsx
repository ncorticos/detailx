// Pormenor que uma IA desenhou de raiz: o que ela escolheu, a avaliação da app e o que há para corrigir.
import { useMemo, useState } from 'react'
import { avaliar, dizerProblema, escreverCorrecao, type DesenhoLivre, type Problema } from '../modelo/descrever/desenhoLivre'
import { t } from '../textos'

const x = t.descrever, l = x.livre

function Corrigir({ problemas, titulo, nota }: { problemas: Problema[]; titulo: string; nota: string }) {
  const [copia, setCopia] = useState<{ de: Problema[]; ok: boolean } | null>(null), estado = copia?.de === problemas ? copia : null
  const copiar = async () => setCopia({ de: problemas, ok: navigator.clipboard ? await navigator.clipboard.writeText(escreverCorrecao(problemas, t)).then(() => true, () => false) : false })
  return <div className="realce"><strong>{titulo}</strong>
    <ul>{problemas.map((p, i) => <li key={i}>{dizerProblema(p, t)}</li>)}</ul>
    <p>{nota}</p>
    <div className="linha"><button onClick={copiar}>{l.copiarCorrecao}</button><span className="nota" role="status">{estado ? (estado.ok ? l.copiado : l.naoCopiou) : ''}</span></div>
  </div>
}
export const DesenhoRecusado = ({ problemas }: { problemas: Problema[] }) => <Corrigir problemas={problemas} titulo={l.recusado} nota={l.recusadoNota} />

export function DesenhoDaIA({ desenho: { doc, escolhas, avisos }, duvidas, aoJuntar }: { desenho: DesenhoLivre; duvidas: string[]; aoJuntar(): void }) {
  const conta = useMemo(() => avaliar(doc, t), [doc])
  return <>
    <h1 className="nome-desenho">{doc.nome}</h1>
    <p className="nota">{l.aviso}</p>
    <div className="linha"><button className="principal" onClick={aoJuntar}>{l.juntar}</button></div>
    {avisos.length > 0 && <Corrigir problemas={avisos} titulo={l.paraCorrigir} nota={l.paraCorrigirNota} />}
    {escolhas.length > 0 && <><h2>{l.confirma}</h2>
      <table><thead><tr><th>{x.parte}</th><th>{l.valor}</th><th>{x.origem}</th></tr></thead>
        <tbody>{escolhas.map((e, i) => <tr key={i} className={e.origem === 'duvidosa' ? 'duvidosa' : undefined}><td>{e.parte}</td><td><b>{e.valor}</b></td><td>{l.origens[e.origem]}</td></tr>)}</tbody></table></>}
    {duvidas.length > 0 && <><h2>{x.duvidas}</h2><ul className="duvidas">{duvidas.map((d) => <li key={d}>{d}</li>)}</ul></>}
    <h2>{l.avaliacao}</h2>
    {conta ? <>
      {[conta.termica, conta.condensacao, conta.exigencias].map((r) => <div key={r.titulo} className="conta"><p><b>{r.resultado}{r.nota && ` ${r.nota}`}</b></p>{r.complemento && <p className="nota">{r.complemento}</p>}{r.avisos.map((a) => <p key={a}>{a}</p>)}</div>)}
      <p className="nota">{l.contas}</p>
    </> : <p>{l.semLinha}</p>}
    <p className="nota">{l.limite}</p>
    <p className="nota">{l.mudar}</p>
  </>
}
