// Secção do som dos passos no separador «Som»: escolhas do quarto, resultado, camadas elásticas à escolha e a conta por parcelas.
import { Fragment, useId } from 'react'
import { useEditor } from '../estado/editor'
import { ligacaoDe } from '../modelo/fontes'
import { formatarMm } from '../modelo/numeros'
import { estadoPassos, MASSA_PAREDES, usarElastica, VOLUME, type RelatoPassos } from '../modelo/passos'
import { decimal, type Relatorio } from '../modelo/relatorio'
import { parcelasPassos } from '../modelo/relatorioPassos'
import { CIMAS, PAREDES_QUARTO, type Documento, type LinhaCalculo, type Passos } from '../modelo/tipos'
import { t } from '../textos'
import { CampoNumero, CampoOpcional, CampoTexto } from './Campos'
import { Fonte } from './TabelaRelatorio'

const x = t.relatorios, p = x.passos
/** Escreve os índices em baixo: L’nT,w, ΔLw e Ln,w. */
const Indices = ({ texto }: { texto: string }) => <>{texto.split(/(L’nT,w|ΔLw|Ln,w)/).map((s, i) => (i % 2 ? <Fragment key={i}>{s.replace(/(nT,w|n,w|w)$/, '')}<sub>{/(nT,w|n,w|w)$/.exec(s)![0]}</sub></Fragment> : s))}</>
const Estado = ({ L, limite }: { L: number; limite: number }) => { const e = estadoPassos(L, limite); return <span className={`estado ${e}`}>{p.estados[e]}</span> }

export function SomPassos({ doc, linha, relato: { conta, opcoes }, rel, aoMudar }: { doc: Documento; linha: LinhaCalculo; relato: RelatoPassos; rel: Relatorio; aoMudar(p: Passos): void }) {
  const id = useId(), passos = linha.passos ?? {}, edificio = linha.legal?.edificio ?? 'habitacao', { L, limite, elastica } = conta, estado = L === null ? null : estadoPassos(L, limite)
  const mudar = (m: Passos) => aoMudar({ ...passos, ...m }), max = (v: number | undefined) => v && Math.min(v, 150)
  const daCamada: NonNullable<Passos['delta']> = { materialId: elastica?.material?.id ?? '', espessura: elastica?.espessura ?? 0 }, delta = passos.delta?.materialId === daCamada.materialId && passos.delta.espessura === daCamada.espessura ? passos.delta : daCamada
  const usar = (o: RelatoPassos['opcoes'][number]) => {
    const m = usarElastica(doc, linha, o.elastica)
    if (m && 'doc' in m) { useEditor.setState({ aviso: null }); useEditor.getState().alterarDesenho(m.doc) }
    else useEditor.setState({ aviso: m ? t.selecao.modelo.bloqueado : p.outroElemento })
  }
  return (
    <section className="condensacao passos" aria-labelledby={`${id}t`}>
      <h2 id={`${id}t`}>{rel.titulo}</h2>
      <div className="campos">
        {edificio !== 'servicos' && <div className="campo"><label htmlFor={`${id}c`}>{p.cima}</label><select id={`${id}c`} value={passos.cima ?? 'fogo'} onChange={(e) => mudar({ cima: e.target.value as Passos['cima'] })}>{CIMAS.map((c) => <option key={c} value={c}>{p.cimas[c]}</option>)}</select></div>}
        {conta.estado !== 'outra' && !conta.ensaio && <div className="campo"><label htmlFor={`${id}p`}>{p.paredes}</label><select id={`${id}p`} value={passos.paredes ?? 'tijolo150'} onChange={(e) => mudar({ paredes: e.target.value as Passos['paredes'] })}>{PAREDES_QUARTO.map((c) => <option key={c} value={c}>{`${p.tiposParede[c]}: ${MASSA_PAREDES[c]} kg/m²`}</option>)}</select></div>}
        <CampoNumero positivo limites={VOLUME} rotulo={p.volume} valor={conta.volume} aoMudar={(volume) => mudar({ volume })} />
      </div>
      {edificio === 'isolada' && <p className="nota">{p.moradia}</p>}
      <p className="resultado"><strong><Indices texto={rel.resultado} /></strong> {estado && <span className={`estado ${estado}`}>{rel.nota}</span>}</p>
      {rel.complemento && <p className="nota">{rel.complemento}</p>}
      <div className={`diferente ${estado === 'cumpre' ? 'bom' : estado === 'acima' ? 'mau' : ''}`} role="status">{rel.avisos.map((a) => <p key={a}><Indices texto={a} /></p>)}</div>
      {(conta.estado === 'outra' || conta.ensaio) && <div className="campos">
        <CampoOpcional positivo rotulo={p.valorEnsaio} valor={passos.ensaio?.valor} aoMudar={(valor) => mudar({ ensaio: { ...passos.ensaio, valor: max(valor) } })} />
        <CampoTexto opcional rotulo={p.fonte} sugestao={p.exemploEnsaio} valor={passos.ensaio?.fonte ?? ''} aoMudar={(fonte) => mudar({ ensaio: { ...passos.ensaio, fonte } })} />
      </div>}
      {elastica && !conta.tabelada && ['feito', 'semDelta'].includes(conta.estado) && <div className="campos">
        <CampoOpcional positivo rotulo={p.valorDelta} valor={delta.valor} aoMudar={(valor) => mudar({ delta: { ...delta, valor: max(valor) } })} />
        <CampoTexto opcional rotulo={p.fonte} sugestao={p.exemploDelta} valor={delta.fonte ?? ''} aoMudar={(fonte) => mudar({ delta: { ...delta, fonte } })} />
      </div>}
      {opcoes.length > 0 && <>
        <h3>{p.escolher}</h3>
        <p className="nota"><Indices texto={p.escolherNota} /></p>
        <table className="opcoes">
          <thead><tr><th scope="col">{p.camada}</th><th scope="col" className="num"><Indices texto="ΔLw" />, dB</th><th scope="col" className="num">{p.emBaixo}</th><th scope="col">{`${p.limiteDe} ${limite} dB`}</th><th /></tr></thead>
          <tbody>{opcoes.map((o) => { const n = `${o.material.nome}, ${formatarMm(o.elastica.espessura)} mm`; return (
            <tr key={n} className={o.atual ? 'atual' : undefined}><td>{n}</td><td className="num">{o.elastica.delta}</td><td className="num">{o.L === null ? '' : decimal(o.L, 0)}</td>
              <td>{o.L === null ? `${p.betonilhaMinima} ${o.elastica.betonilha} mm` : <Estado L={o.L} limite={limite} />}</td>
              <td className="num">{o.atual ? p.noDesenho : <button aria-label={`${p.usar}: ${n}`} onClick={() => usar(o)}>{p.usar}</button>}</td></tr>) })}</tbody>
        </table>
      </>}
      {L !== null && <>
        <h3>{rel.dados}</h3>
        <table className="parcelas">
          <thead><tr><th scope="col">{p.parcela}</th><th scope="col">{p.origem}</th><th scope="col" className="num">dB</th></tr></thead>
          <tbody>{parcelasPassos(conta, t).map((c) => <tr key={c.nome}><td><Indices texto={c.nome} /></td><td>{c.conta}{c.fonte && <small>{ligacaoDe(c.fonte) ? <Fonte texto={c.fonte} url={ligacaoDe(c.fonte)} /> : <Indices texto={c.fonte} />}</small>}</td><td className="num">{c.dB}</td></tr>)}</tbody>
          <tfoot><tr><td>{rel.total}</td><td /><td className="num">{rel.totais[0]}</td></tr></tfoot>
        </table>
      </>}
      <h3>{x.naoInclui}</h3>
      <ul>{rel.exclusoes.map((e) => <li key={e}>{e}</li>)}</ul>
    </section>
  )
}
