// Põe o sol na janela em palavras: serve o ecrã e a folha A4.
import { citar } from '../textos/soltos'
import type { Textos } from '../textos/pt'
import { formasSombra, PAREDE_EXEMPLO, type CamadaParede } from './desenhoJanela'
import { ligacaoDe, MANUAL_FF, MANUAL_FO, MANUAL_GI, MANUAL_GTOT, MANUAL_GV, MANUAL_RECUO, MANUAL_VERAO, PORTARIA_SOL, PORTARIA_SOL_ALINEA, PORTARIA_SOL_CONTA } from './fontes'
import type { Janela } from './janela'
import { decimal, enumerar, type LinhaRelatorio, type Relatorio } from './relatorio'
import type { ParcelaJanela } from './relatorioJanela'
import { corrente, type Dispositivo } from './sol'

const maiuscula = (s: string) => s.replace(/^./, (q) => q.toUpperCase())
export const nomeProtecao = (d: Pick<Dispositivo, 'posicao' | 'tipo'>, t: Textos): string => t.relatorios.janelas.protecoes[d.posicao][d.tipo]
const quem = (c: Janela) => (c.legal.edificio === 'servicos' ? 'servicos' : 'casa')
const viradaA = (c: Janela, t: Textos) => (c.escolha.virada ? t.relatorios.janelas.viradas[c.escolha.virada].toLowerCase() : '')

/** Parcelas do sol no verão. Vazia enquanto não há resultado. */
export function parcelasSol(c: Janela, t: Textos): ParcelaJanela[] {
  const x = t.relatorios.janelas, s = x.sol, p = s.parcelas, { sol, escolha: j } = c, r: ParcelaJanela[] = [], n = (v: number) => decimal(v, 2)
  if (sol.valor === null || sol.gtot === null) return []
  const i = sol.protecoes.findIndex((d) => d.opaca), contam = i < 0 ? sol.protecoes : sol.protecoes.slice(0, i + 1), fora = i >= 0 && contam[i].posicao === 'fora', ref = n(corrente(j.vidro)), nomes = maiuscula(enumerar(contam.map((d) => nomeProtecao(d, t).toLowerCase()), x.e))
  if (sol.g !== null && !sol.daFicha) r.push({ nome: p.g, conta: x.vidros[j.vidro], fonte: sol.fonteG, valor: n(sol.g) })
  if (sol.daFicha) r.push({ nome: p.gtot, conta: `${p.ficha}: ${nomes.toLowerCase()}`, fonte: j.gtot!.fonte!, valor: decimal(sol.gtot, 3) })
  else if (contam.length) {
    const partes = contam.map((d) => `${n(d.gvc)} / ${ref}`)
    r.push({ nome: p.gtot, conta: `${nomes}: ${fora ? [n(contam[i].gvc), ...partes.slice(0, i)].join(' × ') : [n(sol.g!), ...partes].join(' × ')}`, fonte: MANUAL_GTOT(fora), valor: decimal(sol.gtot, 3) })
  }
  const b = sol.sombra
  if (b?.soRecuo) r.push({ nome: p.recuo, conta: j.recuo ? `${p.recuado} ${decimal(j.recuo, 0)} ${p.semPalas}` : p.aFace, fonte: MANUAL_RECUO, valor: n(b.total.verao) })
  else if (b) r.push({ nome: p.fo, conta: `${decimal(b.cima, 0)}°, ${viradaA(c, t)}, ${p.noVerao}`, fonte: MANUAL_FO, valor: n(b.fo.verao) }, { nome: p.ff, conta: `${p.esquerda} ${decimal(b.esquerda, 0)}°, ${p.direita} ${decimal(b.direita, 0)}°`, fonte: MANUAL_FF, valor: n(b.ff.verao) })
  r.push({ nome: p.produto, conta: p.conta, fonte: PORTARIA_SOL_CONTA, valor: decimal(sol.valor, 3) })
  if (sol.isenta) r.push({ nome: p.maximo, conta: sol.isenta === 'norte' ? `${p.viradaA} ${viradaA(c, t)}` : p.poucos, fonte: PORTARIA_SOL_ALINEA(sol.isenta === 'norte' ? 'k' : 'm'), valor: s.isenta })
  else if (sol.max !== null) {
    const casa = quem(c) === 'casa', desce = sol.razao !== null && sol.razao > sol.limite, edificio = t.relatorios.exigencias.edificios[c.legal.edificio]
    r.push({ nome: p.maximo, conta: desce ? `${p.vaosCom} ${decimal(sol.razao! * 100, 0)}% ${s.do[quem(c)]}: ${n(sol.maxBase!)} × ${n(sol.limite)} / ${n(sol.razao!)}` : `${edificio}${casa ? `, ${p.inercia} ${s.inercias[j.fraca ? 'fraca' : 'forte'].toLowerCase()}` : ''}, V${sol.verao!.zona}`, fonte: desce ? PORTARIA_SOL_ALINEA(casa ? 'i' : 'j') : PORTARIA_SOL, valor: n(sol.max) })
  }
  return r
}
/** Fatores que o cálculo do edifício pede. */
export function fatoresEdificio(c: Janela, t: Textos): ParcelaJanela[] {
  const s = t.relatorios.janelas.sol, { sol } = c, r: ParcelaJanela[] = [], n = (v: number) => decimal(v, 2), fixas = sol.gtotFixas !== null
  if (sol.gi !== null) r.push({ nome: s.gi, conta: fixas ? s.deFixas : `${decimal(0.9, 2)} × ${n(sol.g!)}`, fonte: MANUAL_GI, valor: decimal(sol.gi, 3) })
  if (sol.gv !== null) r.push({ nome: s.gv, conta: sol.protecoes.some((d) => !d.fixa) ? `${s.fechadas} ${decimal(sol.fmv * 100, 0)}% ${s.doTempo}` : fixas ? s.deFixas : `${n(sol.fw)} × ${n(sol.g!)}`, fonte: MANUAL_GV, valor: decimal(sol.gv, 3) })
  if (sol.sombra) r.push({ nome: s.fof, conta: s.pelosAngulos, fonte: citar('Manual SCE, p. 83 a 88, tabelas 54 a 57'), valor: `${n(sol.sombra.total.inverno)} ${t.relatorios.janelas.e} ${n(sol.sombra.total.verao)}` })
  return r
}
export function avisosSol(c: Janela, t: Textos): string[] {
  const s = t.relatorios.janelas.sol, { sol } = c, r: string[] = []
  if (sol.faltam.length) r.push(`${s.falta} ${enumerar(sol.faltam.map((f) => (f === 'areas' ? s.faltas.areas[quem(c)] : s.faltas[f])), t.relatorios.janelas.e)}.`)
  if (sol.estado === 'naoCumpre') r.push(quem(c) === 'casa' ? s.conforto : s.energia)
  return r
}
export const estadoSol = (c: Janela, t: Textos): string => { const s = t.relatorios.janelas.sol; return c.sol.isenta ? s.isenta : s.resultados[c.sol.estado] }
/** O que o máximo diz, por baixo do resultado. */
export const notaSol = (c: Janela, t: Textos): string => { const s = t.relatorios.janelas.sol; return c.sol.isenta ? s.porqueIsenta[c.sol.isenta] : c.sol.max === null ? '' : `${c.sol.razao === null ? s.maximoSem : s.maximo} ${decimal(c.sol.max, 2)}.` }
export const exclusoesSol = (t: Textos): string[] => { const e = t.relatorios.janelas.sol.exclusoes; return [e.horizonte, e.energia, e.laminas] }

/** Null enquanto não há um valor para mostrar. */
export function relatorioSol(c: Janela, parede: CamadaParede[] | null, t: Textos): Relatorio | null {
  const x = t.relatorios.janelas, s = x.sol, { sol, escolha: j, lugar: l } = c
  if (sol.valor === null) return null
  const d = sol.sombra ? formasSombra(j, parede ?? PAREDE_EXEMPLO, 182, 54, true, t) : null, linha = (q: ParcelaJanela): LinhaRelatorio => ({ numero: null, nome: q.nome, fonte: `${q.conta}. ${q.fonte}`, ligacao: ligacaoDe(q.fonte), valores: [q.valor], falta: false, preencher: null })
  return {
    titulo: s.titulo, resultado: `${s.verao} = ${decimal(sol.valor, 2)}`, nota: estadoSol(c, t),
    complemento: [notaSol(c, t), sol.verao && `${maiuscula(s.zona)} V${sol.verao.zona}${l?.altitude !== null && l ? ` (${l.concelho}, ${decimal(l.altitude, 0)} m; ${MANUAL_VERAO})` : ''}.`, sol.inverno !== null && `${s.inverno} = ${decimal(sol.inverno, 2)}: ${sol.gtotFixas !== null ? s.fixasTiram.toLowerCase() : s.abertas.toLowerCase()}.`].filter(Boolean).join(' '),
    avisos: avisosSol(c, t), formula: [s.formula], fonteFormula: { texto: PORTARIA_SOL, ligacao: ligacaoDe(PORTARIA_SOL)! },
    ...(d ? { diagrama: d } : {}), dados: s.como, colunaNome: x.parcelas.nome, colunas: [[x.parcelas.valor, '']], total: s.parcelas.produto, totais: [decimal(sol.valor, 3)],
    linhas: [...parcelasSol(c, t), ...fatoresEdificio(c, t)].map(linha), exclusoes: exclusoesSol(t),
  }
}
