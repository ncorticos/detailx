// Compõe os relatórios em A4 vertical, cada um a começar na sua folha: resultado, fórmula, dados e fontes. O primeiro leva o desenho com a linha de cálculo e as camadas à escala.
import type { Textos } from '../textos/pt'
import { caixaFormas, formasDesenho, formasMaterial, TINTA, transformar, type Forma } from './desenho'
import { codigo1252, larguraHelvetica, SYMBOL } from './letras'
import { nomeCompleto } from './projeto'
import { ligacaoDe } from './fontes'
import type { Corte, Relatorio } from './relatorio'
import type { Travessia } from './termica'
import { ESCALAS, type Documento } from './tipos'

export const A4_VERTICAL = { largura: 210, altura: 297 }
export const VERMELHO = '#d0342c'
const M = 14, L = A4_VERTICAL.largura - 2 * M, TOPO = 270, FUNDO = 14, SUAVE = '#4c585c', FIO = '#cbd5d8'
const base = { layer: null, cor: TINTA }

/** Linha de cálculo em mm do modelo, a passar 3 mm de papel para lá das faces. */
export function formasLinha({ de, ate }: Travessia, escala: number, espessura = 0.6): Forma[] {
  const d = Math.hypot(ate.x - de.x, ate.y - de.y) || 1, u = { x: (ate.x - de.x) / d, y: (ate.y - de.y) / d }, f = 3 * escala, s = 1.8 * escala
  const [a, b] = [{ x: de.x - u.x * f, y: de.y - u.y * f }, { x: ate.x + u.x * f, y: ate.y + u.y * f }]
  const topo = (p: typeof a): [number, number, number, number] => [p.x - u.y * s, p.y + u.x * s, p.x + u.y * s, p.y - u.x * s]
  return [{ ...base, cor: VERMELHO, t: 'tracos', espessura: espessura * escala, segmentos: [[a.x, a.y, b.x, b.y], topo(a), topo(b)] }]
}

const largura = (s: string, tamanho: number, negrito = false) => larguraHelvetica(s, tamanho, negrito)
/** Parte por palavras; uma palavra maior do que a linha parte-se onde calhar. */
export function partirTexto(s: string, tamanho: number, max: number): string[] {
  const linhas: string[] = []
  let atual = ''
  for (let palavra of s.split(' ')) {
    if (atual && largura(`${atual} ${palavra}`, tamanho) <= max) { atual += ` ${palavra}`; continue }
    if (atual) linhas.push(atual)
    while (largura(palavra, tamanho) > max) {
      let n = palavra.length
      while (n > 1 && largura(palavra.slice(0, n), tamanho) > max) n--
      linhas.push(palavra.slice(0, n)); palavra = palavra.slice(n)
    }
    atual = palavra
  }
  return atual ? [...linhas, atual] : linhas
}

type Extra = { negrito?: boolean; cor?: string; ancora?: 'inicio' | 'meio' }
const escrever = (x: number, y: number, texto: string, tamanho: number, extra: Extra = {}): Forma => ({ ...base, ancora: 'inicio', ...extra, t: 'texto', x, y, texto, tamanho })
const direita = (x: number, y: number, texto: string, tamanho: number, extra: Extra = {}) => escrever(x - largura(texto, tamanho, extra.negrito), y, texto, tamanho, extra)
const fio = (y: number, cor = FIO): Forma => ({ ...base, cor, t: 'tracos', espessura: 0.15, segmentos: [[M, y, M + L, y]] })

/** Camadas atravessadas, à escala, com os números da tabela. Cabe em `l` × `a` a partir do canto superior esquerdo (0, 0). */
export function formasCamadas(r: Corte, l: number, a: number, t: Textos): { formas: Forma[]; escala: number } {
  const x = t.relatorios, soma = r.camadas.reduce((s, c) => s + c.espessura, 0), deitada = r.fluxo === 'horizontal'
  const espaco = deitada ? l - 4 : a - 10, escala = ESCALAS.find((e) => soma / e <= espaco) ?? Math.ceil(soma / espaco / 10) * 10
  const formas: Forma[] = [], centros: number[] = [], corpo = deitada ? a - 18 : l - 22
  const fora = r.entreEspacos ? x.outro : t.modelos.textos.exterior, total = soma / escala
  // De fora para dentro: da esquerda para a direita, ou de cima para baixo; num pavimento o lado de fora fica em baixo
  const inverte = r.fluxo === 'descendente', inicio = deitada ? (l - total) / 2 : -6
  let v = 0
  for (const c of r.camadas) {
    const e = c.espessura / escala, [p, q] = [v, v + e]
    v += e; centros.push((p + q) / 2)
    const [y1, y2] = inverte ? [inicio - total + p, inicio - total + q] : [inicio - q, inicio - p]
    const ret = (x1: number, b1: number, x2: number, b2: number) => [{ x: x1, y: b1 }, { x: x2, y: b1 }, { x: x2, y: b2 }, { x: x1, y: b2 }]
    const poligono = deitada ? ret(inicio + p, -6 - corpo, inicio + q, -6) : ret(0, y1, corpo, y2)
    if (c.material) formas.push(...formasMaterial(c.material, poligono, 1, deitada ? 90 : 0, base))
    formas.push({ ...base, t: 'polilinha', pontos: poligono, fechada: true, espessura: c.material?.contorno ?? 0.13 })
  }
  // Os números afastam-se uns dos outros para nunca se tocarem
  const lugar = [...centros], passo = 5
  for (let i = 1; i < lugar.length; i++) lugar[i] = Math.max(lugar[i], lugar[i - 1] + passo)
  const recuo = Math.max(0, lugar[lugar.length - 1] - Math.max(total, centros[centros.length - 1])) / 2
  lugar.forEach((p, i) => {
    const c = centros[i], q = p - recuo, n = String(i + 1)
    if (deitada) formas.push({ ...base, t: 'tracos', espessura: 0.13, segmentos: [[inicio + c, -6 - corpo, inicio + q, -6 - corpo - 5]] }, escrever(inicio + q, -6 - corpo - 8.2, n, 3, { negrito: true, ancora: 'meio' }))
    else { const y = (k: number) => (inverte ? inicio - total + k : inicio - k); formas.push({ ...base, t: 'tracos', espessura: 0.13, segmentos: [[corpo, y(c), corpo + 6, y(q)]] }, escrever(corpo + 9, y(q) - 1.1, n, 3, { negrito: true, ancora: 'meio' })) }
  })
  if (deitada) {
    // Cada nome na sua ponta; num elemento fino saem para fora, para não se tocarem
    const meio = inicio + total / 2, dentro = t.modelos.textos.interior
    formas.push(escrever(Math.min(inicio, meio - 2 - largura(fora, 3)), -3, fora, 3, { cor: SUAVE }), direita(Math.max(inicio + total, meio + 2 + largura(dentro, 3)), -3, dentro, 3, { cor: SUAVE }))
  }
  else { const [cima, baixo] = inverte ? [t.modelos.textos.interior, fora] : [fora, t.modelos.textos.interior]; formas.push(escrever(0, -3.5, cima, 3, { cor: SUAVE }), escrever(0, inicio - total - 4, baixo, 3, { cor: SUAVE })) }
  return { formas, escala }
}

export interface FolhasRelatorio { paginas: Forma[][]; semLetra: string[] }

/** O 2 de CO₂ não existe nas letras do PDF: escreve-se um 2 mais pequeno e mais baixo. */
export function baixarIndices(f: Forma): Forma[] {
  if (f.t !== 'texto' || !f.texto.includes('₂')) return [f]
  const negrito = !!f.negrito, saida: Forma[] = []
  let x = f.x
  for (const p of f.texto.split(/(₂)/)) {
    if (!p) continue
    saida.push(p === '₂' ? { ...f, x, y: f.y - f.tamanho * 0.14, texto: '2', tamanho: f.tamanho * 0.65 } : { ...f, x, texto: p })
    // Aqui não serve a largura por excesso do negrito: abria um espaço antes do 2
    x += largura(p, f.tamanho) * (negrito ? 1.02 : 1)
  }
  return saida
}

/** Margem direita de cada coluna de valores, a contar da margem da folha. */
const COLUNAS: Record<number, number[]> = { 1: [L], 3: [118, 150, L], 4: [92, 130, 156, L], 5: [64, 88, 114, 148, L] }

/** Sem `corte`, o relatório é do projeto inteiro e não leva desenho. */
export function comporRelatorios(doc: Documento, corte: (Corte & { travessia: Travessia }) | null, relatorios: Relatorio[], t: Textos, data: Date): FolhasRelatorio {
  const x = t.relatorios, paginas: Forma[][] = []
  let y = TOPO
  const novaPagina = () => { paginas.push([]); y = TOPO }
  const por = (...f: Forma[]) => paginas[paginas.length - 1].push(...f)
  /** Muda de página se não houver esta altura. */
  const reservar = (h: number) => { if (y - h < FUNDO) novaPagina() }
  const paragrafo = (s: string, tamanho = 3, cor = TINTA) => { for (const l of partirTexto(s, tamanho, L)) { reservar(tamanho * 1.45); y -= tamanho * 1.45; por(escrever(M, y, l, tamanho, { cor })) } }
  const titulo = (s: string, junto = 12) => { reservar(8 + junto); y -= 8; por(escrever(M, y, s, 3.6, { negrito: true })); y -= 1 }

  const desenhar = (corte: Corte & { travessia: Travessia }, contaLonga: boolean) => {
    // Desenho sem números nem cotas, para o relatório ter uma só numeração: a da tabela
    // Com muitas camadas ou uma conta longa, o desenho encolhe para o relatório caber numa folha
    const H = contaLonga ? 36 : corte.camadas.length > 6 ? 48 : 62, meio = 88
    reservar(H + 10); y -= 5
    const formas = [...formasDesenho({ ...doc, objetos: doc.objetos.filter((o) => o.tipo !== 'etiqueta' && o.tipo !== 'cota').map((o) => (o.tipo === 'elemento' ? { ...o, cotas: false } : o)) }, TINTA)]
    const semTextos = formas.filter((f) => f.t !== 'texto'), caixa = caixaFormas([...semTextos, ...formasLinha(corte.travessia, doc.escala)])
    if (caixa) {
      const k = Math.min(meio / (caixa.x2 - caixa.x1), H / (caixa.y2 - caixa.y1)), dx = M + (meio - (caixa.x2 - caixa.x1) * k) / 2 - caixa.x1 * k, dy = y - H / 2 - ((caixa.y1 + caixa.y2) / 2) * k
      por(...transformar(semTextos, k, dx, dy), ...transformar(formasLinha(corte.travessia, 1 / k), k, dx, dy))
    }
    const camadas = formasCamadas(corte, L - meio - 8, H, t)
    por(...transformar(camadas.formas, 1, M + meio + 8, y))
    y -= H + 4.5
    por(escrever(M, y, x.semEscala, 2.5, { cor: SUAVE }), escrever(M + meio + 8, y, `${x.camadas}, ${t.barra.escala.toLowerCase()} 1:${camadas.escala}`, 2.5, { cor: SUAVE }))
  }

  relatorios.forEach((rel, qual) => {
    novaPagina()
    y -= 2; por(escrever(M, y, rel.titulo, 5, { negrito: true })); y -= 10
    por(escrever(M, y, rel.resultado, 7, { negrito: true }))
    if (rel.nota) por(escrever(M + largura(rel.resultado, 7, true) + 5, y, rel.nota, 3, { cor: SUAVE }))
    y -= 1
    if (rel.complemento) { y -= 1; paragrafo(rel.complemento, 3, SUAVE) }
    rel.avisos.forEach((a) => { y -= 1; paragrafo(a) })
    if (!qual && corte) desenhar(corte, rel.formula.length > 2)
    if (rel.diagrama) { const { formas, altura } = rel.diagrama; reservar(altura + 4); y -= 4; por(...transformar(formas, 1, M, y)); y -= altura }
    titulo(x.formula); rel.formula.forEach((f) => paragrafo(f)); if (rel.fonteFormula) paragrafo(rel.fonteFormula.texto, 2.5, SUAVE)

    const colunas = COLUNAS[rel.colunas.length].map((c) => M + c), nomeX = M + 8, maxNome = colunas[0] - nomeX - 12
    const valores = (v: string[], altura: number, tamanho: number, extra: Extra = {}) => v.forEach((s, i) => { if (s) por(direita(colunas[i], altura, s, tamanho, extra)) })
    const cabecalho = () => {
      y -= 4; por(direita(M + 5, y - 3.5, x.numero, 2.6, { cor: SUAVE }), escrever(nomeX, y - 3.5, rel.colunaNome, 2.6, { cor: SUAVE }))
      valores(rel.colunas.map((c) => c[0]), y, 2.6, { cor: SUAVE }); valores(rel.colunas.map((c) => c[1]), y - 3.5, 2.6, { cor: SUAVE })
      y -= 5; por(fio(y, SUAVE))
    }
    titulo(rel.dados, 20); cabecalho()
    for (const l of rel.linhas) {
      const nomes = partirTexto(l.nome, 3, maxNome), fontes = l.fonte ? partirTexto(l.fonte, 2.5, 120) : [], h = 1.6 + nomes.length * 4 + fontes.length * 3.4
      if (y - h < FUNDO) { novaPagina(); cabecalho() }
      if (l.falta) por({ ...base, cor: '#fdf4e3', t: 'area', poligono: [{ x: M, y: y - h }, { x: M + L, y: y - h }, { x: M + L, y }, { x: M, y }] })
      y -= 4
      if (l.numero) por(direita(M + 5, y, String(l.numero), 3))
      valores(l.valores, y, 3)
      nomes.forEach((n, i) => por(escrever(nomeX, y - i * 4, n, 3))); y -= (nomes.length - 1) * 4
      fontes.forEach((f) => { y -= 3.4; por(escrever(nomeX, y, f, 2.5, { cor: SUAVE })) })
      y -= 1.6; por(fio(y))
    }
    reservar(5); y -= 5; por(escrever(nomeX, y, rel.total, 3, { negrito: true })); valores(rel.totais, y, 3, { negrito: true })

    titulo(x.naoInclui); rel.exclusoes.forEach((e) => paragrafo(e))
    const ligacoes = [...new Set([...(rel.fonteFormula ? [rel.fonteFormula.ligacao] : []), ...rel.linhas.flatMap((l) => (l.ligacao ? [l.ligacao] : [])), ...(rel.outrasFontes ?? []).flatMap((f) => ligacaoDe(f) ?? [])])]
    if (ligacoes.length) { titulo(x.fontes); (ligacoes.length > 4 ? [ligacoes.join(' | ')] : ligacoes).forEach((l) => paragrafo(l, 2.5, SUAVE)) }
  })

  const dia = [data.getDate(), data.getMonth() + 1].map((n) => String(n).padStart(2, '0')).join('/') + `/${data.getFullYear()}`
  const prontas = paginas.map((p, i) => {
    const direito = `${dia}. ${t.folha.folha} ${i + 1} ${t.folha.de} ${paginas.length}`, nome = [doc.projeto, nomeCompleto(doc)].filter(Boolean).join('. '), max = L - largura(direito, 3) - 6
    return [escrever(M, 278, nome, Math.min(3, (3 * max) / Math.max(largura(nome, 3), 1)), { cor: SUAVE }), direita(M + L, 278, direito, 3, { cor: SUAVE }), fio(275, TINTA), ...p].flatMap(baixarIndices)
  })
  const letras = new Set(prontas.flat().flatMap((f) => (f.t === 'texto' ? [...f.texto.normalize('NFC')] : [])))
  return { paginas: prontas, semLetra: [...letras].filter((c) => codigo1252(c) === null && !SYMBOL[c]) }
}
