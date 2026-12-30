// Escolhas de que dependem as exigências legais, e o U das soluções comparado com o máximo.
import { Fragment, useId, useMemo } from 'react'
import { compararSolucoes } from '../modelo/comparaU'
import { ALTITUDE_MAX, CONCELHOS, nutsDe } from '../modelo/concelhos'
import { resumoU, type EstadoU, type Exigencias as Conta } from '../modelo/exigencias'
import { decimal } from '../modelo/relatorio'
import { estadoSol } from '../modelo/relatorioSol'
import { ALTURAS, EDIFICIOS, ZONAS, type Altura, type Edificio, type Legal, type Projeto, type Zona } from '../modelo/tipos'
import { t } from '../textos'
import { CampoOpcional } from './Campos'

const x = t.relatorios.exigencias

export function EscolhasLegais({ conta: { legal, lugar, inverno }, aoMudar }: { conta: Pick<Conta, 'legal' | 'lugar' | 'inverno'>; aoMudar(l: Legal): void }) {
  const id = useId(), { zona: _, ...semZona } = legal, { concelho: _c, ...semConcelho } = legal, { altitude: _a, ...semAltitude } = legal, regiao = (c: string) => `${c} (${nutsDe(c)})`
  return <>
    <div className="campos-legais">
      <div className="campo"><label htmlFor={`${id}e`}>{x.edificio}</label><select id={`${id}e`} value={legal.edificio} onChange={(e) => aoMudar({ ...legal, edificio: e.target.value as Edificio })}>{EDIFICIOS.map((k) => <option key={k} value={k}>{x.edificios[k]}</option>)}</select></div>
      <div className="campo"><label htmlFor={`${id}a`}>{x.altura}</label><select id={`${id}a`} value={legal.altura} onChange={(e) => aoMudar({ ...legal, altura: e.target.value as Altura })}>{ALTURAS.map((k) => <option key={k} value={k}>{x.alturas[k]}</option>)}</select></div>
      <div className="campo"><label htmlFor={`${id}c`}>{x.concelho}</label><select id={`${id}c`} value={legal.concelho ?? ''} onChange={(e) => aoMudar(e.target.value ? { ...legal, concelho: e.target.value } : semConcelho)}>
        <option value="">{!legal.concelho && lugar ? `${x.daCidade}: ${regiao(lugar.concelho)}` : legal.concelho ? x.daCidade : x.escolher}</option>{CONCELHOS.map((c) => <option key={c} value={c}>{regiao(c)}</option>)}</select></div>
      <CampoOpcional rotulo={x.altitude} valor={legal.altitude} sugestao={lugar?.daCidade ? String(lugar.altitude) : undefined} aoMudar={(v) => aoMudar(v === undefined ? semAltitude : { ...legal, altitude: Math.min(ALTITUDE_MAX, Math.max(0, v)) })} />
      <div className="campo"><label htmlFor={`${id}z`}>{x.zona}</label><select id={`${id}z`} value={legal.zona ?? ''} onChange={(e) => aoMudar(e.target.value ? { ...semZona, zona: Number(e.target.value) as Zona } : semZona)}>
        <option value="">{inverno ? `${x.doLocal}: I${inverno.zona}` : x.escolher}</option>{ZONAS.map((z) => <option key={z} value={z}>{`I${z}`}</option>)}</select></div>
    </div>
    <p className="nota">{x.notaEscolhas}</p>
  </>
}

const COR: Record<EstadoU, string> = { cumpre: 'cumpre', naoCumpre: 'acima', depende: 'junto', porConfirmar: '' }
const Resultado = ({ estado }: { estado: EstadoU }) => <span className={`estado ${COR[estado]}`}>{x.resultados[estado]}</span>

/** Por baixo do U, no separador «Térmica»: o máximo legal no local da obra. */
export function MaximoLegal({ conta, aoAbrir }: { conta: Conta; aoAbrir(): void }) {
  const r = resumoU(conta), { lugar, zona, legal } = conta
  if (conta.terreno) return null
  return <p className="maximo">{r ? <><Resultado estado={r.estado} />{`. ${x.maximo} ${decimal(r.max, 2)} W/(m²·°C), ${x.naZona} I${zona}${lugar && !legal.zona ? ` (${lugar.concelho}, ${decimal(lugar.altitude!, 0)} m)` : ''}. `}</> : `${lugar ? x.semAltitude : x.semZona} `}<button className="simples" onClick={aoAbrir}>{r ? x.mudarLocal : x.escolherLocal}</button></p>
}

/** Todas as soluções do projeto, cada uma com o seu máximo. */
export function ComparaSolucoes({ projeto, atual, aoEscolher }: { projeto: Projeto; atual: string; aoEscolher(detalhe: string, linha: string): void }) {
  const todas = useMemo(() => compararSolucoes(projeto), [projeto])
  if (todas.length < 2) return null
  const comChuva = todas.some((s) => s.conta.chuva?.delta), comJanela = todas.some((s) => s.janela)
  return <><h2>{x.solucoes}</h2>
    <table className="solucoes">
      <thead><tr><th scope="col">{x.solucao}</th><th scope="col">{x.local}</th>{comJanela && <th scope="col">{x.exigencia}</th>}{comChuva && <th scope="col" className="num">{t.relatorios.chuvas.semChuva}<br />W/(m²·°C)</th>}<th scope="col" className="num">{comJanela ? <>{t.relatorios.passos.valor}</> : comChuva ? <>{t.relatorios.chuvas.comChuva}<br />W/(m²·°C)</> : <>U<br />W/(m²·°C)</>}</th><th scope="col" className="num">{x.maximoCurto}{!comJanela && <><br />W/(m²·°C)</>}</th><th scope="col">{x.resultado}</th></tr></thead>
      <tbody>{todas.map(({ detalheId, linhaId, nome, ordem, conta: c, janela, resumo }) => <Fragment key={detalheId + linhaId}><tr className={detalheId + linhaId === atual ? 'atual' : undefined}>
        <td rowSpan={janela ? 2 : 1}><button className="simples" onClick={() => aoEscolher(detalheId, linhaId)}>{ordem ? `${nome}, ${t.relatorios.linha.toLowerCase()} ${ordem}` : janela ? `${nome}, ${x.janela}` : nome}</button></td>
        <td>{[c.lugar?.concelho, c.zona && `I${c.zona}`].filter(Boolean).join(', ')}</td>{comJanela && <td>{janela ? (janela.media === null ? 'Uw' : `Uw ${x.diaNoite}`) : comChuva ? t.relatorios.chuvas.comChuva : 'U'}, W/(m²·°C)</td>}{comChuva && <td className="num">{c.U === null ? '' : decimal(c.chuva?.delta ? c.U - c.chuva.delta : c.U, 2)}</td>}<td className="num">{c.U === null ? '' : decimal(c.U, 2)}</td><td className="num">{resumo && decimal(resumo.max, 2)}</td>
        <td>{resumo ? (janela ? <span className={`estado ${COR[janela.estado]}`}>{t.relatorios.janelas.resultados[janela.estado]}</span> : <Resultado estado={resumo.estado} />) : c.terreno ? x.noTerreno : x.semComparacao}</td></tr>
        {janela && <tr className={detalheId + linhaId === atual ? 'atual' : undefined}><td>{[c.lugar?.concelho, janela.sol.verao && `V${janela.sol.verao.zona}`].filter(Boolean).join(', ')}</td><td>{t.relatorios.janelas.sol.verao}</td>{comChuva && <td />}<td className="num">{janela.sol.valor !== null && decimal(janela.sol.valor, 2)}</td><td className="num">{janela.sol.max !== null && !janela.sol.isenta && decimal(janela.sol.max, 2)}</td><td><span className={`estado ${COR[janela.sol.estado]}`}>{estadoSol(janela, t)}</span></td></tr>}</Fragment>)}</tbody>
    </table></>
}
