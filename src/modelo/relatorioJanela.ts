// Põe a janela em palavras e em desenho: serve o ecrã e a folha A4.
import { decimaisDe } from '../textos/idioma'
import type { Textos } from '../textos/pt'
import { TINTA, type Forma } from './desenho'
import { ligacaoDe, MANUAL_HORIZONTAL, MANUAL_MEDIA, MANUAL_PROTECAO, MANUAL_PSI, MANUAL_UW, PORTARIA_JANELAS } from './fontes'
import { ufQueCumpre, type Janela } from './janela'
import { decimal, enumerar, type LinhaRelatorio, type Relatorio } from './relatorio'
import type { EscolhaJanela } from './tipos'

/** Alçado com as medidas, em mm de papel. Origem no canto superior esquerdo; cabe em `l` × `a`. */
export function formasJanela(j: EscolhaJanela, l: number, a: number): Forma[] {
  const k = Math.min((l - 16) / j.largura, (a - 9) / j.altura), w = j.largura * k, h = j.altura * k, x = 14 + (l - 16 - w) / 2, c = j.aro * k, g = (w - (j.vidros + 1) * c) / j.vidros, base = { layer: null, cor: TINTA }, AZUL = '#1d5fd1'
  const ret = (x1: number, y1: number, lw: number, lh: number, cor: string, espessura: number): Forma[] => { const p = [{ x: x1, y: -y1 }, { x: x1 + lw, y: -y1 }, { x: x1 + lw, y: -y1 - lh }, { x: x1, y: -y1 - lh }]; return [{ ...base, cor, t: 'area', poligono: p }, { ...base, t: 'polilinha', pontos: p, fechada: true, espessura }] }
  return [
    ...ret(x, 0, w, h, '#e4e8e9', 0.35), ...Array.from({ length: j.vidros }, (_, i) => ret(x + c + i * (g + c), c, g, h - 2 * c, '#cfe8ea', 0.2)).flat(),
    { ...base, cor: AZUL, t: 'tracos', espessura: 0.13, segmentos: [[x, -h - 4, x + w, -h - 4], [x, -h - 2, x, -h - 5], [x + w, -h - 2, x + w, -h - 5], [x - 4, 0, x - 4, -h], [x - 2, 0, x - 5, 0], [x - 2, -h, x - 5, -h]] },
    { ...base, cor: AZUL, t: 'texto', x: x + w / 2, y: -h - 8, tamanho: 2.8, texto: String(j.largura), ancora: 'meio' }, { ...base, cor: AZUL, t: 'texto', x: x - 9, y: -h / 2 - 1, tamanho: 2.8, texto: String(j.altura), ancora: 'meio' },
  ]
}

export interface ParcelaJanela { nome: string; conta: string; fonte: string; valor: string }
export function parcelasJanela(c: Janela, t: Textos): ParcelaJanela[] {
  const x = t.relatorios.janelas, p = x.parcelas, j = c.escolha, r: ParcelaJanela[] = [], u = (v: number) => decimal(v, 3)
  if (c.aberta === null) return []
  if (j.modo === 'ficha') r.push({ nome: p.ficha, conta: p.teu, fonte: j.Uw!.fonte!, valor: u(c.vertical!) })
  else if (c.areas) {
    const { vidro, caixilho, bordo, janela } = c.areas
    r.push({ nome: `${p.vidro}: ${x.vidros[j.vidro].toLowerCase()}`, conta: `${decimal(vidro, 2)} m² × ${decimal(c.Ug!, 1)}`, fonte: c.fonteUg, valor: `${u(vidro * c.Ug!)} W/K` }, { nome: `${p.caixilho}: ${x.caixilhos[j.caixilho].replace(/^[AM]/, (s) => s.toLowerCase())}`, conta: `${decimal(caixilho, 2)} m² × ${decimal(c.Uf!, 1)}`, fonte: c.fonteUf, valor: `${u(caixilho * c.Uf!)} W/K` },
      { nome: p.bordo, conta: `${decimal(bordo, 2)} m × ${decimal(c.psi, 2)}`, fonte: MANUAL_PSI, valor: `${u(bordo * c.psi)} W/K` }, { nome: 'Uw', conta: `${p.soma} / ${decimal(janela, 2)} m²`, fonte: MANUAL_UW, valor: u(c.vertical!) })
  }
  if (j.horizontal) r.push({ nome: p.horizontal, conta: decimaisDe('1 / (1 / Uw – 0,13 + 0,10)'), fonte: MANUAL_HORIZONTAL, valor: u(c.aberta) })
  if (c.fechada !== null) r.push({ nome: `${p.fechada}: ${x.protecoes[c.noite!.posicao][c.noite!.tipo].toLowerCase()}`, conta: `1 / (1 / Uw + ${decimal(c.noite!.dR, 2)})`, fonte: MANUAL_PROTECAO, valor: u(c.fechada) }, { nome: p.media, conta: p.mediaConta, fonte: MANUAL_MEDIA, valor: u(c.media!) })
  return r
}
export function avisosJanela(c: Janela, t: Textos): string[] {
  const x = t.relatorios.janelas, r: string[] = [], uf = ufQueCumpre(c), e = t.relatorios.exigencias
  if (c.faltam.includes('medidas')) r.push(x.semVidro)
  const valores = c.faltam.filter((f) => f !== 'medidas')
  if (valores.length) r.push([`${x.falta} ${enumerar(valores.map((f) => x.faltas[f]), x.e)}.`, c.faltam.join() === 'Uf' && c.max !== null ? (uf === null ? x.nenhum : `${x.cumpreAte} ${decimal(uf, 1)} W/(m²·K).`) : ''].filter(Boolean).join(' '))
  if (c.zona === null) r.push(c.lugar ? e.semAltitude : e.semZona)
  if (c.comConforto) r.push(x.comConforto)
  return r
}
export const notaJanela = (c: Janela, t: Textos): string => {
  const x = t.relatorios.janelas
  return c.U === null ? '' : c.media !== null ? `${x.aberta} ${decimal(c.aberta!, 2)}. ${x.fechada} ${decimal(c.fechada!, 2)}` : c.escolha.horizontal ? `${x.naVertical} ${decimal(c.vertical!, 2)}` : c.escolha.modo === 'ficha' ? x.daFicha : t.relatorios.estimativa
}
export const exclusoesJanela = (c: Janela, t: Textos): string[] => { const x = t.relatorios.janelas.exclusoes; return [...(c.sol.valor === null ? [t.relatorios.janelas.sol.exclusoes.falta] : []), x.junta, c.escolha.modo === 'ficha' ? x.ficha : x.pecas, x.obras, x.ce] }

export function relatorioJanela(c: Janela, t: Textos): Relatorio {
  const x = t.relatorios.janelas, p = x.parcelas, e = t.relatorios.exigencias, j = c.escolha, l = c.lugar
  return {
    titulo: x.titulo, resultado: c.U === null ? x.porCalcular : `${c.media === null ? 'Uw' : x.diaNoite} = ${decimal(c.U, 2)} W/(m²·K)`, nota: notaJanela(c, t),
    ...(c.max === null ? {} : { complemento: `${x.resultados[c.estado]}. ${e.maximo} ${decimal(c.max, 2)} W/(m²·°C), ${e.naZona} I${c.zona}${l && !c.legal.zona ? ` (${l.concelho}, ${decimal(l.altitude!, 0)} m)` : ''}. ${e.edificios[c.legal.edificio]}. ${x.maximo} ${PORTARIA_JANELAS}.` }),
    avisos: avisosJanela(c, t), formula: j.modo === 'ficha' ? [x.formulaFicha] : [x.formula], outrasFontes: [PORTARIA_JANELAS],
    ...(j.modo === 'ficha' ? {} : { fonteFormula: { texto: MANUAL_UW, ligacao: ligacaoDe(MANUAL_UW)! } }),
    ...(c.areas ? { diagrama: { formas: formasJanela(j, 88, 70), altura: 72 } } : {}),
    dados: x.como, colunaNome: p.nome, colunas: [[p.valor, '']], total: c.media === null ? 'Uw, W/(m²·K)' : `${x.diaNoite}, W/(m²·K)`, totais: [c.U === null ? '' : decimal(c.U, 3)],
    linhas: parcelasJanela(c, t).map((q): LinhaRelatorio => ({ numero: null, nome: q.nome, fonte: `${q.conta}. ${q.fonte}`, ligacao: ligacaoDe(q.fonte), valores: [q.valor], falta: false, preencher: null })), exclusoes: exclusoesJanela(c, t),
  }
}
