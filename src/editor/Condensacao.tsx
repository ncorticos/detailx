// Secção das condensações no relatório térmico: clima, diagrama de Glaser, barreira de vapor e tabela da difusão.
import { useId, useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { escreverSvg } from '../exportar/svg'
import { espessuraBarreira, porBarreira, tirarBarreira, type Mudanca } from '../modelo/barreiraVapor'
import { CLIMAS } from '../modelo/clima'
import { VAPOR_INICIAL, type Condensacao as Conta } from '../modelo/condensacao'
import { ALTURA_GLASER, formasGlaser, type Eixo } from '../modelo/diagramaGlaser'
import { transformar } from '../modelo/desenho'
import { decimal, type LinhaRelatorio, type Relatorio } from '../modelo/relatorio'
import { LARGURA_GLASER } from '../modelo/relatorioCondensacao'
import { USOS, type Documento, type LinhaCalculo, type Uso, type Vapor } from '../modelo/tipos'
import { t } from '../textos'
import { CampoOpcional, CampoTexto } from './Campos'
import { Fonte, TabelaRelatorio } from './TabelaRelatorio'

const x = t.relatorios, v = x.condensacao
const EIXOS: Eixo[] = ['real', 'sd']

export function Condensacao({ doc, linha, conta, rel, aoMudar, aoPreencher }: { doc: Documento; linha: LinhaCalculo; conta: Conta; rel: Relatorio; aoMudar(v: Vapor): void; aoPreencher(l: LinhaRelatorio): void }) {
  const raiz = useId(), [eixo, setEixo] = useState<Eixo>('real'), vapor = linha.vapor ?? VAPOR_INICIAL
  // Uma camada impermeável tem Sd infinito e não cabe na escala
  const comSd = conta.sd !== Infinity, atual = comSd ? eixo : 'real'
  const src = useMemo(() => (conta.pontos.length ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(escreverSvg(transformar(formasGlaser(conta, LARGURA_GLASER, atual, t), 1, 0, ALTURA_GLASER), LARGURA_GLASER, ALTURA_GLASER, v.titulo))}` : null), [conta, atual])
  const mudar = (m: Mudanca | null) => {
    const { alterarDesenho } = useEditor.getState()
    if (m && 'doc' in m) { useEditor.setState({ aviso: null }); alterarDesenho(m.doc) }
    else useEditor.setState({ aviso: m ? t.selecao.modelo.bloqueado : v.semFace })
  }
  const outro = (o: Partial<NonNullable<Vapor['outro']>>) => aoMudar({ ...vapor, outro: { ...vapor.outro, ...o } })
  const folha = conta.barreiraMinima === null || conta.temBarreira ? null : espessuraBarreira(conta.barreiraMinima, doc.materiais), podeTirar = useMemo(() => conta.temBarreira && !!tirarBarreira(doc, linha), [conta, doc, linha])
  const mau = conta.estado !== 'feito' || conta.risco.length > 0 || conta.riscoNoMaximo
  return (
    <section className="condensacao" aria-labelledby={`${raiz}t`}>
      <h2 id={`${raiz}t`}>{rel.titulo}</h2>
      <div className="campos">
        <div className="campo"><label htmlFor={`${raiz}c`}>{v.clima}</label><select id={`${raiz}c`} value={vapor.local} onChange={(e) => aoMudar({ ...vapor, local: e.target.value })}>
          {CLIMAS.map((c) => <option key={c.id} value={c.id}>{`${c.nome}: ${decimal(c.temperaturas[0], 1)} °C, ${c.humidades[0]}%`}</option>)}<option value="outro">{v.outro}</option></select></div>
        <div className="campo"><label htmlFor={`${raiz}u`}>{v.uso}</label><select id={`${raiz}u`} value={vapor.uso} onChange={(e) => aoMudar({ ...vapor, uso: Number(e.target.value) as Uso })}>{USOS.map((u) => <option key={u} value={u}>{v.usos[u]}</option>)}</select></div>
        {vapor.local === 'outro' && <>
          <CampoOpcional rotulo={v.temperaturaFora} valor={vapor.outro?.temperatura} aoMudar={(temperatura) => outro({ temperatura })} />
          <CampoOpcional positivo rotulo={v.humidadeFora} valor={vapor.outro?.humidade} aoMudar={(h) => outro({ humidade: h && Math.min(h, 100) })} />
          <CampoTexto opcional rotulo={v.fonteFora} valor={vapor.outro?.fonte ?? ''} aoMudar={(fonte) => outro({ fonte })} />
        </>}
      </div>
      <div className={mau ? 'diferente' : 'diferente bom'} role="status">
        <p><strong>{rel.resultado}{rel.nota && ` ${rel.nota}`}.</strong></p>
        {rel.avisos.map((a) => <p key={a}>{a}</p>)}
        {folha !== null && <button className="principal" onClick={() => mudar(porBarreira(doc, linha, folha))}>{v.porBarreira}</button>}
        {podeTirar && <button onClick={() => mudar(tirarBarreira(doc, linha))}>{v.tirarBarreira}</button>}
      </div>
      {src && <>
        <div className="eixo-glaser"><p className="nota">{v.numerosNota}</p>{comSd && <div className="segmentos" role="group" aria-label={v.eixo}>{EIXOS.map((e) => <button key={e} aria-pressed={eixo === e} onClick={() => setEixo(e)}>{v[e]}</button>)}</div>}</div>
        <img className="glaser" src={src} alt={`${v.titulo}. ${rel.resultado}${rel.nota && ` ${rel.nota}`}`} />
        {rel.complemento && <p className="nota">{rel.complemento}</p>}
      </>}
      <h3>{rel.dados}</h3>
      <TabelaRelatorio rel={rel} aoPreencher={aoPreencher} />
      <h3>{x.formula}</h3>
      <div className="formula">{rel.formula.map((f) => <div key={f}>{f}</div>)}<div><Fonte texto={rel.fonteFormula!.texto} url={rel.fonteFormula!.ligacao} /></div></div>
      <h3>{x.naoInclui}</h3>
      <ul>{rel.exclusoes.map((e) => <li key={e}>{e}</li>)}</ul>
    </section>
  )
}
