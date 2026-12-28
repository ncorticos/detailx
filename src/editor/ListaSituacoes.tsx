// Lista das situações do catálogo, com filtro por tipo de ligação e por parede.
import { useMemo, useState } from 'react'
import { desenhosDe, enderecoFicha, ligacoes, type Escolha, type NomeEixo, type TipoLigacao } from '../modelo/catalogo'
import { t } from '../textos'

const x = t.catalogo
/** O que distingue a situação, sem a parede nem as medidas. */
/** Opções que se percebem sem o nome da pergunta, como «com viga». */
const CLARAS = ['viga', 'teto', 'capoto', 'corte', 'cobertura', 'bloco', 'sitio', 'revestimento', 'desvao']
export const resto = (l: TipoLigacao, e: Escolha) => l.eixos(e).flatMap(([k, o]) => (k !== 'parede' && k !== 'isolamento' && o.length > 1 ? [CLARAS.includes(k) ? x.opcoes[k][e[k]!] : `${x.eixos[k as NomeEixo]}: ${x.opcoes[k][e[k]!].toLowerCase()}`] : [])).join('. ')

export function ListaSituacoes({ aoVer, aoVoltar }: { aoVer(tipo: TipoLigacao, escolha: Escolha): void; aoVoltar(): void }) {
  const [tipo, setTipo] = useState(''), [parede, setParede] = useState('')
  const todas = useMemo(() => ligacoes.flatMap((l) => desenhosDe(l).map((s) => ({ l, ...s }))), [])
  const vistas = todas.filter((s) => (!tipo || s.l.id === tipo) && (!parede || s.escolha.parede === parede))
  return (
    <section role="main" className="pagina galeria situacoes" aria-labelledby="titulo-situacoes">
      <div className="topo"><h1 id="titulo-situacoes">{x.tituloLista}</h1><button autoFocus onClick={aoVoltar}>{x.desenhos}</button></div>
      <p className="nota">{x.notaLista}</p>
      <div className="por-grupo">
        <select aria-label={x.tipo} value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">{x.todosTipos}</option>{ligacoes.map((l) => <option key={l.id} value={l.id}>{x.lista[l.id].nome}</option>)}</select>
        <select aria-label={x.eixos.parede} value={parede} onChange={(e) => setParede(e.target.value)}><option value="">{x.todasParedes}</option>{Object.entries(x.opcoes.parede).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <span className="nota" role="status">{x.contagem.replace('{n}', String(vistas.length)).replace('{m}', String(todas.length))}</span></div>
      <table><thead><tr><th scope="col">{x.tipo}</th><th scope="col">{x.eixos.parede}</th><th scope="col">{x.escolher}</th><th scope="col">{x.colunaFicha}</th></tr></thead>
        <tbody>{vistas.map(({ l, escolha, ficha }) => (
          <tr key={JSON.stringify([l.id, escolha])}><td>{x.lista[l.id].nome}</td><td>{x.opcoes.parede[escolha.parede!]}</td><td><button className="simples" onClick={() => aoVer(l, escolha)}>{resto(l, escolha) || x.ver}</button></td><td>{ficha === null ? x.semFichaCurto : <a href={enderecoFicha(ficha)} target="_blank" rel="noopener noreferrer">{x.ficha}</a>}</td></tr>
        ))}</tbody></table>
    </section>
  )
}
