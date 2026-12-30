// Escolher uma situação do catálogo de pontes térmicas: parede, pilar e isolamento, com o desenho à vista.
import { useId, useMemo, useState } from 'react'
import { useEditor } from '../estado/editor'
import { acertar, ajustesDe, criarSituacao, enderecoFicha, type Eixo, type Escolha, type NomeEixo, type TipoLigacao } from '../modelo/catalogo'
import { construirLegenda } from '../modelo/legenda'
import { material } from '../modelo/materiais'
import { t } from '../textos'
import { ContaPsi, VistasPonte } from './ContaPsi'
import { usePsi } from './usePsi'
import type { VistaPonte } from '../modelo/ponteTermica'
import { ItensLegenda } from './ItensLegenda'
import { Previsao } from './Previsao'

const x = t.catalogo

export const dizerOpcao = (k: NomeEixo, v: string) => x.opcoes[k]?.[v] ?? (/^\d+$/.test(v) ? v : material(v, []).nome)
/** O que se pode escolher. No painel estreito, a parede é uma lista de abrir. */
export function Eixos({ tipo, escolha, aoMudar, curto: curtos }: { tipo: TipoLigacao; escolha: Escolha; aoMudar(e: Escolha): void; curto?: boolean }) {
  const id = useId()
  const ajustes = ajustesDe(tipo, escolha), todos: Eixo[] = [...tipo.eixos(escolha).filter(([, o]) => o.length > 1), ...ajustes]
  return (
    <>{todos.map(([k, base, inicial = base[0]]) => {
      // Uma medida escrita à mão ou lida de uma descrição pode não estar entre as que se oferecem
      const atual = escolha[k] ?? inicial, opcoes = base.includes(atual) ? base : [...base, atual].sort((a, b) => +a - +b), curto = curtos || ajustes.some(([a]) => a === k)
      const dizer = (v: string) => dizerOpcao(k, v), mudar = (v: string) => aoMudar(acertar(tipo, { ...escolha, [k]: v })), numeros = k === 'isolamento'
      if (curto && !numeros) return <div key={k} className="campo"><label htmlFor={`${id}-${k}`}>{x.eixos[k]}</label><select id={`${id}-${k}`} value={atual} onChange={(e) => mudar(e.target.value)}>{opcoes.map((v) => <option key={v} value={v}>{dizer(v)}</option>)}</select></div>
      return (
        <div key={k} className="eixo"><h2 id={`${id}-${k}`}>{x.eixos[k]}</h2>
          <div className={numeros ? 'segmentos' : 'empilhados'} role="group" aria-labelledby={`${id}-${k}`}>{opcoes.map((v) => <button key={v} aria-pressed={v === atual} onClick={() => mudar(v)}>{dizer(v)}</button>)}</div></div>
      )
    })}</>
  )
}
export function Ficha({ tipo, escolha }: { tipo: TipoLigacao; escolha: Escolha }) {
  const n = tipo.ficha(escolha)
  return (
    <>
      {n === null && <p className="diferente">{x.semFicha}</p>}
      <p><a href={enderecoFicha(n ?? tipo.pagina)} target="_blank" rel="noopener noreferrer">{n === null ? x.maisParecida : x.fichaLonga}</a></p>
      {n !== null && <p className="nota">{x.fontes}</p>}
    </>
  )
}

export function EscolherSituacao({ tipo, partida, aoVoltar, aoUsar }: { tipo: TipoLigacao; partida: Escolha; aoVoltar(): void; aoUsar(): void }) {
  const [escolha, setEscolha] = useState(() => acertar(tipo, partida)), [vista, setVista] = useState<VistaPonte>('ponte')
  const doc = useMemo(() => criarSituacao(tipo, escolha, t), [tipo, escolha]), legenda = useMemo(() => construirLegenda(doc), [doc]), psi = usePsi(vista === 'temperaturas' ? doc : null)
  const { chave } = tipo.explicar(escolha)
  return (
    <section role="main" className="pagina medir" aria-labelledby="titulo-modelo">
      <Previsao doc={doc} comPonte={vista !== 'desenho'} temperaturas={psi?.ok ? psi.valor : undefined} />
      <div className="lateral situacao">
        <button className="simples" autoFocus onClick={aoVoltar}>{t.modelos.voltar}</button>
        <h1 id="titulo-modelo">{x.lista[tipo.id].nome}</h1>
        <p className="nota">{tipo.situacoes === 1 ? x.umaSituacao : x.situacoes.replace('{n}', String(tipo.situacoes))}</p>
        <Eixos tipo={tipo} escolha={escolha} aoMudar={setEscolha} />
        <VistasPonte vista={vista} aoMudar={setVista} />{vista === 'temperaturas' && <p className="nota">{t.ponte.linhas}</p>}
        <ContaPsi doc={doc} />
        <p aria-live="polite">{x.explicacoes[chave].porque}</p>
        <Ficha tipo={tipo} escolha={escolha} />
        <button className="principal" onClick={() => { useEditor.getState().novoDetalhe(doc); aoUsar() }}>{t.modelos.usar}</button>
        <p className="nota">{t.modelos.aviso} {t.modelos.depois}</p>
        <ItensLegenda legenda={legenda} />
      </div>
    </section>
  )
}
