// Separador «Janela»: Uw da ficha ou estimado, comparado com o máximo legal no local da obra.
import { useId, useMemo } from 'react'
import { escreverSvg } from '../exportar/svg'
import { transformar } from '../modelo/desenho'
import { ligacaoDe, PORTARIA_JANELAS } from '../modelo/fontes'
import { JANELA_INICIAL, LIMITES, opcoesVidro, UF, UG, ufQueCumpre, type Janela as Conta } from '../modelo/janela'
import { decimal } from '../modelo/relatorio'
import { avisosJanela, exclusoesJanela, formasJanela, notaJanela, parcelasJanela } from '../modelo/relatorioJanela'
import { CAIXILHOS, PROTECOES, VIDROS, type Caixilho, type EscolhaJanela, type LinhaCalculo, type Protecao, type ValorComFonte, type Vidro } from '../modelo/tipos'
import { t } from '../textos'
import { CampoNumero, CampoOpcional, CampoTexto } from './Campos'
import { EscolhasLegais } from './Exigencias'
import { Fonte } from './TabelaRelatorio'

const r = t.relatorios, x = r.janelas, e = r.exigencias
const COR = { cumpre: 'cumpre', naoCumpre: 'acima', porConfirmar: '' } as const
const Resultado = ({ estado }: { estado: Conta['estado'] }) => <span className={`estado ${COR[estado]}`}>{x.resultados[estado]}</span>

export function AlcadoJanela({ janela: j }: { janela: EscolhaJanela }) {
  const src = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(escreverSvg(transformar(formasJanela(j, 100, 90), 1, 0, 95), 100, 100, x.titulo))}`, [j])
  return <><p className="nota">{x.alcado}</p><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMin meet" role="img" aria-label={`${x.titulo}: ${j.largura} × ${j.altura} mm`}><image href={src} width={100} height={100} /></svg></>
}

function Valor({ rotulo, valor, sugestao, aoMudar }: { rotulo: string; valor: ValorComFonte | undefined; sugestao?: string; aoMudar(v: ValorComFonte): void }) {
  const { min, max } = LIMITES.U
  return <><CampoOpcional positivo rotulo={`${rotulo}, W/(m²·K)`} sugestao={sugestao} valor={valor?.valor} aoMudar={(v) => aoMudar({ ...valor, valor: v === undefined ? undefined : Math.min(max, Math.max(min, v)) })} />
    {(!sugestao || valor?.valor !== undefined) && <CampoTexto opcional rotulo={`${x.fonteDo} ${rotulo}`} sugestao={x.exemploFonte} valor={valor?.fonte ?? ''} aoMudar={(fonte) => aoMudar({ ...valor, fonte })} />}</>
}

export function JuntarJanela({ horizontal, aoMudar }: { horizontal: boolean; aoMudar(j: EscolhaJanela): void }) {
  return <><p className="nota">{x.intro}</p><button className="principal" onClick={() => aoMudar({ ...JANELA_INICIAL, ...(horizontal ? { horizontal: true as const } : {}) })}>{x.juntar}</button></>
}

export function Janela({ conta: c, local, aoMudar, aoRetirar, aoAbrirLocal, comLinha }: { /** O local guarda-se na linha de cálculo do detalhe, se a tiver. */ comLinha: boolean; conta: Conta; local: Pick<LinhaCalculo, 'legal' | 'vapor'>; aoMudar(j: EscolhaJanela): void; aoRetirar(): void; aoAbrirLocal(): void }) {
  const id = useId(), j = c.escolha, mudar = (m: Partial<EscolhaJanela>) => aoMudar({ ...j, ...m }), servicos = c.legal.edificio === 'servicos'
  const opcoes = useMemo(() => (c.areas ? opcoesVidro(c, local) : []), [c, local]), parcelas = parcelasJanela(c, t), protegida = !!j.protecao && !j.horizontal
  const escolher = (chave: string, rotulo: string, valor: string, lista: readonly (readonly [string, string])[], fazer: (v: string) => void) => <div className="campo"><label htmlFor={id + chave}>{rotulo}</label><select id={id + chave} value={valor} onChange={(ev) => fazer(ev.target.value)}>{lista.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>
  return <section className="condensacao passos janela" aria-label={x.titulo}>
    <p className="resultado"><strong>{c.U === null ? x.porCalcular : `${c.media === null ? 'Uw' : x.diaNoite} = ${decimal(c.U, 2)} W/(m²·K)`}</strong> <span>{notaJanela(c, t)}</span></p>
    <p className="maximo">{c.max !== null && <><Resultado estado={c.estado} />{`. ${e.maximo} ${decimal(c.max, 2)} W/(m²·°C), ${e.naZona} I${c.zona}${c.lugar && !c.legal.zona ? ` (${c.lugar.concelho}, ${decimal(c.lugar.altitude!, 0)} m)` : ''}. ${e.edificios[c.legal.edificio]}. `}</>}{comLinha && <button className="simples" onClick={aoAbrirLocal}>{c.max === null ? e.escolherLocal : e.mudarLocal}</button>}</p>
    {avisosJanela(c, t).map((a) => <div key={a} className="diferente" role="status"><p>{a}</p></div>)}
    <h3>{x.origem}</h3>
    <div className="segmentos" role="group" aria-label={x.origem}>{(['ficha', 'pecas'] as const).map((m) => <button key={m} aria-pressed={j.modo === m} onClick={() => mudar({ modo: m })}>{x.modos[m]}</button>)}</div>
    {j.modo === 'ficha' ? <div className="campos"><Valor rotulo="Uw" valor={j.Uw} aoMudar={(Uw) => mudar({ Uw })} /></div> : <>
      <div className="campos">
        <CampoNumero positivo rotulo={x.largura} valor={j.largura} limites={LIMITES.largura} aoMudar={(largura) => mudar({ largura })} /><CampoNumero positivo rotulo={x.altura} valor={j.altura} limites={LIMITES.altura} aoMudar={(altura) => mudar({ altura })} />
        <CampoNumero positivo rotulo={x.vidrosLado} valor={j.vidros} limites={LIMITES.vidros} aoMudar={(v) => mudar({ vidros: Math.round(v) })} /><CampoNumero positivo rotulo={x.aro} valor={j.aro} limites={LIMITES.aro} aoMudar={(aro) => mudar({ aro })} />
      </div>
      <div className="campos">{escolher('v', x.vidro, j.vidro, VIDROS.map((v) => [v, x.vidros[v]] as const), (v) => mudar({ vidro: v as Vidro }))}{j.vidro === 'ficha' && <Valor rotulo="Ug" valor={j.Ug} aoMudar={(Ug) => mudar({ Ug })} />}</div>
      {/* O Uf escrito é do caixilho anterior: não passa para outro */}
      <div className="campos">{escolher('c', x.caixilho, j.caixilho, CAIXILHOS.map((v) => [v, x.caixilhos[v]] as const), (v) => mudar({ caixilho: v as Caixilho, Uf: undefined }))}<Valor key={j.caixilho} rotulo="Uf" valor={j.Uf} sugestao={UF[j.caixilho] === undefined ? undefined : decimal(UF[j.caixilho]!, 1)} aoMudar={(Uf) => mudar({ Uf })} /></div>
    </>}
    <div className="campos">{escolher('p', x.posicao, j.horizontal ? 'h' : 'v', [['v', x.posicoes.v], ['h', x.posicoes.h]], (v) => mudar({ horizontal: v === 'h' ? true : undefined }))}
      {!j.horizontal && escolher('n', x.protecao, j.protecao ?? '', [['', x.nenhuma], ...PROTECOES.map((v) => [v, x.protecoes[v]] as const)], (v) => mudar({ protecao: (v || undefined) as Protecao | undefined }))}</div>
    {protegida && <p className="nota">{servicos ? x.notaServicos : x.notaCasa}</p>}
    {opcoes.length > 0 && <><h3>{x.queVidro}</h3>
      <table className="opcoes">
        <thead><tr><th scope="col">{x.vidro}</th><th scope="col" className="num">Ug</th><th scope="col" className="num">{x.ufCumpre}</th><th scope="col" className="num">{protegida && !servicos ? x.diaNoite : 'Uw'}</th><th scope="col">{c.max === null ? '' : `${r.chuvas.maximoDe} ${decimal(c.max, 2)}`}</th><th /></tr></thead>
        <tbody>{opcoes.map(({ vidro: v, conta: o }) => { const uf = ufQueCumpre(o); return <tr key={v} className={v === j.vidro ? 'atual' : undefined}><td>{x.vidros[v]}</td><td className="num">{decimal(v === 'ficha' ? c.Ug! : UG[v], 1)}</td><td className="num">{c.max === null ? '' : uf === null ? x.naoChega : `${x.ate} ${decimal(uf, 1)}`}</td><td className="num">{o.U === null ? '' : decimal(o.U, 2)}</td><td>{o.U !== null && c.max !== null && <Resultado estado={o.estado} />}</td>
          <td className="num">{v === j.vidro ? x.escolhido : <button aria-label={`${r.passos.usar}: ${x.vidros[v]}`} onClick={() => mudar({ vidro: v })}>{r.passos.usar}</button>}</td></tr> })}</tbody>
      </table></>}
    {parcelas.length > 0 && <><h3>{x.como}</h3>
      <table className="parcelas">
        <thead><tr><th scope="col">{r.passos.parcela}</th><th scope="col">{r.passos.origem}</th><th scope="col" className="num">{r.passos.valor}</th></tr></thead>
        <tbody>{parcelas.map((q) => <tr key={q.nome}><td>{q.nome}</td><td>{q.conta}<small><Fonte texto={q.fonte} url={ligacaoDe(q.fonte)} /></small></td><td className="num">{q.valor}</td></tr>)}</tbody>
      </table></>}
    {!comLinha && <><h3>{x.local}</h3><EscolhasLegais conta={c} aoMudar={(legal) => mudar({ legal })} /></>}
    <h3>{r.naoInclui}</h3>
    <ul>{exclusoesJanela(c, t).map((s) => <li key={s}>{s}</li>)}</ul>
    <p className="nota">{x.maximo} <Fonte texto={PORTARIA_JANELAS} url={ligacaoDe(PORTARIA_JANELAS)} />.</p>
    <button className="simples" onClick={aoRetirar}>{x.retirar}</button>
  </section>
}
