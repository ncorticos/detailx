// Separador «Janela»: Uw e sol no verão, comparados com os máximos legais no local da obra.
import { useId, useMemo } from 'react'
import { escreverSvg } from '../exportar/svg'
import { transformar } from '../modelo/desenho'
import { formasSombra, PAREDE_EXEMPLO, type CamadaParede } from '../modelo/desenhoJanela'
import { ligacaoDe, PORTARIA_JANELAS, PORTARIA_SOL } from '../modelo/fontes'
import { JANELA_INICIAL, LIMITES, opcoesProtecao, opcoesVidro, UF, UG, ufQueCumpre, type Janela as Conta } from '../modelo/janela'
import { decimal } from '../modelo/relatorio'
import { avisosJanela, exclusoesJanela, formasJanela, notaJanela, parcelasJanela, type ParcelaJanela } from '../modelo/relatorioJanela'
import { avisosSol, estadoSol, exclusoesSol, fatoresEdificio, notaSol, parcelasSol } from '../modelo/relatorioSol'
import { eDuplo, G, soFixa, temCores } from '../modelo/sol'
import { CAIXILHOS, CORES, ORIENTACOES, POSICOES, PROTECOES, VIDROS, type Caixilho, type Cor, type EscolhaJanela, type LinhaCalculo, type Orientacao, type Posicao, type Protecao, type TipoProtecao, type ValorComFonte, type Vidro } from '../modelo/tipos'
import { t } from '../textos'
import { CampoNumero, CampoOpcional, CampoTexto } from './Campos'
import { EscolhasLegais } from './Exigencias'
import { Fonte } from './TabelaRelatorio'

const r = t.relatorios, x = r.janelas, e = r.exigencias, s = x.sol
const COR = { cumpre: 'cumpre', naoCumpre: 'acima', porConfirmar: '' } as const
const Resultado = ({ estado }: { estado: Conta['estado'] }) => <span className={`estado ${COR[estado]}`}>{x.resultados[estado]}</span>

const DESENHO = { l: 100, a: 150 }
/** Corte e planta com a parede à volta; na horizontal, só a vista de frente. */
export function DesenhoJanela({ janela: j, parede }: { janela: EscolhaJanela; parede: CamadaParede[] | null }) {
  const { src, altura } = useMemo(() => {
    const d = j.horizontal ? { formas: transformar(formasJanela(j, 100, 90), 1, 0, -2), altura: 100 } : formasSombra(j, parede ?? PAREDE_EXEMPLO, DESENHO.l, DESENHO.a, false, t)
    return { altura: d.altura, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(escreverSvg(transformar(d.formas, 1, 0, d.altura), 100, d.altura, x.titulo))}` }
  }, [j, parede])
  return <><p className="nota">{j.horizontal ? x.alcado : `${parede ? x.desenho.legendaDetalhe : x.desenho.legendaExemplo} ${x.desenho.esquema}`}</p><svg viewBox={`0 0 100 ${altura}`} preserveAspectRatio="xMidYMin meet" role="img" aria-label={`${x.titulo}: ${j.largura} × ${j.altura} mm`}><image href={src} width={100} height={altura} /></svg></>
}

function Valor({ rotulo, valor, sugestao, aoMudar, limites: { min, max } = LIMITES.U, unidade = ', W/(m²·K)' }: { rotulo: string; valor: ValorComFonte | undefined; sugestao?: string; limites?: { min: number; max: number }; unidade?: string; aoMudar(v: ValorComFonte): void }) {
  return <><CampoOpcional positivo rotulo={`${rotulo}${unidade}`} sugestao={sugestao} valor={valor?.valor} aoMudar={(v) => aoMudar({ ...valor, valor: v === undefined ? undefined : Math.min(max, Math.max(min, v)) })} />
    {(!sugestao || valor?.valor !== undefined) && <CampoTexto opcional rotulo={`${x.fonteDo} ${rotulo}`} sugestao={x.exemploFonte} valor={valor?.fonte ?? ''} aoMudar={(fonte) => aoMudar({ ...valor, fonte })} />}</>
}
const Parcelas = ({ lista }: { lista: ParcelaJanela[] }) => <table className="parcelas">
  <thead><tr><th scope="col">{r.passos.parcela}</th><th scope="col">{r.passos.origem}</th><th scope="col" className="num">{r.passos.valor}</th></tr></thead>
  <tbody>{lista.map((q) => <tr key={q.nome}><td>{q.nome}</td><td>{q.conta}<small><Fonte texto={q.fonte} url={ligacaoDe(q.fonte)} /></small></td><td className="num">{q.valor}</td></tr>)}</tbody>
</table>
const EstadoSol = ({ conta }: { conta: Conta }) => <span className={`estado ${COR[conta.sol.estado]}`}>{estadoSol(conta, t)}</span>

/** Os três resultados: o calor que sai, e o sol no verão e no inverno. */
function Resultados({ conta: c }: { conta: Conta }) {
  const { sol } = c, casas = (v: number | null) => (v === null ? '–' : decimal(v, 2)), nota = notaJanela(c, t)
  return <div className="tres">
    <div><h3>{s.calor}</h3><strong>{casas(c.U)}</strong><span className={`estado ${COR[c.estado]}`}>{s.resultados[c.estado]}</span><small>{`${c.media === null ? 'Uw' : x.diaNoite}, W/(m²·K).${c.max === null ? '' : ` ${s.maximo} ${decimal(c.max, 2)}.`} ${nota}`}</small></div>
    <div><h3>{s.verao}</h3><strong>{casas(sol.valor)}</strong><EstadoSol conta={c} /><small>{`${s.tudoFechado} ${notaSol(c, t)}`}</small></div>
    <div><h3>{s.inverno}</h3><strong>{casas(sol.inverno)}</strong><span>{sol.gtotFixas !== null ? s.fixasTiram : s.abertas}</span><small>{s.semLimite}</small></div>
  </div>
}

export function JuntarJanela({ horizontal, aoMudar }: { horizontal: boolean; aoMudar(j: EscolhaJanela): void }) {
  return <><p className="nota">{x.intro}</p><button className="principal" onClick={() => aoMudar({ ...JANELA_INICIAL, ...(horizontal ? { horizontal: true as const } : {}) })}>{x.juntar}</button></>
}

export function Janela({ conta: c, local, aoMudar, aoRetirar, aoAbrirLocal, comLinha }: { /** O local guarda-se na linha de cálculo do detalhe, se a tiver. */ comLinha: boolean; conta: Conta; local: Pick<LinhaCalculo, 'legal' | 'vapor'>; aoMudar(j: EscolhaJanela): void; aoRetirar(): void; aoAbrirLocal(): void }) {
  const id = useId(), j = c.escolha, mudar = (m: Partial<EscolhaJanela>) => aoMudar({ ...j, ...m }), servicos = c.legal.edificio === 'servicos', quem = servicos ? 'servicos' : 'casa', { sol } = c
  const opcoes = useMemo(() => (c.areas ? opcoesVidro(c, local) : []), [c, local]), protegidas = useMemo(() => opcoesProtecao(c, local), [c, local]), parcelas = parcelasJanela(c, t), doSol = parcelasSol(c, t), fatores = fatoresEdificio(c, t), protegida = c.media !== null
  const escolher = (chave: string, rotulo: string, valor: string, lista: readonly (readonly [string, string])[], fazer: (v: string) => void) => <div className="campo"><label htmlFor={id + chave}>{rotulo}</label><select id={id + chave} value={valor} onChange={(ev) => fazer(ev.target.value)}>{lista.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>
  /** O gtot da ficha é daquele conjunto de proteções. */
  const proteger = (k: Posicao, p: Protecao | undefined) => { const { [k]: _, ...resto } = j.protecoes ?? {}; mudar({ protecoes: p ? { ...resto, [k]: p } : resto, gtot: undefined }) }
  const medida = (k: 'recuo' | 'pala' | 'acima' | 'esquerda' | 'direita') => <CampoNumero rotulo={s[k]} valor={j[k] ?? 0} limites={LIMITES[k]} aoMudar={(v) => mudar({ [k]: v || undefined })} />
  const moveis = sol.protecoes.filter((p) => !p.fixa), notas = [sol.protecoes.slice(0, -1).some((p) => p.opaca) ? s.depoisDaOpaca : '', moveis.some((p) => /veneziano|estore|Regulavel/.test(p.tipo)) ? s.laminas : '', protegida && moveis.length > 1 ? s.soUmaNoite : '', sol.protecoes.length ? s.comProtecao : s.semProtecao, moveis.length && !j.horizontal ? (servicos ? x.notaServicos : x.notaCasa) : ''].filter(Boolean)
  return <section className="condensacao passos janela" aria-label={x.titulo}>
    <Resultados conta={c} />
    <p className="maximo">{c.lugar && c.lugar.altitude !== null && `${c.lugar.concelho}, ${decimal(c.lugar.altitude, 0)} m. `}{c.zona !== null && `${e.zona}: I${c.zona}. `}{sol.verao && `${s.zona.replace(/^z/, 'Z')}: V${sol.verao.zona}. `}{e.edificios[c.legal.edificio]}. {comLinha && <button className="simples" onClick={aoAbrirLocal}>{c.max === null ? e.escolherLocal : e.mudarLocal}</button>}</p>
    {[...avisosJanela(c, t), ...avisosSol(c, t)].map((a) => <div key={a} className="diferente" role="status"><p>{a}</p></div>)}
    <h3>{x.origem}</h3>
    <div className="segmentos" role="group" aria-label={x.origem}>{(['ficha', 'pecas'] as const).map((m) => <button key={m} aria-pressed={j.modo === m} onClick={() => mudar({ modo: m })}>{x.modos[m]}</button>)}</div>
    {j.modo === 'ficha' && <div className="campos"><Valor rotulo="Uw" valor={j.Uw} aoMudar={(Uw) => mudar({ Uw })} /></div>}
      <div className="campos">
        <CampoNumero positivo rotulo={x.largura} valor={j.largura} limites={LIMITES.largura} aoMudar={(largura) => mudar({ largura })} /><CampoNumero positivo rotulo={x.altura} valor={j.altura} limites={LIMITES.altura} aoMudar={(altura) => mudar({ altura })} />
        <CampoNumero positivo rotulo={x.vidrosLado} valor={j.vidros} limites={LIMITES.vidros} aoMudar={(v) => mudar({ vidros: Math.round(v) })} /><CampoNumero positivo rotulo={x.aro} valor={j.aro} limites={LIMITES.aro} aoMudar={(aro) => mudar({ aro })} />
      </div>
      {/* O g e o gtot escritos são do vidro anterior */}
      <div className="campos">{escolher('v', x.vidro, j.vidro, VIDROS.map((v) => [v, x.vidros[v]] as const), (v) => mudar({ vidro: v as Vidro, g: undefined, gtot: undefined }))}{j.vidro === 'ficha' && j.modo === 'pecas' && <Valor rotulo="Ug" valor={j.Ug} aoMudar={(Ug) => mudar({ Ug })} />}</div>
      <div className="campos"><Valor key={j.vidro} rotulo={s.g} unidade="" limites={LIMITES.g} valor={j.g} sugestao={j.vidro === 'ficha' ? undefined : decimal(G[j.vidro], 2)} aoMudar={(g) => mudar({ g })} /></div>
      <p className="nota">{j.vidro === 'baixo' && j.g?.valor === undefined ? s.notaBaixo : s.notaG}</p>
      {/* O Uf escrito é do caixilho anterior: não passa para outro */}
      {j.modo === 'pecas' && <div className="campos">{escolher('c', x.caixilho, j.caixilho, CAIXILHOS.map((v) => [v, x.caixilhos[v]] as const), (v) => mudar({ caixilho: v as Caixilho, Uf: undefined }))}<Valor key={j.caixilho} rotulo="Uf" valor={j.Uf} sugestao={UF[j.caixilho] === undefined ? undefined : decimal(UF[j.caixilho]!, 1)} aoMudar={(Uf) => mudar({ Uf })} /></div>}
    <div className="campos">{escolher('p', x.posicao, j.horizontal ? 'h' : 'v', [['v', x.posicoes.v], ['h', x.posicoes.h]], (v) => mudar({ horizontal: v === 'h' ? true : undefined }))}
    </div>
    <h3>{s.protecoes}</h3>
    <div className="protecoes">{POSICOES.filter((k) => k !== 'entre' || eDuplo(j.vidro)).map((k) => { const p = j.protecoes?.[k]; return <div key={k} role="group" aria-label={x.posicoesProtecao[k]}><span>{x.posicoesProtecao[k]}</span>
      <select aria-label={`${x.posicoesProtecao[k]}: ${s.protecao}`} value={p?.tipo ?? ''} onChange={(ev) => proteger(k, ev.target.value ? { tipo: ev.target.value as TipoProtecao, ...(soFixa(ev.target.value as TipoProtecao) ? { fixa: true as const } : {}) } : undefined)}><option value="">{x.nenhuma}</option>{PROTECOES[k].map((v) => <option key={v} value={v}>{x.protecoes[k][v]}</option>)}</select>
      {p && temCores(k, p.tipo) && <select aria-label={`${x.posicoesProtecao[k]}: ${s.cor}`} value={p.cor ?? 'clara'} onChange={(ev) => { const { cor: _, ...q } = p, cor = ev.target.value as Cor; proteger(k, cor === 'clara' ? q : { ...q, cor }) }}>{CORES.map((v) => <option key={v} value={v}>{x.cores[v]}</option>)}</select>}
      {p && <select aria-label={`${x.posicoesProtecao[k]}: ${s.uso}`} disabled={soFixa(p.tipo)} value={p.fixa ? 'fixa' : 'movel'} onChange={(ev) => { const { fixa: _, ...q } = p; proteger(k, ev.target.value === 'fixa' ? { ...q, fixa: true } : q) }}>{(['movel', 'fixa'] as const).map((v) => <option key={v} value={v}>{x.usos[v]}</option>)}</select>}
    </div> })}</div>
    <p className="nota">{notas.join(' ')}</p>
    {sol.protecoes.length > 0 && <><div className="campos"><Valor key={JSON.stringify(j.protecoes)} rotulo={s.gtot} unidade="" limites={LIMITES.gtot} valor={j.gtot} sugestao={sol.gtot === null || sol.daFicha ? ' ' : decimal(sol.gtot, 2)} aoMudar={(gtot) => mudar({ gtot })} /></div><p className="nota">{s.notaGtot}</p></>}
    {!j.horizontal && <><h3>{s.sombra}</h3>
      <div className="campos">{escolher('o', s.virada, j.virada ?? '', [...(j.virada ? [] : [['', s.escolher]] as const), ...ORIENTACOES.map((v) => [v, x.viradas[v]] as const)], (v) => mudar({ virada: (v || undefined) as Orientacao | undefined }))}{medida('recuo')}{medida('pala')}{!!j.pala && medida('acima')}{medida('esquerda')}{medida('direita')}</div>
      <p className="nota">{s.notaLados}</p></>}
    <h3>{servicos ? s.fachada : s.espaco}</h3>
    <div className="campos">{!servicos && escolher('i', s.inercia, j.fraca ? 'fraca' : 'forte', [['forte', s.inercias.forte], ['fraca', s.inercias.fraca]], (v) => mudar({ fraca: v === 'fraca' ? true : undefined }))}
      {(['base', 'vaos'] as const).map((k) => <CampoOpcional key={k + quem} positivo rotulo={s[k][quem]} valor={j[k]} aoMudar={(v) => mudar({ [k]: v === undefined ? undefined : Math.min(LIMITES[k].max, Math.max(LIMITES[k].min, v)) })} />)}</div>
    <p className="nota">{[servicos ? '' : s.notaInercia, sol.razao === null ? '' : `${s.somam} ${decimal(sol.razao * 100, 0)}% ${s.do[quem]}, ${s.semNorte}. ${sol.razao > sol.limite ? `${s.desce} ${decimal(sol.limite * 100, 0)}%, ${s.descer}` : `${s.ateLimite} ${decimal(sol.limite * 100, 0)}%, ${s.naoMuda}`}`].filter(Boolean).join(' ')}</p>
    {protegidas[0].conta.sol.valor !== null && <><h3>{s.queProtecao}</h3><p className="nota">{s.nota}</p>
      <table className="opcoes">
        <thead><tr><th scope="col">{s.protecao.replace(/^p/, 'P')}</th><th scope="col" className="num">{s.verao}</th><th scope="col">{sol.max === null || sol.isenta ? '' : `${r.chuvas.maximoDe} ${decimal(sol.max, 2)}`}</th><th scope="col" className="num">{servicos || j.horizontal ? 'Uw' : s.comNoite}</th><th scope="col" className="num">{s.inverno}</th><th /></tr></thead>
        <tbody>{protegidas.map(({ protecoes: p, conta: o, atual }, i) => { const k = POSICOES.find((q) => p[q]), nome = k ? `${x.posicoesProtecao[k]}: ${x.protecoes[k][p[k]!.tipo].toLowerCase()}` : x.nenhuma; return <tr key={i} className={atual ? 'atual' : undefined}><td>{nome}</td><td className="num">{o.sol.valor === null ? '' : decimal(o.sol.valor, 2)}</td><td><EstadoSol conta={o} /></td><td className="num">{o.U === null ? '' : decimal(o.U, 2)}</td><td className="num">{o.sol.inverno === null ? '' : decimal(o.sol.inverno, 2)}</td>
          <td className="num">{atual ? s.escolhida : <button aria-label={`${r.passos.usar}: ${nome}`} onClick={() => mudar({ protecoes: p, gtot: undefined })}>{r.passos.usar}</button>}</td></tr> })}</tbody>
      </table></>}
    {opcoes.length > 0 && <><h3>{x.queVidro}</h3>
      <table className="opcoes">
        <thead><tr><th scope="col">{x.vidro}</th><th scope="col" className="num">Ug</th><th scope="col" className="num">{x.ufCumpre}</th><th scope="col" className="num">{protegida && !servicos ? x.diaNoite : 'Uw'}</th><th scope="col">{c.max === null ? '' : `${r.chuvas.maximoDe} ${decimal(c.max, 2)}`}</th><th /></tr></thead>
        <tbody>{opcoes.map(({ vidro: v, conta: o }) => { const uf = ufQueCumpre(o); return <tr key={v} className={v === j.vidro ? 'atual' : undefined}><td>{x.vidros[v]}</td><td className="num">{decimal(v === 'ficha' ? c.Ug! : UG[v], 1)}</td><td className="num">{c.max === null ? '' : uf === null ? x.naoChega : `${x.ate} ${decimal(uf, 1)}`}</td><td className="num">{o.U === null ? '' : decimal(o.U, 2)}</td><td>{o.U !== null && c.max !== null && <Resultado estado={o.estado} />}</td>
          <td className="num">{v === j.vidro ? x.escolhido : <button aria-label={`${r.passos.usar}: ${x.vidros[v]}`} onClick={() => mudar({ vidro: v, g: undefined, gtot: undefined })}>{r.passos.usar}</button>}</td></tr> })}</tbody>
      </table></>}
    {doSol.length > 0 && <><h3>{s.como}</h3><Parcelas lista={doSol} /></>}
    {parcelas.length > 0 && <><h3>{x.como}</h3><Parcelas lista={parcelas} /></>}
    {fatores.length > 0 && <><h3>{s.edificio}</h3><Parcelas lista={fatores} /></>}
    {!comLinha && <><h3>{x.local}</h3><EscolhasLegais conta={c} aoMudar={(legal) => mudar({ legal })} /></>}
    <h3>{r.naoInclui}</h3>
    <ul>{[...exclusoesJanela(c, t), ...exclusoesSol(t)].map((q) => <li key={q}>{q}</li>)}</ul>
    <p className="nota">{x.maximo} <Fonte texto={PORTARIA_JANELAS} url={ligacaoDe(PORTARIA_JANELAS)} />; <Fonte texto={PORTARIA_SOL} url={ligacaoDe(PORTARIA_SOL)} />.</p>
    <button className="simples" onClick={aoRetirar}>{x.retirar}</button>
  </section>
}
