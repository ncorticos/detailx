// Secção da chuva na cobertura invertida, no separador «Térmica»: escolhas, espessuras de XPS e a conta por parcelas.
import { useId, useMemo } from 'react'
import { useEditor } from '../estado/editor'
import { CHUVA_LIMITES, FX_LIMITES, opcoesChuva, usarEspessura, type Chuva as Conta } from '../modelo/chuva'
import { dentroDe } from '../modelo/exigencias'
import { ligacaoDe } from '../modelo/fontes'
import { formatarMm } from '../modelo/numeros'
import { decimal } from '../modelo/relatorio'
import { avisoChuva, parcelasChuva } from '../modelo/relatorioChuva'
import type { Termica } from '../modelo/termica'
import { JUNTAS, type Documento, type EscolhaChuva, type Juntas, type LinhaCalculo } from '../modelo/tipos'
import { t } from '../textos'
import { CampoOpcional, CampoTexto } from './Campos'
import { Fonte } from './TabelaRelatorio'

const x = t.relatorios, c = x.chuvas, a = t.selecao.modelo
const entre = (v: number | undefined, { min, max }: { min: number; max: number }) => (v === undefined ? undefined : Math.min(max, Math.max(min, v)))

export function Chuva({ doc, linha, termica, conta, max, aoMudar }: { doc: Documento; linha: LinhaCalculo; termica: Termica; conta: Conta; /** U máximo no local da obra. */ max: number | null; aoMudar(e: EscolhaChuva): void }) {
  const id = useId(), escolha = linha.chuva ?? {}, { p } = conta, mudar = (e: EscolhaChuva) => aoMudar({ ...escolha, ...e })
  const { camada } = conta, de = camada === null ? 0 : termica.camadas[camada].espessura
  const opcoes = useMemo(() => opcoesChuva(termica, conta).map((o) => ({ ...o, feito: o.atual ? null : usarEspessura(doc, linha, de, o.espessura, t) })), [doc, linha, termica, conta, de])
  const usar = ({ feito: f }: (typeof opcoes)[number]) => {
    const { alterarDesenho } = useEditor.getState()
    if (f?.tipo === 'peca') { alterarDesenho(f.doc); useEditor.setState({ aviso: c.soPeca }) }
    else if (f?.tipo === 'modelo' && !f.feito.bloqueado) { alterarDesenho(f.feito.doc); useEditor.setState({ aviso: [`${t.modelos.parametros[f.parametro]}: ${a.acompanhou}`, ...(f.feito.mexidas ? [a.mexidas] : []), ...(f.feito.acrescentados ? [a.acrescentados] : [])].join(' ') }) }
    else useEditor.setState({ aviso: a.bloqueado })
  }
  if (conta.estado === 'outroIsolante') return null
  return (
    <section className="condensacao passos" aria-labelledby={`${id}t`}>
      <h2 id={`${id}t`}>{c.titulo}</h2>
      <p className="nota">{c.explica}</p>
      <div className="campos">
        <div className="campo"><label htmlFor={`${id}j`}>{c.placas}</label><select id={`${id}j`} value={conta.juntas} onChange={(e) => mudar({ juntas: e.target.value as Juntas })}>{JUNTAS.map((j) => <option key={j} value={j}>{c.juntas[j]}</option>)}</select></div>
        {conta.juntas === 'ensaio' && <>
          <CampoOpcional rotulo={c.doEnsaio} valor={escolha.ensaio?.valor} aoMudar={(valor) => mudar({ ensaio: { ...escolha.ensaio, valor: entre(valor, FX_LIMITES) } })} />
          <CampoTexto opcional rotulo={c.fonte} sugestao={c.exemploEnsaio} valor={escolha.ensaio?.fonte ?? ''} aoMudar={(fonte) => mudar({ ensaio: { ...escolha.ensaio, fonte } })} />
        </>}
      </div>
      {avisoChuva(conta, t).map((s) => <div key={s} className="diferente" role="status"><p>{s}</p></div>)}
      <div className="campos">
        <CampoOpcional positivo rotulo={c.chuva} sugestao={decimal(p.valor, 1)} valor={escolha.precipitacao?.valor} aoMudar={(valor) => mudar({ precipitacao: { ...escolha.precipitacao, valor: entre(valor, CHUVA_LIMITES) } })} />
        {p.de === 'escrita' && <CampoTexto opcional rotulo={c.fonte} sugestao={c.exemploChuva} valor={escolha.precipitacao?.fonte ?? ''} aoMudar={(fonte) => mudar({ precipitacao: { ...escolha.precipitacao, fonte } })} />}
      </div>
      <p className="nota">{`${c.origens[p.de].replace('{c}', p.cidade ?? '').replace('{p}', decimal(p.valor, 1))}${linha.legal?.concelho && p.de === 'cidade' && p.cidade !== linha.legal.concelho ? ` ${c.outraCidade.replace('{c}', linha.legal.concelho)}` : ''} ${c.ipma}`}</p>
      {opcoes.length > 0 && <>
        <h3>{c.espessuras}</h3>
        <table className="opcoes">
          <thead><tr><th scope="col">XPS</th><th scope="col" className="num">{c.semChuva}</th><th scope="col" className="num">{c.comChuva}</th><th scope="col">{max === null ? '' : `${c.maximoDe} ${decimal(max, 2)}`}</th><th /></tr></thead>
          <tbody>{opcoes.map((o) => { const mm = `${formatarMm(o.espessura)} mm`, dentro = max !== null && o.comChuva !== null && dentroDe(o.comChuva, max), estado = dentro ? 'cumpre' : 'naoCumpre'; return (
            <tr key={mm} className={o.atual ? 'atual' : undefined}><td>{mm}</td><td className="num">{decimal(o.semChuva, 2)}</td><td className="num">{o.comChuva === null ? '' : decimal(o.comChuva, 2)}</td>
              <td>{max !== null && o.comChuva !== null && <span className={`estado ${dentro ? 'cumpre' : 'acima'}`}>{x.exigencias.resultados[estado]}</span>}</td>
              <td className="num">{o.atual ? x.passos.noDesenho : !o.feito ? '' : o.feito.tipo === 'limites' ? c.foraDoModelo : <button aria-label={`${x.passos.usar}: ${mm}`} onClick={() => usar(o)}>{x.passos.usar}</button>}</td></tr>) })}</tbody>
        </table>
      </>}
      {conta.delta !== null && <>
        <h3>{x.passos.como}</h3>
        <table className="parcelas">
          <thead><tr><th scope="col">{x.passos.parcela}</th><th scope="col">{x.passos.origem}</th><th scope="col" className="num">{x.passos.valor}</th></tr></thead>
          <tbody>{parcelasChuva(conta, t).map((q) => <tr key={q.nome}><td>{q.nome}</td><td>{q.conta}{q.fonte && <small>{ligacaoDe(q.fonte) ? <Fonte texto={q.fonte} url={ligacaoDe(q.fonte)} /> : q.fonte}</small>}</td><td className="num">{q.valor}</td></tr>)}</tbody>
          <tfoot><tr><td>{c.total}</td><td /><td className="num">{decimal(conta.U, 3)}</td></tr></tfoot>
        </table>
      </>}
      <h3>{x.naoInclui}</h3>
      <ul>{c.exclusoes.map((e) => <li key={e}>{e}</li>)}</ul>
    </section>
  )
}
