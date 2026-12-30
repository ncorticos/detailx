// Pormenor que chegou por uma ligação, feito na conversa com a IA: vê-se e confirma-se antes de entrar no projeto.
import { citado } from '../textos/idioma'
import { useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { propor, responder, type Falta, type Interpretacao, type Linha, type Origem, type Pergunta } from '../modelo/descrever/interpretacao'
import { lerResposta, type LeituraResposta } from '../modelo/descrever/pedidoIA'
import { lerSituacaoDescrita, proporSituacao, type LeituraSituacao } from '../modelo/descrever/situacoes'
import { ligacaoDe, ligacoes, type NomeEixo, type NomeLigacao } from '../modelo/catalogo'
import { material } from '../modelo/materiais'
import { formatarMm, formatarValor } from '../modelo/numeros'
import type { Documento } from '../modelo/tipos'
import type { DaIA } from '../partilha/ligacaoIA'
import { t } from '../textos'
import { DesenhoDaIA, DesenhoRecusado } from './DesenhoDaIA'
import { dizerOpcao, Ficha } from './EscolherSituacao'
import { Previsao } from './Previsao'

const x = t.descrever, m = t.modelos
const textoErro = (l: Extract<LeituraResposta, { erro: unknown }>) => (l.erro === 'ilegivel' ? x.ligacaoEstragada : `${x.erros[l.erro]} ${citado(l.onde)}${l.min === undefined ? '' : ` (${formatarValor(l.min)} a ${formatarValor(l.max!)} mm)`}. ${x.erros.repetir}`)
const origem = (o: Origem) => (o.tipo === 'frase' ? `${x.origens.frase} ${citado(o.trecho)}${o.lido ? `, ${x.origens.lidoEm} ${o.lido}` : ''}` : o.tipo === 'ia' && o.duvidosa ? x.origens.duvidosa : x.origens[o.tipo])
const parte = (l: Linha) => (l.tipo === 'modelo' ? x.pormenor : l.tipo === 'medida' ? m.parametros[l.id] : x.partes[l.id])
const valor = (l: Linha) => (l.tipo === 'modelo' ? m.lista[l.valor].nome : l.tipo === 'medida' ? (l.valor ? `${formatarMm(l.valor)} mm` : m.nenhum) : material(l.valor, []).nome)
export const motivo = (f: Falta) => x.motivos[f.motivo].replace('{min}', f.min === undefined ? '' : formatarMm(f.min)).replace('{max}', f.max === undefined ? '' : formatarMm(f.max))

export function DaConversa({ daIA, aoUsar }: { daIA: DaIA; aoUsar(): void }) {
  const [l, setL] = useState(() => lerResposta(daIA.resposta, daIA.frase, t))
  const proposta = useMemo(() => ('interpretacao' in l ? propor(l.interpretacao, t) : null), [l]), situacao = useMemo(() => ('situacao' in l ? proporSituacao(l.situacao, t) : null), [l])
  const vista = proposta?.doc ?? situacao?.doc ?? ('desenho' in l ? l.desenho.doc : undefined)
  const usar = (doc: Documento) => { useEditor.getState().novoDetalhe(doc); aoUsar() }
  return (
    <div className="descrever">
      <div>
        {daIA.frase && <p className="pedido">{citado(daIA.frase)}</p>}
        <p className="nota">{x.daLigacao}</p>
        {'erro' in l && <p className="erro">{textoErro(l)}</p>}
        {'nenhum' in l && <div className="realce"><strong>{x.iaNenhum}</strong><p>{l.duvidas.join(' ')}</p></div>}
        {'problemas' in l && <DesenhoRecusado problemas={l.problemas} />}
        {'desenho' in l && <DesenhoDaIA desenho={l.desenho} duvidas={l.duvidas} aoJuntar={() => usar(l.desenho.doc)} />}
        {'interpretacao' in l && proposta && <>
          {l.interpretacao.perguntas.map((p, k) => <Perguntar key={k} i={l.interpretacao} p={p} aoResponder={(n) => setL({ ...l, interpretacao: responder(l.interpretacao, p, n) })} />)}
          <NaoEntrou faltas={proposta.faltas} semUso={l.interpretacao.semUso} duvidas={l.duvidas} />
          <h2>{x.confirma}</h2>
          <table><thead><tr><th>{x.parte}</th><th>{x.percebeu}</th><th>{x.origem}</th></tr></thead>
            <tbody>{proposta.linhas.map((n) => <tr key={n.tipo + ('id' in n ? n.id : '')} className={n.origem.tipo === 'ia' && n.origem.duvidosa ? 'duvidosa' : undefined}><td>{parte(n)}</td><td><b>{valor(n)}</b></td><td>{origem(n.origem)}</td></tr>)}</tbody></table>
          <div className="linha"><button className="principal" onClick={() => usar(proposta.doc)}>{x.desenhar}</button><span className="nota">{x.mudar}</span></div>
        </>}
        {'situacao' in l && situacao && <Situacao i={l.situacao} p={situacao} duvidas={l.duvidas} aoMudar={(i) => setL({ ...l, situacao: i })} aoTrocar={(n) => setL({ situacao: lerSituacaoDescrita(daIA.frase, ligacaoDe(n)!, { tipo: 'escolha' }), duvidas: [] })} aoUsar={() => usar(situacao.doc)} />}
      </div>
      {vista && <div className="vista"><h2>{x.previsao}</h2><Previsao doc={vista} /></div>}
    </div>
  )
}

function NaoEntrou({ faltas, semUso, duvidas }: { faltas: Falta[]; semUso: string[]; duvidas: string[] }) {
  if (!faltas.length && !semUso.length && !duvidas.length) return null
  return <div className="realce">
    {faltas.length > 0 && <><strong>{x.naoEntrou}</strong><ul>{faltas.map((f, k) => <li key={k}>{citado(f.trecho)}: {motivo(f)}.</li>)}</ul></>}
    {semUso.length > 0 && <p>{x.semUso} {semUso.map((s) => citado(s)).join(', ')}.</p>}
    {duvidas.length > 0 && <p>{x.duvidas} {duvidas.join(' ')}</p>}
  </div>
}

/** Proposta de uma situação do catálogo: cada linha muda-se logo ali, antes de desenhar. */
function Situacao({ i, p, duvidas, aoMudar, aoTrocar, aoUsar }: { i: LeituraSituacao; p: ReturnType<typeof proporSituacao>; duvidas: string[]; aoMudar(i: LeituraSituacao): void; aoTrocar(l: NomeLigacao): void; aoUsar(): void }) {
  const mudar = (k: NomeEixo, valor: string) => aoMudar({ ...i, escolha: { ...i.escolha, [k]: { valor, origem: { tipo: 'escolha' } } } })
  return <>
    <NaoEntrou faltas={p.faltas} semUso={i.semUso} duvidas={duvidas} />
    <h2>{x.confirma}</h2>
    <table className="com-escolhas"><thead><tr><th>{x.parte}</th><th>{x.percebeu}</th><th>{x.origem}</th></tr></thead><tbody>
      <tr><td>{x.pormenor}</td><td><select aria-label={x.pormenor} value={i.ligacao.valor} onChange={(e) => aoTrocar(e.target.value as NomeLigacao)}>{ligacoes.map((l) => <option key={l.id} value={l.id}>{t.catalogo.lista[l.id].nome}</option>)}</select></td><td>{origem(i.ligacao.origem)}</td></tr>
      {p.linhas.map((l) => <tr key={l.id} className={l.origem.tipo === 'ia' && l.origem.duvidosa ? 'duvidosa' : undefined}><td>{t.catalogo.eixos[l.id]}</td><td><select aria-label={t.catalogo.eixos[l.id]} value={l.valor} onChange={(e) => mudar(l.id, e.target.value)}>{l.opcoes.map((v) => <option key={v} value={v}>{dizerOpcao(l.id, v)}</option>)}</select></td><td>{origem(l.origem)}</td></tr>)}
    </tbody></table>
    <div className="linha"><button className="principal" onClick={aoUsar}>{x.desenhar}</button><span className="nota">{x.mudarSituacao}</span></div>
    <Ficha tipo={ligacaoDe(i.ligacao.valor)!} escolha={p.escolha} />
  </>
}

function Perguntar({ i, p, aoResponder }: { i: Interpretacao; p: Pergunta; aoResponder(n: number): void }) {
  const opcoes = p.tipo === 'material' ? p.opcoes.map((o) => ({ nome: material(o, []).nome, ativa: i.materiais[p.parte]?.valor === o })) : p.opcoes.map((o) => ({ nome: `${m.parametros[o.parametro]}, ${formatarMm(o.valor)} mm`, ativa: i.medidas[o.parametro]?.origem.tipo === 'escolha' }))
  return <div className="realce" role="group" aria-label={x.falta}><strong>{x.falta}</strong> {p.tipo === 'material' ? x.materialIsolamento : x.qualIsolamento}<div className="linha">{opcoes.map((o, n) => <button key={o.nome} aria-pressed={o.ativa} onClick={() => aoResponder(n)}>{o.nome}</button>)}</div></div>
}
