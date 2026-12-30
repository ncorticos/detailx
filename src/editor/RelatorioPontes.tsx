// Separador «Pontes térmicas» dos relatórios: comprimento, ψ e referência de cada ligação do projeto.
import { useState } from 'react'
import { useEditor } from '../estado/editor'
import { ligacaoDe } from '../modelo/fontes'
import { CATALOGO_PTL } from '../modelo/ponteTermica'
import { nomeCompleto } from '../modelo/projeto'
import { formatarValor } from '../modelo/numeros'
import { decimal } from '../modelo/relatorio'
import type { Relatorio } from '../modelo/relatorio'
import { contaPsi, type Ligacao } from '../modelo/relatorioPontes'
import type { Psi } from '../modelo/tipos'
import { t } from '../textos'
import { CampoOpcional, CampoTexto } from './Campos'

const x = t.relatorios, s = x.pontesTermicas

export function RelatorioPontes({ ligacoes, rel }: { ligacoes: Ligacao[]; rel: Relatorio }) {
  const { detalhes } = useEditor((e) => e.projeto), { definirPsi } = useEditor.getState()
  const [junta, setJunta] = useState('')
  const fora = detalhes.filter((d) => !contaPsi(d) && d.objetos.length), escolhido = fora.find((d) => d.id === junta) ?? fora[0]
  const mudar = (l: Ligacao, m: Partial<Psi>) => definirPsi(l.detalhe.id, { ...l.psi, ...m })
  const de = (nome: string, l: Ligacao) => `${nome}, ${l.detalhe.codigo}`
  return (
    <>
      {!ligacoes.length ? <p className="nota">{s.nenhuma}</p> : <>
        <p className="resultado"><strong>{rel.resultado}</strong> <span>{rel.nota}</span></p>
        <p className="nota">{rel.complemento}</p>
        <table className="psi">
          <thead><tr><th scope="col">{s.ligacao}</th><th scope="col">{s.comprimento}<br />m</th><th scope="col">ψ<br />W/(m·K)</th><th scope="col">{s.referencia}</th><th scope="col">{s.isolamentoFicha}<br />mm</th><th scope="col" className="num">{s.perda}<br />W/K</th></tr></thead>
          <tbody>{ligacoes.map((l) => (
            <tr key={l.detalhe.id} className={l.perda === null ? 'falta' : undefined}>
              <td>{nomeCompleto(l.detalhe)}<small><a href={l.catalogo} target="_blank" rel="noopener noreferrer">{s.procurar}</a> <button className="simples" aria-label={`${s.naoContar}: ${nomeCompleto(l.detalhe)}`} onClick={() => definirPsi(l.detalhe.id, { ...l.psi, fora: true })}>{s.naoContar}</button></small></td>
              <td><CampoOpcional oculto positivo sugestao={s.vazio} rotulo={de(s.comprimento, l)} valor={l.psi.comprimento} aoMudar={(comprimento) => mudar(l, { comprimento })} /></td>
              <td><CampoOpcional oculto sugestao={l.calculado === undefined ? s.vazio : formatarValor(l.calculado)} rotulo={de('ψ', l)} valor={l.psi.valor} aoMudar={(valor) => mudar(l, { valor })} /></td>
              <td><CampoTexto oculto opcional rotulo={de(s.referencia, l)} sugestao={l.calculado === undefined ? s.exemploReferencia : s.calculado} valor={l.psi.referencia ?? ''} aoMudar={(r) => mudar(l, { referencia: r || undefined })} /></td>
              <td><CampoOpcional oculto positivo rotulo={de(s.isolamentoFicha, l)} valor={l.psi.isolamento} aoMudar={(isolamento) => mudar(l, { isolamento })} /></td>
              <td className="num">{l.perda === null ? t.materiais.porPreencher : decimal(l.perda, 2)}</td>
            </tr>
          ))}</tbody>
          <tfoot><tr><td colSpan={5}>{rel.total}</td><td className="num">{rel.totais[2]}</td></tr></tfoot>
        </table>
        {rel.avisos.map((a) => <p key={a} className="diferente">{a}</p>)}
      </>}
      {escolhido && <div className="linha juntar"><label>{s.juntar} <select value={escolhido.id} onChange={(e) => setJunta(e.target.value)}>{fora.map((d) => <option key={d.id} value={d.id}>{nomeCompleto(d)}</option>)}</select></label>
        <button onClick={() => { const { fora: _, ...resto } = escolhido.psi ?? {}; definirPsi(escolhido.id, resto) }}>{s.contar}</button></div>}
      {ligacoes.length > 0 && <>
        <h2>{x.formula}</h2><div className="formula">{rel.formula.map((f) => <div key={f}>{f}</div>)}</div>
        <h2>{s.fonteTitulo}</h2><p>{s.fonte} <a href={CATALOGO_PTL} target="_blank" rel="noopener noreferrer">{s.abrirCatalogo}</a></p><p>{s.defeito} <a href={ligacaoDe('Manual SCE')!} target="_blank" rel="noopener noreferrer">{s.abrirManual}</a></p>
        <h2>{x.naoInclui}</h2><ul>{rel.exclusoes.map((e) => <li key={e}>{e}</li>)}</ul>
      </>}
    </>
  )
}
