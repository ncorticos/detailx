// Tabela de um relatório: camadas com a fonte de cada valor e atalho para preencher o que falta.
import type { LinhaRelatorio, Relatorio } from '../modelo/relatorio'
import { t } from '../textos'

const x = t.relatorios
export const Fonte = ({ texto, url }: { texto: string; url: string | null }) => (url ? <a href={url} target="_blank" rel="noopener noreferrer">{texto}</a> : <>{texto}</>)

export function TabelaRelatorio({ rel, aoPreencher }: { rel: Relatorio; aoPreencher(l: LinhaRelatorio): void }) {
  return (
    <table>
      <thead><tr><th scope="col" className="num">{x.numero}</th><th scope="col">{rel.colunaNome}</th>{rel.colunas.map(([nome, unidade]) => <th key={nome} scope="col" className="num">{nome}<br />{unidade}</th>)}</tr></thead>
      <tbody>{rel.linhas.map((l, i) => (
        <tr key={i} className={l.falta ? 'falta' : undefined}>
          <td className="num">{l.numero}</td>
          <td>{l.nome}<small>{l.fonte && <Fonte texto={l.fonte} url={l.ligacao} />}{l.preencher && <> <button className="simples" aria-label={`${x.preencher}: ${l.nome}`} onClick={() => aoPreencher(l)}>{x.preencher}</button></>}</small></td>
          {l.valores.map((v, j) => <td key={j} className="num">{v}</td>)}
        </tr>
      ))}</tbody>
      <tfoot><tr><td /><td>{rel.total}</td>{rel.totais.map((v, j) => <td key={j} className="num">{v}</td>)}</tr></tfoot>
    </table>
  )
}
