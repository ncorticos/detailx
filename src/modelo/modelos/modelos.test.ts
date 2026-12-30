import { passoBom, passoDe } from '../passoEscada'
import { calcularCondensacao } from '../condensacao'
import { calcularTermica } from '../termica'
import { describe, expect, it } from 'vitest'
import { t } from '../../textos'
import { criarEstado } from '../../estado/editor'
import { escreverProjeto, lerProjeto } from '../ficheiro'
import { projetoDe } from '../projeto'
import { comporFolha } from '../folha'
import { construirLegenda } from '../legenda'
import { pecaEm } from '../pecas'
import type { Documento, Polilinha } from '../tipos'
import { colisoes } from './colisoes'
import { medidasIniciais, modelos, type Medidas, type Modelo } from '.'

/** Todas as opções de cada medida, e todos os extremos combinados. */
function* casos(m: Modelo): Generator<Medidas> {
  yield medidasIniciais(m)
  for (const p of m.parametros) for (const v of p.opcoes) yield { ...medidasIniciais(m), [p.id]: v }
  // Medidas intermédias, que se podem pedir por palavras
  for (const p of m.parametros) for (let i = 1; i < p.opcoes.length; i++) yield { ...medidasIniciais(m), [p.id]: Math.round((p.opcoes[i - 1] + p.opcoes[i]) / 2) + 3 }
  for (let i = 0; i < 2 ** m.parametros.length; i++) yield Object.fromEntries(m.parametros.map((p, j) => [p.id, i & (1 << j) ? p.opcoes[p.opcoes.length - 1] : p.opcoes[0]]))
}
describe.each(modelos.map((m) => [m.id, m] as const))('modelo %s', (_, m) => {
  const trocas = m.partes.flatMap((p) => p.opcoes.map((id) => ({ [p.id]: id })))
  const ultimo: Medidas = Object.fromEntries(m.parametros.map((p) => [p.id, p.opcoes[p.opcoes.length - 1]]))
  const todos = [...[...casos(m)].map((medidas) => ({ medidas, doc: m.criar(medidas, t) })), ...trocas.map((x) => ({ medidas: { ...ultimo, ...x } as Medidas, doc: m.criar(ultimo, t, x) }))]
  it('cabe na folha A4 com a legenda', () => {
    expect(todos.filter(({ doc }) => { const f = comporFolha(doc, t, new Date()); return !f.desenhoCabe || !f.legendaCabe || f.semLetra.length }).map((x) => x.medidas)).toEqual([])
  })
  it('numera todos os materiais e prende todas as etiquetas', () => {
    for (const { doc } of todos) {
      const apontados = doc.objetos.flatMap((o) => (o.tipo === 'etiqueta' ? [pecaEm(doc.objetos, o.a)?.materialId] : []))
      expect([...new Set(apontados)].sort()).toEqual(construirLegenda(doc).flatMap((g) => g.itens.map((i) => i.material.id)).sort())
      expect(doc.objetos.every((o) => o.tipo !== 'etiqueta' || o.objetoId)).toBe(true)
    }
  })
  it('não tem textos nem números sobrepostos', () => { expect([...new Set(todos.flatMap(({ doc, medidas }) => colisoes(doc).map((c) => `${JSON.stringify(medidas)}: ${c}`)))].slice(0, 12)).toEqual([]) })
  it('guarda-se e volta a abrir igual', () => { const projeto = projetoDe(todos[0].doc); expect(lerProjeto(escreverProjeto(projeto))).toEqual({ projeto }) })
})

describe('regras de construção', () => {
  const criar = (id: string, v: Medidas = {}) => modelos.find((m) => m.id === id)!.criar(v, t)
  it('pingadeira de 10 × 10 mm a 20 mm da extremidade', () => {
    for (const [id, lados] of [['cobertura', 2], ['caixilho', 1]] as const) for (const balanco of [40, 50, 60]) {
      const d = criar(id, { balanco }), pedra = d.objetos.find((o): o is Polilinha => o.tipo === 'polilinha' && o.materialId === 'pedra-natural')!
      const xs = pedra.pontos.map((p) => p.x), x1 = Math.min(...xs), x2 = Math.max(...xs), m = (x: number, y: number) => pecaEm([pedra], { x, y })
      const y = pedra.pontos[1].y
      for (const [x, s] of [[x1, 1], [x2, -1]].slice(0, lados)) {
        expect(m(x + s * 19, y + 5)).not.toBeNull(); expect(m(x + s * 21, y + 5)).toBeNull(); expect(m(x + s * 29, y + 5)).toBeNull(); expect(m(x + s * 31, y + 5)).not.toBeNull(); expect(m(x + s * 25, y + 12)).not.toBeNull()
      }
    }
  })
  it('isolamento contínuo nos encontros', () => {
    const em = (d: Documento, x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId
    const p = criar('parede'); for (let y = -470; y < 430; y += 10) expect(em(p, -40, y + 0.5)).toBe('cortica')
    const c = criar('cobertura'); for (let y = -470; y < 460; y += 10) expect(em(c, -40, y + 0.5)).toBe('cortica')
    for (let y = 65; y < 460; y += 10) expect(em(c, 180, y)).toBe('xps'); for (let x = 156; x < 850; x += 10) expect(em(c, x, 110)).toBe('xps')
    const f = criar('fundacao'); for (let y = -555; y < 280; y += 10) expect(em(f, -40, y)).toMatch(/xps|cortica/); expect(em(f, 230, -60)).toBe('xps')
    expect(em(criar('caixilho'), 1, 20)).toBe('xps')
  })
  it('a parede enterrada tem dreno em brita e geotêxtil ao lado da sapata, seja qual for a largura dela', () => {
      const em = (d: Documento, x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId
    for (const d of [criar('fundacao'), criar('fundacao', { sapataLargura: 500, isolamento: 120 }), criar('fundacao', { sapataLargura: 800, sapataAltura: 400 }), criar('ventiladaArranque', { isolamento: 120 })]) {
      const tubo = d.objetos.find((o) => o.tipo === 'circulo' && o.materialId === 'tubo-dreno')!, limpeza = d.objetos.find((o) => o.tipo === 'retangulo' && o.materialId === 'betao-limpeza')!
      if (tubo.tipo !== 'circulo' || limpeza.tipo !== 'retangulo') throw new Error()
      const { x, y } = tubo.centro, base = limpeza.y + limpeza.altura
      // Não desce abaixo da sapata, e há brita à volta do tubo até à membrana da sapata
      expect(y - tubo.raio).toBeGreaterThan(base); expect(y + tubo.raio).toBeLessThan(-560)
      for (const [dx, dy] of [[60, 0], [-60, 0], [0, 60], [0, -60], [limpeza.x - x - 6, 0]]) expect(em(d, x + dx, y + dy)).toBe('brita')
      expect(em(d, limpeza.x - 2, y)).toBe('membrana-betuminosa'); expect(em(d, x, base + 1.5)).toBe('geotextil'); expect(em(d, x, -411.5)).toBe('geotextil'); expect(em(d, x, -400)).toBe('terreno')
    }
  })
  it('cobertura ajardinada: faixa de brita de 300 mm, membrana contínua e terra só do lado de dentro do perfil', () => {
    for (const terra of [80, 200]) {
      const d = criar('coberturaAjardinada', { terra }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId, geo = 194, topo = geo + terra
      for (let x = 215; x < 505; x += 10) expect(em(x, topo - 5), `${x}`).toBe('brita')
      for (let x = 520; x < 915; x += 10) expect(em(x, topo - 5), `${x}`).toBe('terra-vegetal')
      for (let x = 155; x < 915; x += 10) expect(em(x, 64), `${x}`).toBe('membrana-betuminosa')
      for (let y = 65; y < topo + 250; y += 10) expect(em(154, y), `${y}`).toBe('membrana-betuminosa')
    }
  })
  it('cobertura ajardinada: a terra e a drenagem entram no U e no diagrama, que não dá risco nem com a placa sem furos', () => {
    const d = criar('coberturaAjardinada'), r = calcularTermica(d, d.linhas![0])!
    expect(r.camadas.map((c) => c.material?.id)).toEqual(['terra-vegetal', 'geotextil', 'membrana-drenante', 'geotextil', 'xps', 'membrana-betuminosa', 'betonilha', 'betao-armado', 'reboco'])
    // À mão: 0,04 + 0,1/0,52 + 2 × 0,003/0,22 + 0,02/0,5 + 0,1/0,037 + 0,008/0,23 + 0,06/1,3 + 0,2/2 + 0,015/1,3 + 0,1
    expect(r.faltam).toEqual([]); expect(r.total).toBeCloseTo(3.294, 2); expect(r.U).toBeCloseTo(0.304, 3)
    for (const local of ['lisboa', 'guarda', 'braganca'] as const) { const g = calcularCondensacao(r, { vapor: { local, uso: 55 } }); expect(g.estado).toBe('feito'); expect(g.risco, local).toEqual([]); expect(g.riscoNoMaximo, local).toBe(false) }
  })
  it('guarda da escada: alturas certas, menos de 90 mm entre varões e corrimão livre', () => {
    for (const espelho of [160, 180]) for (const cobertor of [280, 290, 320]) {
      const d = criar('escadaGuarda', { espelho, cobertor }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId, U = 4 * cobertor, Z = 5 * espelho
      for (const x of [cobertor, 2 * cobertor, 3 * cobertor]) { const y = espelho * (x / cobertor + 1) + 1000; expect(em(x, y - 5)).toBe('aco'); expect(em(x, y + 5)).toBeUndefined() }
      for (const x of [U + (100 * cobertor) / espelho + 10, 6 * cobertor - 5]) { expect(em(x, Z + 1095)).toBe('aco'); expect(em(x, Z + 1105)).toBeUndefined() }
      // Vão livre à altura do joelho, ao longo de toda a guarda
      let vao = 0, maior = 0; for (let x = cobertor / 6; x < 6 * cobertor - 60; x++) { const y = (Math.min(Math.floor(x / cobertor), 4) + 1) * espelho + 300; if (em(x, y) === 'aco') vao = 0; else maior = Math.max(maior, ++vao) }
      expect(maior).toBeLessThan(90); expect(maior).toBeGreaterThan(50)
    }
    for (const alturaCorrimao of [850, 900]) for (const pedraCobertor of [20, 40]) {
      const d = criar('escadaGuardaCorte', { alturaCorrimao, pedraCobertor }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId
      expect(em(-55, 998)).toBe('aco'); expect(em(-55, 1002)).toBeUndefined(); expect(em(35, alturaCorrimao - 2)).toBe('madeira'); expect(em(35, alturaCorrimao + 2)).toBeUndefined()
      for (let x = -34; x < 15; x += 3) expect(em(x, alturaCorrimao - 20), `${x}`).toBeUndefined()
      expect(em(-30, -10)).toBeUndefined(); expect(em(-20, -pedraCobertor + 1)).toBe('pedra-natural'); expect(em(60, -140)).toBe('aco-inox')
    }
  })
  it('guarda nas escadas de madeira e de aço: alturas, vãos e parafusos por baixo do cobertor', () => {
    for (const espelho of [160, 180]) for (const cobertor of [280, 320]) for (const [id, material] of [['escadaMadeira', 'madeira-lamelada'], ['escadaMetalica', 'aco']] as const) {
      const d = criar(`${id}Guarda`, { espelho, cobertor }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId, Z = 5 * espelho
      for (const x of [cobertor, 3 * cobertor]) { const y = espelho * (x / cobertor + 1) + 1000; expect(em(x, y - 5)).toBe('aco'); expect(em(x, y + 5)).toBeUndefined() }
      expect(em(6 * cobertor - 5, Z + 1095)).toBe('aco'); expect(em(6 * cobertor - 5, Z + 1105)).toBeUndefined()
      let vao = 0, maior = 0; for (let x = cobertor / 6; x < 6 * cobertor - 60; x += 2) { const y = Math.min((x / cobertor + 1) * espelho, Z) + 300; if (em(x, y) === 'aco') vao = 0; else maior = Math.max(maior, vao += 2) }
      expect(maior).toBeLessThan(90); expect(maior).toBeGreaterThan(50)
      // Os varões nascem logo acima da perna, sem vão
      const x = 4.5 / 3 * cobertor, y = espelho * (x / cobertor + 1) + (id === 'escadaMadeira' ? 40 : 30); expect(em(x, y - 5)).toBe(material); expect(em(x, y + 5)).toBe('aco')
      for (const alturaCorrimao of [850, 900]) for (const prancha of id === 'escadaMadeira' ? [30, 50] : [30, 40]) {
        const c = criar(`${id}GuardaCorte`, { alturaCorrimao, prancha, espelho, cobertor, perna: 260 }), ec = (a: number, b: number) => pecaEm(c.objetos, { x: a, y: b })?.materialId, F = (40 * espelho) / cobertor, e = id === 'escadaMadeira' ? 60 : 10
        expect(ec(-55, F + 998)).toBe('aco'); expect(ec(-55, F + 1002)).toBeUndefined(); expect(ec(35, F + alturaCorrimao - 2)).toBe('madeira'); expect(ec(35, F + alturaCorrimao + 2)).toBeUndefined()
        for (let a = -34; a < 15; a += 3) expect(ec(a, F + alturaCorrimao - 20)).toBeUndefined()
        for (const b of [-85, -165]) { expect(ec(e / 2, b)).toBe('aco-inox'); expect(ec(e + 8, b)).toBe('aco-inox') }
        expect(ec(e + 8, -72)).toBeUndefined(); expect(ec(e / 2, -180)).toBe(material); expect(ec(200, -prancha + 1)).toBe('madeira')
      }
    }
  })
  it('guarda em vidro: alturas certas, juntas estreitas e vidro que nunca toca no metal nem na escada', () => {
    for (const id of ['escada', 'escadaMadeira', 'escadaMetalica'] as const) for (const espelho of [160, 180]) for (const cobertor of [280, 320]) {
      const d = criar(`${id}GuardaVidro`, { espelho, cobertor }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId, Z = 5 * espelho
      for (const x of [cobertor, 3 * cobertor]) { const y = espelho * (x / cobertor + 1); expect(em(x, y + 995)).toBe('aco-inox'); expect(em(x, y + 1005)).toBeUndefined(); expect(em(x, y + 300)).toBe('vidro') }
      expect(em(6 * cobertor - 5, Z + 1095)).toBe('aco-inox'); expect(em(6 * cobertor - 5, Z + 1105)).toBeUndefined()
      let vao = 0, maior = 0; for (let x = cobertor / 6 + 1; x < 6 * cobertor; x += 2) { const y = Math.min((x / cobertor + 1) * espelho, Z) + 300; if (em(x, y) === 'vidro') vao = 0; else maior = Math.max(maior, vao += 2) }
      expect(maior).toBeLessThanOrEqual(12)
      for (const vidro of [17.5, 21.5]) for (const alturaCorrimao of [850, 900]) {
        const c = criar(`${id}GuardaVidroCorte`, { vidro, alturaCorrimao, espelho, cobertor }), ec = (x: number, y: number) => pecaEm(c.objetos, { x, y })?.materialId, F = id === 'escada' ? 0 : (40 * espelho) / cobertor
        expect(ec(-36, F + 700)).toBe('vidro'); expect(ec(-34, F + 700)).toBeUndefined(); expect(ec(-35 - vidro + 1, F + 700)).toBe('vidro'); expect(ec(-35 - vidro - 1, F + 700)).toBeUndefined(); expect(ec(-45, F + 998)).toBe('aco-inox'); expect(ec(-45, F + 1002)).toBeUndefined()
        expect(ec(35, F + alturaCorrimao - 2)).toBe('madeira'); for (let x = -34; x < 15; x += 3) expect(ec(x, F + alturaCorrimao - 20)).toBeUndefined()
        for (const y of id === 'escada' ? [-140, -240] : [-85, -165]) { expect(ec(-33.5, y + 15)).toBe('epdm'); expect(ec(-35 - vidro - 1.5, y + 15)).toBe('epdm'); expect(ec(-45, y + 7.5)).toBe('epdm'); expect(ec(-20, y + 15)).toBe('aco-inox'); expect(ec(5, y)).toBe('aco-inox') }
      }
    }
  })
  it('vidro preso por pontos: discos de 50 mm e furos a 80 mm ou mais do bordo do vidro e uns dos outros', () => {
    for (const id of ['escadaGuardaVidroCorte', 'escadaMadeiraGuardaVidroCorte', 'escadaMetalicaGuardaVidroCorte', 'escadaGuardaPatamarVidro'] as const) for (const m of [{}, { laje: 180 }, { laje: 220 }]) {
      const r = criar(id, m).objetos.flatMap((o) => (o.tipo === 'retangulo' ? [o] : [])), v = r.find((o) => o.materialId === 'vidro')!
      const furos = r.filter((o) => o.materialId === 'epdm' && o.x === v.x && o.largura === v.largura).map((o) => o.y + o.altura / 2).sort((a, b) => a - b)
      expect(furos).toHaveLength(3); expect(furos[0] - v.y).toBeGreaterThanOrEqual(80); expect(v.y + v.altura - furos[2]).toBeGreaterThanOrEqual(80)
      expect(furos[1] - furos[0]).toBeGreaterThanOrEqual(80); expect(furos[2] - furos[1]).toBeGreaterThanOrEqual(80)
      for (const y of furos) expect(r.some((o) => o.materialId === 'aco-inox' && o.x + o.largura < v.x && o.y + o.altura / 2 === y && o.altura === 50 && o.largura >= 6), `${id} ${y}`).toBe(true)
    }
  })
  it('o remate das guardas é uma só peça e passa do lanço ao patamar sem salto', () => {
    for (const id of ['escadaGuarda', 'escadaMadeiraGuarda', 'escadaMetalicaGuarda', 'escadaGuardaVidro', 'escadaMadeiraGuardaVidro', 'escadaMetalicaGuardaVidro'] as const) for (const espelho of [160, 180]) for (const cobertor of [280, 320]) {
      const d = criar(id, { espelho, cobertor }), material = id.endsWith('Vidro') ? 'aco-inox' : 'aco', topo = 5 * espelho + 1100
      expect(d.objetos.filter((o) => o.tipo === 'polilinha' && o.materialId === material && o.pontos.length === 6 && o.pontos.some((q) => q.y === topo))).toHaveLength(1)
      // Nunca menos do que 1000 mm acima dos focinhos nem do que 1000 mm no patamar, e 1100 mm onde deixa de subir
      for (let x = cobertor / 6 + 5; x < 6 * cobertor; x += 25) { const y = Math.min(espelho * (x / cobertor + 1) + 1000, topo); expect(pecaEm(d.objetos, { x, y: y - 5 })?.materialId, `${id} ${x}`).toBe(material); expect(pecaEm(d.objetos, { x, y: y + 5 })).toBeNull() }
    }
  })
  it('as fibras da madeira seguem a perna e a trave', () => {
    const eixo = (id: 'escadaMadeiraArranque' | 'escadaMadeiraChegada', x: number, y: number) => pecaEm(criar(id, {}).objetos, { x, y })?.eixo
    expect(eixo('escadaMadeiraArranque', 400, 480)).toBeCloseTo((Math.atan(170 / 290) * 180) / Math.PI, 0); expect(eixo('escadaMadeiraArranque', 30, 100)).toBe(90); expect(eixo('escadaMadeiraArranque', 150, 245)).toBe(0); expect(eixo('escadaMadeiraChegada', 80, -100)).toBe(90)
  })
  it('guarda do patamar: 1100 mm acima do piso, presa ao betão, e a banda a separar a pedra do reboco', () => {
    for (const laje of [180, 220]) for (const betonilha of [50, 80]) for (const id of ['escadaGuardaPatamar', 'escadaGuardaPatamarVidro'] as const) {
      const d = criar(id, { laje, betonilha }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId, piso = betonilha + 30, vidro = id.endsWith('Vidro')
      expect(em(-45, piso + 1098)).toBe(vidro ? 'aco-inox' : 'aco'); expect(em(-45, piso + 1102)).toBeUndefined(); expect(em(-45, piso + 400)).toBe(vidro ? 'vidro' : 'aco'); expect(em(35, piso + 868)).toBe('madeira'); expect(em(35, piso + 872)).toBeUndefined()
      for (const y of vidro ? [-50, 50 - laje] : [-60, 60 - laje]) { expect(em(60, y)).toBe('aco-inox'); expect(em(130, y)).toBe('betao-armado') }
      for (let x = -14; x < 500; x += 40) expect(em(x, 2.5), `${x}`).toBe('banda-resiliente')
      expect(em(-20, piso - 10)).toBe('pedra-natural'); expect(em(-30, piso - 10)).toBeUndefined(); expect(em(-8, 20)).toBe('pedra-natural'); expect(em(-5, -laje - 5)).toBe('reboco')
    }
  })
  it('guardas presas por fora: a 50 mm do bordo do pavimento, no máximo (prNP 4491, 3.1.2 e 3.2.2)', () => {
    // [modelo, altura do bordo do pavimento, altura onde se mede a guarda, material dela]
    for (const [id, bordo, y, material] of [['guardaFrente', 60, 400, 'aco'], ['escadaGuardaPatamar', 75, 400, 'aco'], ['escadaGuardaPatamarVidro', 75, 400, 'vidro'], ['escadaGuardaCorte', -10, 400, 'aco'], ['escadaGuardaVidroCorte', -10, 400, 'vidro'], ['escadaMadeiraGuardaCorte', 10, 400, 'aco'], ['escadaMadeiraGuardaVidroCorte', 10, 400, 'vidro'], ['escadaMetalicaGuardaCorte', 10, 400, 'aco'], ['escadaMetalicaGuardaVidroCorte', 10, 400, 'vidro']] as const) {
      const d = criar(id, {}), em = (x: number, h: number) => pecaEm(d.objetos, { x, y: h })?.materialId
      let face = -120, pavimento = 100; for (let x = -120; x < 0; x++) if (em(x + 0.5, y) === material) face = x + 1
      for (let x = 100; x > face; x--) if (em(x - 0.5, bordo)) pavimento = x - 1
      expect(face, id).toBeGreaterThan(-120); expect(pavimento - face, id).toBeGreaterThanOrEqual(0); expect(pavimento - face, id).toBeLessThanOrEqual(50)
    }
  })
  it('corrimão: altura, prolongamentos e folgas do DL 163/2006 em todas as medidas', () => {
    for (const espelho of [160, 180]) for (const cobertor of [280, 320]) for (const alturaCorrimao of [850, 900]) for (const diametro of [35, 50]) {
      const d = criar('corrimaoEscada', { espelho, cobertor, alturaCorrimao, diametro }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId, topo = 5 * espelho + alturaCorrimao
      for (let j = 0; j < 5; j++) { const y = (j + 1) * espelho; expect(em(j * cobertor + 1, y - 1)).toBe('pedra-natural'); expect(em(j * cobertor, y + alturaCorrimao - 3)).toBe('madeira'); expect(em(j * cobertor, y + alturaCorrimao + 2)).toBeUndefined() }
      expect(em(-cobertor + 2, alturaCorrimao - 5)).toBe('madeira'); expect(em(-cobertor - 2, alturaCorrimao - 5)).toBeUndefined()
      expect(em(4 * cobertor + 299, topo - 5)).toBe('madeira'); expect(em(4 * cobertor + 150, topo - diametro + 2)).toBe('madeira'); expect(em(4 * cobertor + 200, topo - diametro - 2)).toBeUndefined()
    }
    for (const diametro of [35, 50]) for (const afastamento of [35, 60]) {
      const d = criar('corrimaoParede', { diametro, afastamento }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId, r = diametro / 2
      for (let x = 1; x < afastamento; x += 2) for (let y = -r - 34; y <= r; y += 4) expect(em(x, y), `${x},${y}`).toBe(x > afastamento + r - 13 && y < -r + 3 ? em(x, y) : undefined)
      expect(em(afastamento + 1, 0)).toBe('madeira'); expect(em(afastamento + diametro - 1, 0)).toBe('madeira'); expect(em(3, -r - 76)).toBe('aco-inox')
    }
  })
  it('claraboia: membrana contínua até 200 mm acima da brita, isolamento sem falhas até ao aro, sem metal para dentro, e as duas contas completas', () => {
    for (const isolamentoCobertura of [80, 160]) for (const murete of [200, 300]) for (const isolamentoMurete of [40, 80]) {
      const d = criar('claraboia', { isolamentoCobertura, murete, isolamentoMurete }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId, brita = 117 + isolamentoCobertura, topo = brita + murete
      for (let x = -745; x < -150; x += 10) expect(em(x, 62), `${x}`).toBe('membrana-betuminosa')
      for (let y = 65; y < topo; y += 5) expect(em(-152, y), `${y}`).toBe('membrana-betuminosa')
      for (let x = -149; x < 0; x += 10) expect(em(x, topo - 2), `${x}`).toBe('membrana-betuminosa')
      for (let y = 66; y < topo + 98; y += 5) expect(em(-156, y), `${y}`).toBe('xps')
      // Contra a condensação: aro com isolamento em toda a largura do murete, aba por baixo do vidro duplo e nenhum metal do lado de dentro
      for (let x = -143; x < 9; x += 10) expect(em(x, topo + 15), `${x}`).toBe('pir')
      for (let x = -140; x < -52; x += 10) expect(em(x, topo + 80), `${x}`).toBe('pir')
      expect(em(100, topo + 40)).toBe('vidro'); expect(em(-29, topo + 52)).toBe('poliamida')
      const metal: string[] = []; for (let x = -149; x < 330; x += 3) for (let y = -210; y < topo + 160; y += 3) if (em(x, y) === 'aluminio') metal.push(`${x},${y}`)
      expect(metal).toEqual([])
      expect(d.linhas).toHaveLength(2); for (const l of d.linhas!) { const r = calcularTermica(d, l)!; expect(r.faltam).toEqual([]); expect(r.camadas.map((c) => c.material?.id)).toContain('xps') }
      expect(calcularTermica(d, d.linhas![1])!.camadas.map((c) => c.material?.id)).toEqual(['reboco-armado', 'xps', 'membrana-betuminosa', 'betao-armado', 'reboco'])
    }
  })
  it('escada de madeira: degraus do DL 163/2006, nunca encostada ao betão nem apoiada na betonilha', () => {
    for (const espelho of [160, 180]) for (const cobertor of [280, 320]) for (const prancha of [30, 50]) for (const perna of [260, 300]) {
      for (const [id, x0, base] of [['escadaMadeiraArranque', 0, 90], ['escadaMadeiraChegada', -2 * cobertor, 90 - 3 * espelho]] as const) {
        const d = criar(id, { espelho, cobertor, prancha, perna }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId
        for (const j of [1, 2]) {
          const f = x0 + j * cobertor, y = base + j * espelho
          expect(em(f + 5, y + 10)).toBe('madeira'); expect(em(f + 60, y + espelho - 1)).toBe('madeira'); expect(em(f + 60, y + espelho - prancha + 1)).toBe('madeira'); expect(em(f + 30, y + espelho - 1)).toBe('faixa-antiderrapante')
        }
        // A perna passa por baixo do canto de dentro dos degraus
        const x = x0 + cobertor + 20; expect(em(x - 1, base + espelho - prancha - 1), `${espelho} ${cobertor} ${prancha} ${perna}`).toBe('madeira-lamelada')
      }
      const a = criar('escadaMadeiraArranque', { prancha }), c = criar('escadaMadeiraChegada', { prancha }), ma = (x: number, y: number) => pecaEm(a.objetos, { x, y })?.materialId, mc = (x: number, y: number) => pecaEm(c.objetos, { x, y })?.materialId
      for (const x of [25, 95]) { expect(ma(x, 3)).toBe('banda-resiliente'); expect(ma(x, 8)).toBe('madeira-lamelada'); expect(ma(x, -3)).toBe('betao-armado') }
      // As cabeças dos chumbadores ficam em rebaixos abertos
      expect(ma(48, 90 + 170 - prancha - 20)).not.toBe('aco-inox'); expect(mc(30, -50)).toBeUndefined(); expect(mc(30, -150)).toBeUndefined(); expect(mc(40, -50)).toBe('aco-inox'); expect(mc(60, -100)).toBe('madeira-lamelada')
      for (const y of [-190, -10]) { expect(mc(97, y)).toBe('madeira-lamelada'); expect(mc(102, y)).toBe('banda-resiliente'); expect(mc(108, y)).toBe('betao-armado') }
    }
  })
  it('o último degrau de madeira é igual ao anterior, por cima da laje, e só depois começa o pavimento', () => {
    for (const cobertor of [280, 320]) for (const prancha of [30, 40]) for (const betonilha of [50, 80]) for (const [id, face, traseira] of [['escadaMadeiraChegada', 0, 20], ['escadaMetalicaChegada', 0, 0], ['escadaMadeiraGuarda', 4 * cobertor, 20], ['escadaMadeiraGuardaVidro', 4 * cobertor, 20], ['escadaMetalicaGuarda', 4 * cobertor, 0], ['escadaMetalicaGuardaVidro', 4 * cobertor, 0]] as const) {
      const d = criar(id, { cobertor, prancha, betonilha }), forma = (x0: number) => d.objetos.flatMap((o) => (o.tipo === 'polilinha' && o.materialId === 'madeira' && Math.min(...o.pontos.map((q) => q.x)) === x0 ? [o.pontos.map((q) => [q.x - x0, q.y - Math.max(...o.pontos.map((r) => r.y))])] : []))
      expect(forma(face)).toHaveLength(1); expect(forma(face)[0].length).toBeGreaterThan(4); expect(forma(face)).toEqual(forma(face - cobertor))
      const fim = face + cobertor + traseira, y = Math.max(...d.objetos.flatMap((o) => (o.tipo === 'polilinha' && o.materialId === 'madeira' && Math.min(...o.pontos.map((q) => q.x)) === face ? o.pontos.map((q) => q.y) : []))), em = (x: number, py: number) => pecaEm(d.objetos, { x, y: py })?.materialId
      expect(em(fim - 1, y - 10)).toBe('madeira'); expect(em(fim + 20, y - 10)).toBe('pedra-natural'); expect(em(fim - 40, y - 20 - betonilha + 8)).toBe('madeira-lamelada'); expect(em(fim - 40, y - 20 - betonilha - 60)).toBe('betao-armado')
    }
  })
  it('escada metálica: degraus do DL 163/2006, chapa contínua e aço sempre separado do betão pela banda', () => {
    for (const espelho of [160, 180]) for (const cobertor of [280, 320]) for (const prancha of [30, 40]) for (const chapa of [5, 8]) {
      for (const [id, x0, base] of [['escadaMetalicaArranque', 0, 90], ['escadaMetalicaChegada', -2 * cobertor, 90 - 3 * espelho]] as const) {
        const d = criar(id, { espelho, cobertor, prancha, chapa }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId
        for (const j of [1, 2]) {
          const f = x0 + j * cobertor, y = base + (j + 1) * espelho
          expect(em(f + 60, y - 1)).toBe('madeira'); expect(em(f + 60, y - prancha - 2)).toBe('banda-resiliente'); expect(em(f + 60, y - prancha - 6)).toBe('aco'); expect(em(f + 1, y - espelho + 10)).toBe('aco'); expect(em(f + 30, y - 1)).toBe('faixa-antiderrapante')
          // Atrás da chapa vê-se a perna, que chega abaixo do canto dela
          expect(em(f + chapa + 1, y - espelho - prancha - 5 - chapa - 1)).toBe('aco')
        }
      }
      const a = criar('escadaMetalicaArranque', { chapa }), c = criar('escadaMetalicaChegada', { chapa }), ma = (x: number, y: number) => pecaEm(a.objetos, { x, y })?.materialId, mc = (x: number, y: number) => pecaEm(c.objetos, { x, y })?.materialId
      for (const x of [2, 15, 75]) { expect(ma(x, 3)).toBe('banda-resiliente'); expect(ma(x, 7)).toBe('aco'); expect(ma(x, -3)).toBe('betao-armado') }
      for (const y of [-190, -10]) { expect(mc(75, y)).toBe('aco'); expect(mc(82, y)).toBe('banda-resiliente'); expect(mc(88, y)).toBe('betao-armado') }
    }
  })
  it('escada: degraus iguais ao DL 163/2006, garganta certa na perpendicular e betonilha sempre separada do betão', () => {
    for (const espelho of [160, 180]) for (const cobertor of [280, 320]) for (const garganta of [150, 200]) for (const recuo of [0, 20, 35]) {
      for (const [id, x0, base] of [['escadaArranque', 0, 90], ['escadaChegada', -2 * cobertor, 90 - 3 * espelho]] as const) {
        const d = criar(id, { espelho, cobertor, garganta, recuo }), em = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId
        for (const j of [1, 2]) {
          const f = x0 + j * cobertor, y = base + j * espelho
          expect(em(f + recuo + 5, y + 5)).toBe('pedra-natural'); expect(em(f + recuo - 5, y + 5)).toBeUndefined();
          // Espelho inclinado: em cima encontra o focinho, sem saliência, e nunca passa dos 30° com a vertical
          expect(em(f + 2, y + espelho - 32)).toBe('pedra-natural'); expect(em(f - 2, y + espelho - 32)).toBeUndefined(); expect(recuo / (espelho - 30)).toBeLessThan(Math.tan(Math.PI / 6))
          expect(em(f + 60, y + espelho - 1)).toBe('pedra-natural'); expect(em(f + 60, y + espelho + 1)).toBeUndefined()
          expect(em(f + 30, y + espelho - 1)).toBe('faixa-antiderrapante')
        }
        // Do canto de dentro do degrau, na perpendicular à inclinação
        const h = Math.hypot(espelho, cobertor), ponto = (v: number) => [x0 + cobertor + 25 + recuo + (v * espelho) / h, base + espelho - 35 - (v * cobertor) / h] as const
        expect(em(...ponto(garganta - 2))).toBe('betao-armado'); // No arranque, abaixo do topo do pavimento já é o pé da escada, a prumo
        const fora = ponto(garganta + 2); if (id === 'escadaChegada' || fora[1] > 90) expect(em(...fora)).toBe('reboco')
        // Costas do pé da escada a prumo: a betonilha começa no mesmo sítio em toda a altura
        if (id === 'escadaArranque') { const inicio = (y: number) => { let k = 700; while (em(k, y) === 'betonilha') k--; return k }; expect(inicio(8)).toBe(inicio(62)) }
        // A banda tem 8 mm: de 4 em 4 mm não se salta por cima dela
        for (const y of [7, 30, 62]) { const l = Array.from({ length: 350 }, (_, i) => em(i * 4 - 330, y)); l.forEach((m, i) => { if (m === 'betonilha') expect([l[i - 1], l[i + 1]], `${id} ${y}`).not.toContain('betao-armado') }) }
      }
    }
  })
  it('regra do passo: a escada de partida dá 630 mm', () => { expect(passoDe(modelos.find((m) => m.id === 'escadaArranque')!.criar({}, t).modelo!.medidas)).toBe(630); expect(passoBom(630)).toBe(true); expect(passoBom(2 * 180 + 320)).toBe(false); expect(passoDe({ laje: 200 })).toBeNull() })
  it('guarda: 1100 mm acima do pavimento, vão por baixo do vidro com menos de 90 mm e membrana furada só no modelo sobre a laje', () => {
    for (const id of ['guardaFrente', 'guardaTopo']) for (const betonilha of [50, 80]) {
      const d = criar(id, { betonilha }), piso = betonilha + 19, r = d.objetos.flatMap((o) => (o.tipo === 'retangulo' ? [o] : [])), topo = Math.max(...r.map((o) => o.y + o.altura)), vidro = r.find((o) => o.materialId === 'vidro')!
      expect(topo - piso).toBe(1100); expect(vidro.y - piso).toBeLessThan(90)
      const membrana = (x: number) => pecaEm(d.objetos, { x, y: 2 })?.materialId === 'membrana-betuminosa'
      const continua = [...Array(59)].every((_, k) => membrana(3 + k * 10)); expect(continua).toBe(id === 'guardaFrente')
      if (id === 'guardaTopo') for (const x of [73, 127]) expect(pecaEm(d.objetos, { x, y: piso + 95 })?.materialId).toBe('membrana-betuminosa')
    }
  })
  it('fachada ventilada: o ar entra em baixo, sai em cima e o isolamento não se interrompe', () => {
    const em = (d: Documento, x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId ?? null
    for (const caixaAr of [40, 80]) {
      const d = -80 - caixaAr, f = d - 30, meio = d + caixaAr / 2
      const a = criar('ventiladaArranque', { caixaAr }); expect(em(a, f - 5, -75)).toBeNull(); expect(em(a, meio, -10)).toBeNull(); expect(em(a, meio, 20)).toBeNull()
      for (let y = -555; y < 330; y += 10) expect(em(a, -40, y)).toMatch(/xps|la-mineral/)
      // Entre a aba da chapa e a placa há folga, e por cima da placa também
      for (const id of ['ventiladaTopo', 'ventiladaPeitoril']) {
        const p = criar(id, { caixaAr }), placas = p.objetos.flatMap((o) => (o.tipo === 'elemento' && o.camadas[0].materialId === 'pedra-natural' ? [o.y + o.comprimento] : [])), topo = Math.max(...placas)
        for (const x of [f - 10, f + 15, meio]) expect(em(p, x, topo + 10), `${id} ${x}`).toBeNull(); expect(em(p, f - 10, topo - 30)).toBeNull(); expect(em(p, f - 21, topo - 30)).toBe('aluminio')
      }
      const p = criar('ventiladaPadieira', { caixaAr }); expect(em(p, meio, 0)).toBeNull(); expect(em(p, meio, -85)).toBeNull(); expect(em(p, f + 15, -80)).toBe('pedra-natural')
      const o = criar('ventiladaOmbreira', { caixaAr }); expect(em(o, meio, 0)).toBeNull(); for (let x = d + 1; x < 0; x += 5) expect(em(o, x, -61)).toBe('aluminio')
      for (let y = -55; y < 330; y += 10) for (const q of [p, o]) expect(em(q, -5, y)).toBe('la-mineral')
    }
  })
  it('impermeabilização do duche contínua e pavimento abaixo do quarto', () => {
    const d = criar('banho'), membrana = (x: number, y: number) => pecaEm(d.objetos, { x, y })?.materialId === 'membrana-pvc'
    for (let x = 126; x < 750; x += 5) expect(membrana(x, 56.5)).toBe(true); for (let y = 56; y < 480; y += 5) expect(membrana(126.5, y)).toBe(true)
    const topo = (nome: string) => { const o = d.objetos.find((x) => x.tipo === 'elemento' && x.nome === nome); return o?.tipo === 'elemento' ? o.y + o.camadas.reduce((s, c) => s + c.espessura, 0) : NaN }
    expect(topo('Pavimento do quarto') - topo('Pavimento do duche')).toBe(6)
  })
  it('usar um modelo guarda a obra e pode anular-se', () => {
    const e = criarEstado(), antes = e.getState().projeto; e.getState().novoDetalhe(criar('banho'))
    expect(e.getState().doc).toMatchObject({ codigo: 'D02', nome: 'Casa de banho: duche', projeto: 'Casa de exemplo' }); e.getState().anular(); expect(e.getState().projeto).toBe(antes)
  })
})
