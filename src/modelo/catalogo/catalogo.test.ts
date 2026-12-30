import { describe, expect, it } from 'vitest'
import { criarEstado } from '../../estado/editor'
import { t } from '../../textos'
import { formasDesenho, type Forma } from '../desenho'
import { escreverProjeto, lerProjeto } from '../ficheiro'
import { A4, comporFolha } from '../folha'
import { comporComparacao, ladosDaPonte } from '../folhaComparacao'
import { construirLegenda } from '../legenda'
import { larguraHelvetica } from '../letras'
import { colisoes } from '../modelos/colisoes'
import { pecaEm, pecasDe } from '../pecas'
import { formasPonte, lerSituacao, trocarSituacao } from '../ponteTermica'
import { projetoDe } from '../projeto'
import { contaPsi } from '../relatorioPontes'
import type { Documento, Objeto } from '../tipos'
import { mover } from '../geometria'
import { acertar, criarSituacao, ligacaoDe, ligacoes, desenhosDe, porParede, posicaoDe, situacoesDe, todasEscolhas, type Escolha } from '.'

const criar = (id: string, e: Escolha = {}) => criarSituacao(ligacaoDe(id)!, e, t), em = (d: Documento, x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId
const area = (p: { x: number; y: number }[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.y - b.x * a.y }, 0)) / 2
/** O isolamento liga os dois extremos sem interrupção: percorre as peças isolantes que se tocam. */
function continuo(d: Documento, ids: string[]): boolean {
  const q = d.objetos.flatMap(pecasDe).filter((p) => ids.includes(p.materialId)).map((p) => p.ret!), toca = (a: typeof q[number], b: typeof q[number]) => { const x = Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x), y = Math.min(a.y + a.a, b.y + b.a) - Math.max(a.y, b.y); return x > -0.01 && y > -0.01 && Math.max(x, y) > 1 }
  const visto = new Set([q[0]]), fila = [q[0]]
  for (const a of fila) for (const b of q) if (!visto.has(b) && toca(a, b)) { visto.add(b); fila.push(b) }
  return visto.size === q.length
}

const ISOLANTES = ['cortica', 'xps', 'eps', 'la-mineral', 'pir']
/** Vai do pavimento até à face de fora, ou até ao espaço não útil, só por materiais que não isolam. */
function caminho(d: Documento, isolantes: string[], cobertura = false): boolean {
  const q = d.objetos.flatMap(pecasDe).filter((p) => p.ret && !isolantes.includes(p.materialId)).map((p) => ({ ...p.ret!, m: p.materialId })), W = cobertura ? d.linhas![0].b.x + 5 : Math.max(...lerSituacao(d, t)!.zona.map((p) => p.x)) - 14
  const toca = (a: typeof q[number], b: typeof q[number]) => { const x = Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x), y = Math.min(a.y + a.a, b.y + b.a) - Math.max(a.y, b.y); return x > -0.01 && y > -0.01 && Math.max(x, y) > 0.5 }
  // Nas coberturas, parte-se do acabamento de dentro da parede e sai-se pela face de fora ou pela proteção
  const visto = new Set(q.filter((p) => (cobertura ? p.x < W - 3 && p.x + p.l > W - 3 && p.y < -700 : p.m === 'madeira'))), fila = [...visto], fora = (p: typeof q[number]) => cobertura ? p.x < 0.01 || p.m === 'brita' || (p.m === 'betonilha' && d.ligacao!.escolha.cobertura === 'dentro') : d.ligacao!.id === 'recuado' ? p.m === 'reboco-armado' || (p.m === 'reboco' && p.x < -0.01) : d.ligacao!.id === 'varandaInterior' ? p.m === 'ceramico' || (p.x < 0.01 && p.y > 0) : p.x < 0.01 || (p.x > W && p.m === 'reboco-armado' && p.y < 0) || (p.m === 'betao-armado' && p.y < -700)
  for (const a of fila) for (const b of q) if (!visto.has(b) && toca(a, b)) { visto.add(b); fila.push(b) }
  return fila.some(fora)
}

describe('situações do Itecons', () => {
  it('os grupos feitos estão completos, cada situação com a sua ficha', () => {
    const f = Object.fromEntries(ligacoes.map((l) => [l.id, [...new Set(situacoesDe(l).map((s) => s.ficha))].sort((a, b) => a - b)]))
    expect(f).toEqual({ cunhal: [26, 30, 33, 35, 38, 42, 43, 45, 48, 50, 53, 55, 461, 476, 574, 576, 631], divisoria: [413, 414, 415, 416], naoUtil: [399, 400, 401, 404, 405, 409],
      terreo: [431, 446, 584, 614], sobreExterior: [89, 91, 94, 96, 99, 101, 594, 625], intermedio: [104, 107, 109, 111, 113, 115, 117, 118, 122, 123, 124, 125, 126, 127, 128, 129, 480, 484, 535, 537, 582, 608], recuado: [599],
      sobreNaoUtil: [139, 141, 144, 146, 149, 151, 154, 157, 489, 491, 529, 539, 541, 543, 586],
      fachadaVaranda: [173, 174, 175, 176, 178, 179, 180, 181, 183, 184, 185, 186, 187, 188, 211, 213, 215, 217, 219, 221, 494, 497], varandaInterior: [226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 604], varandaNaoUtil: [163, 165, 167, 168, 169, 170, 171, 438, 456],
      cobertura: [280, 282, 285, 287, 290, 291, 294, 357, 359, 361, 363, 365, 367, 369, 371, 501, 503, 580, 610], coberturaPlatibanda: [256, 258, 261, 263, 265, 268, 270, 272, 274, 276, 373, 375, 377, 379, 381, 517, 519, 578],
      coberturaContinua: [299, 300, 301, 302, 306, 307, 313, 315, 317, 319, 321, 323, 325, 327, 329, 331, 333, 335, 337, 339, 341, 343, 345, 347, 349, 351, 353, 355, 512, 514],
      vao: [386, 388, 390, 392, 393, 465, 588, 612], caixaEstore: [426, 428, 468, 470, 533, 546, 590], soleira: [433, 449, 452] })
    for (const l of ligacoes) expect(f[l.id], l.id).toHaveLength(l.situacoes)
  })
  it('uma escolha impossível passa à mais próxima, e a que já serve não muda', () => {
    const l = ligacaoDe('cunhal')!; expect(acertar(l, { parede: 'dupla', caixa: 'vazia', pilar: 'sem' })).toEqual({ parede: 'dupla', caixa: 'vazia', pilar: 'face' })
    for (const m of ligacoes) for (const e of todasEscolhas(m)) expect(acertar(m, e)).toEqual(e)
  })
})

describe.each(ligacoes.map((l) => [l.id, l] as const))('ligação %s', (_, l) => {
  const todos = todasEscolhas(l).map((e) => ({ e, n: JSON.stringify(e), d: criarSituacao(l, e, t) }))
  it('não tem peças sobrepostas nem falhas por dentro', () => {
    const r: string[] = []
    for (const { n, d } of todos) {
      const p = d.objetos.flatMap(pecasDe)
      for (const q of p) if (area(q.poligono) < 1) r.push(`${n} vazia ${q.materialId}`)
      p.forEach((a, i) => p.slice(i + 1).forEach((b) => { if (!a.ret || !b.ret) return; const x = Math.min(a.ret.x + a.ret.l, b.ret.x + b.ret.l) - Math.max(a.ret.x, b.ret.x), y = Math.min(a.ret.y + a.ret.a, b.ret.y + b.ret.a) - Math.max(a.ret.y, b.ret.y); if (x > 0.01 && y > 0.01) r.push(`${n} ${a.materialId} / ${b.materialId} ${x} × ${y} em ${Math.max(a.ret.x, b.ret.x)},${Math.max(a.ret.y, b.ret.y)}`) }))
      // Só a caixa de ar pode ficar por preencher dentro da zona assinalada
      if (l.id === 'cunhal' && !n.includes('dupla')) { const W = Math.max(...lerSituacao(d, t)!.zona.map((q) => q.x)) - 14; for (let x = 2.3; x < W + 60; x += 6) for (let y = 2.3; y < W + 60; y += 6) if (Math.min(x, y) < W - 0.5 && !em(d, x, y)) r.push(`${n} falha em ${x},${y}`) }
    }
    expect(r.slice(0, 40)).toEqual([])
  })
  it('numera todos os materiais, cabe em A4 e não tem textos sobrepostos', () => {
    const r: string[] = []
    for (const { n, d } of todos) {
      const f = comporFolha(d, t, new Date()); if (!f.desenhoCabe || !f.legendaCabe || f.semLetra.length) r.push(`${n} folha`)
      const apontados = [...new Set(d.objetos.flatMap((o) => (o.tipo === 'etiqueta' ? [pecaEm(d.objetos, o.a)?.materialId] : [])))].sort(), usados = construirLegenda(d).flatMap((g) => g.itens.map((i) => i.material.id)).sort()
      if (String(apontados) !== String(usados)) r.push(`${n} etiquetas ${apontados} / ${usados}`)
      r.push(...colisoes(d).map((c) => `${n} ${c}`))
    }
    expect(r.slice(0, 40)).toEqual([])
  })
  it('a marca não tapa textos nem etiquetas', () => {
    const passos = (f: Forma[]) => f.flatMap((q) => (q.t === 'area' ? q.poligono : q.t === 'tracos' ? q.segmentos.flatMap(([a, b, c, d]) => Array.from({ length: 60 }, (_, i) => ({ x: a + ((c - a) * i) / 59, y: b + ((d - b) * i) / 59 }))) : [])), r: string[] = []
    for (const { n, d } of todos) {
      const marca = passos(formasPonte(lerSituacao(d, t)!, d.escala)); if (!marca.length || marca.some((p) => !Number.isFinite(p.x + p.y))) r.push(`${n} marca inválida`)
      for (const f of formasDesenho(d)) {
        if (f.t === 'texto' && !f.negrito) { const w = larguraHelvetica(f.texto, f.tamanho), x = f.ancora === 'meio' ? f.x - w / 2 : f.x; if (marca.some((p) => p.x > x && p.x < x + w && p.y > f.y - f.tamanho * 0.2 && p.y < f.y + f.tamanho * 0.75)) r.push(`${n} «${f.texto}»`) }
        if (f.t === 'circulo' && f.fundo === '#ffffff' && marca.some((p) => Math.hypot(p.x - f.centro.x, p.y - f.centro.y) < f.raio)) r.push(`${n} etiqueta ${f.centro.x},${f.centro.y}`)
      }
    }
    expect(r.slice(0, 40)).toEqual([])
  })
  it('diz que o isolamento é contínuo só quando o desenho o é', () => {
    for (const { e, n, d } of todos) if (['exterior', 'interior', 'dupla'].includes(e.parede!) && e.caixa !== 'vazia' && ['cunhal', 'naoUtil'].includes(l.id)) expect(continuo(d, ['cortica', 'xps']), n).toBe(l.explicar(e).bom)
  })
  it('nos pavimentos e varandas, não há caminho do interior ao exterior sem passar por isolamento quando se diz que é contínuo', () => {
    if (!['sobreExterior', 'intermedio', 'recuado', 'sobreNaoUtil', 'fachadaVaranda', 'varandaInterior', 'varandaNaoUtil'].includes(l.id)) return
    const r: string[] = []
    // Os casos em que se diz bom por outra razão: madeira e bloco conduzem pouco, e o isolamento que desce pela parede só alonga o caminho
    for (const { e, n, d } of todos) if (!['painel', 'termico'].includes(e.parede!) && e.pavimento !== 'dobra' && !caminho(d, ISOLANTES) !== l.explicar(e).bom) r.push(n)
    expect(r).toEqual([])
  })
  it('nas coberturas também, sem contar os 4 mm da membrana', () => {
    if (l.grupo !== 'coberturas') return
    const r: string[] = []
    // Os painéis e o aço leve não entram: a madeira conduz pouco, e os perfis e as peças inclinadas não são retângulos
    for (const { e, n, d } of todos) if (!['painel', 'termico'].includes(e.parede!) && !(l.grupo === 'coberturas' && e.parede === 'aco') && !caminho(d, [...ISOLANTES, 'membrana-betuminosa'], true) !== l.explicar(e).bom) r.push(n)
    expect(r).toEqual([])
  })
  it('guarda-se e abre igual', () => { for (const { d } of todos.slice(0, 8)) { const projeto = projetoDe(d); expect(lerProjeto(escreverProjeto(projeto))).toEqual({ projeto }) } })
  it('a folha da comparação cabe em A4, sem textos sobrepostos', () => {
    for (const { e, n, d } of todos) {
      const lados = ladosDaPonte(d, t); expect(!!lados, n).toBe(!!l.par(e)); if (!lados) continue
      expect(lados.map((x) => x.ponte.corrigida), n).toEqual([false, true])
      const f = comporComparacao(lados, t, new Date(2026, 11, 28)); expect(f, n).toMatchObject({ cabe: true, semLetra: [] })
      const c = f.formas.flatMap((q) => { if (q.t !== 'texto') return []; const w = larguraHelvetica(q.texto, q.tamanho, q.negrito), x = q.ancora === 'meio' ? q.x - w / 2 : q.x; return [{ x1: x, x2: x + w, y1: q.y - q.tamanho * 0.2, y2: q.y + q.tamanho * 0.75, n: q.texto }] }), r: string[] = []
      c.forEach((a, i) => { if (a.x1 < 10 || a.x2 > A4.largura - 10 || a.y1 < 10) r.push(`fora ${a.n}`); c.slice(i + 1).forEach((b) => { if (a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2) r.push(`${a.n} / ${b.n}`) }) })
      expect(r, n).toEqual([])
    }
  }, 60000)
})

describe('usar e trocar uma situação', () => {
  it('U da parede corrente, igual às contas à mão, e o que falta fica dito', () => {
    const U = (id: string, e: Escolha) => lerSituacao(criar(id, e), t)!.corrente
    expect(U('cunhal', {}).U).toBeCloseTo(1 / (0.17 + 0.008 / 1.8 + 0.08 / 0.045 + 0.39 + 0.015 / 1.3), 6)
    expect(U('cunhal', { parede: 'dupla', caixa: 'cheia' }).U).toBeCloseTo(1 / (0.17 + 0.03 / 1.3 + 0.39 + 0.04 / 0.037 + 0.27), 6)
    expect(U('cunhal', { parede: 'dupla' })).toMatchObject({ vazio: true, faltam: [], isolamento: 40 }); expect(U('cunhal', { parede: 'dupla' }).U).toBeCloseTo(1 / (0.17 + 0.03 / 1.3 + 0.39 + 0.18 + 0.04 / 0.037 + 0.27), 6); expect(U('cunhal', { parede: 'canhamo' })).toMatchObject({ faltam: [] }); expect(U('cunhal', { parede: 'canhamo' }).U).toBeCloseTo(1 / (0.17 + 0.03 / 1.3 + 0.25 / 0.069), 6)
    expect(U('intermedio', { parede: 'termico', alvenaria: 'bloco-termoacustico' }).U).toBeCloseTo(1 / (0.17 + 0.03 / 1.3 + 1.79), 6); expect(U('intermedio', { parede: 'exterior', alvenaria: 'tijolo-termico' }).U).toBeCloseTo(1 / (0.17 + 0.008 / 1.8 + 0.08 / 0.045 + 1.07 + 0.015 / 1.3), 6)
  })
  it('trocar é um só passo, segue o desenho arrastado e avisa se havia peças mexidas', () => {
    const e = criarEstado(), s = () => e.getState(); s().novoDetalhe(criar('cunhal')); const n = s().passado.length, antes = lerSituacao(s().doc, t)!
    s().alterarDesenho({ ...s().doc, objetos: s().doc.objetos.map((o): Objeto => mover(o, 300, -70)) }); expect(lerSituacao(s().doc, t)!.zona).toEqual(antes.zona.map((p) => ({ x: p.x + 300, y: p.y - 70 })))
    s().trocarSituacao({ ...antes.escolha, pilar: 'face' }); expect(s().passado).toHaveLength(n + 2); expect(s().aviso).toBeNull(); expect(lerSituacao(s().doc, t)).toMatchObject({ corrigida: false, temFicha: false }); expect(em(s().doc, 350, -20)).toBe('betao-armado')
    s().alterarDesenho({ ...s().doc, objetos: s().doc.objetos.slice(1) }); s().trocarSituacao(antes.escolha); expect(s().aviso).toBe(t.catalogo.refeito)
    s().anular(); expect(lerSituacao(s().doc, t)!.escolha.pilar).toBe('face')
    s().alterarLayer('cotas', { bloqueado: true }); const d = s().doc; s().trocarSituacao(antes.escolha); expect(s().doc).toBe(d); expect(s().aviso).toBe(t.selecao.modelo.bloqueado)
  })
  it('um ficheiro anterior às escolhas novas abre com o desenho que tinha', () => {
    for (const [id, e, falta] of [['cunhal', { parede: 'termico', pilar: 'face' }, ['bloco', 'pilar']], ['vao', {}, ['sitio']], ['vao', { parede: 'aco', caixilho: 'contacto' }, ['sitio', 'caixilho']], ['cobertura', { parede: 'painel', revestimento: 'chapa' }, ['revestimento']], ['cobertura', { parede: 'aco' }, ['desvao']], ['coberturaPlatibanda', { parede: 'aco' }, ['platibanda']], ['intermedio', { parede: 'termico' }, ['bloco']], ['caixaEstore', { parede: 'termico', bloco: 'simples' }, ['bloco']]] as [string, Escolha, string[]][]) {
      const projeto = projetoDe(criar(id, e)), antigo = JSON.parse(escreverProjeto(projeto), (k, v) => (k === 'escolha' ? Object.fromEntries(Object.entries(v).filter(([x]) => !falta.includes(x))) : v))
      expect(lerProjeto(JSON.stringify(antigo)), id).toEqual({ projeto })
    }
  })
  it('entra no relatório de pontes térmicas, e um ficheiro com uma escolha inventada não abre', () => {
    const p = projetoDe(criar('naoUtil')); expect(contaPsi(p.detalhes[0])).toBe(true)
    expect(lerProjeto(escreverProjeto(p).replace('"separacao": "fora"', '"separacao": "xx"'))).toMatchObject({ erro: 'invalido' }); expect(trocarSituacao(criar('naoUtil'), { parede: 'dupla', separacao: 'dupla' }, t)!.mexido).toBe(false)
  })
})

describe('galeria', () => {
  it('mostra o isolamento por fora, na caixa de ar e por dentro, e conta todos os desenhos', () => {
    const c = ligacoes.flatMap(porParede), n = (p: string) => c.filter((x) => posicaoDe(x.escolha) === p).length
    expect(['exterior', 'dupla', 'interior'].map(n)).toEqual([17, 17, 16])
    expect(c.reduce((s, x) => s + x.quantos, 0)).toBe(ligacoes.flatMap(desenhosDe).length)
    expect(c.filter((x) => !x.temFicha).map((x) => x.escolha.parede)).toEqual(['dupla', 'dupla', 'exterior', 'dupla', 'dupla'])
  })
})
