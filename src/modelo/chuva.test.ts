import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { calcularChuva, CHUVAS, opcoesChuva, usarEspessura } from './chuva'
import { CLIMAS } from './clima'
import { documentoVazio } from './exemplo'
import { calcularExigencias, resumoU } from './exigencias'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { comporRelatorios } from './folhaRelatorios'
import { modelos } from './modelos'
import { laje } from './modelos/pecasModelo'
import { projetoDe } from './projeto'
import { relatorioExigencias } from './relatorioExigencias'
import { relatorioTermico } from './relatorioTermico'
import { calcularTermica } from './termica'
import type { Documento, EscolhaChuva, LinhaCalculo } from './tipos'

const criar = (id: string, medidas = {}) => modelos.find((m) => m.id === id)!.criar(medidas, t)
const contas = (doc: Documento, chuva: EscolhaChuva = {}, local = 'lisboa', concelho?: string) => {
  const linha: LinhaCalculo = { ...doc.linhas![0], chuva, vapor: { local, uso: 55 }, legal: { edificio: 'habitacao', altura: 'baixa', ...(concelho ? { concelho, altitude: 100 } : {}) } }, r = calcularTermica(doc, linha)!, e = calcularExigencias(r, linha)
  return { linha, r, e, c: e.chuva }
}
/** Camadas de cima para baixo, com a linha a atravessá-las todas. */
const cobertura = (...camadas: [string, number][]): Documento => ({ ...documentoVazio('x'), objetos: [laje('C', 0, 500, 0, camadas)], linhas: [{ id: 'l', a: { x: 100, y: 200 }, b: { x: 100, y: -900 } }] })

describe('chuva na cobertura invertida (EN ISO 6946, F.4)', () => {
  it('dá os valores feitos à mão', () => {
    // 1/3,0564 + 3 × 0,04 × (2,7027/3,0564)²
    expect(contas(criar('cobertura')).e.U).toBeCloseTo(0.421, 3); expect(contas(criar('cobertura', { isolamentoCobertura: 120 })).e.U).toBeCloseTo(0.376, 3)
    expect(contas(criar('cobertura'), {}, 'braga').e.U).toBeCloseTo(0.497, 3); expect(contas(criar('coberturaAjardinada'), {}, 'braga').e.U).toBeCloseTo(0.377, 3)
    expect(contas(criar('cobertura', { isolamentoCobertura: 120 }), { juntas: 'ensaio', ensaio: { valor: 0.001, fonte: 'ficha' } }, 'braga').e.U).toBeCloseTo(0.282, 3)
  })
  it('muda o resultado legal: 100 mm passa o máximo em Lisboa e 120 mm chegam', () => {
    expect(resumoU(contas(criar('cobertura')).e)).toEqual({ estado: 'naoCumpre', max: 0.4 }); expect(resumoU(contas(criar('cobertura', { isolamentoCobertura: 120 })).e)!.estado).toBe('cumpre')
  })
  it('sem a fonte do ensaio não corrige nem diz que cumpre', () => {
    const { e, c, r } = contas(criar('cobertura'), { juntas: 'ensaio', ensaio: { valor: 0.001 } })
    expect(c).toMatchObject({ estado: 'semEnsaio', delta: null }); expect(e.U).toBe(r.U); expect(resumoU(e)!.estado).toBe('porConfirmar'); expect(relatorioExigencias(e, t).avisos.join()).toContain('Falta o valor do ensaio'); expect(relatorioTermico(r, t, c).avisos.join()).toContain('Falta o valor do ensaio')
  })
  it('só XPS tem correção; acima do máximo continua acima', () => {
    const pir = cobertura(['brita', 50], ['pir', 100], ['membrana-betuminosa', 4], ['betao-armado', 200]), { c, e } = contas(pir)
    expect(c).toMatchObject({ estado: 'outroIsolante', delta: null, camada: null }); expect(resumoU(e)!.estado).toBe('porConfirmar')
    expect(resumoU(contas(cobertura(['brita', 50], ['eps', 20], ['membrana-betuminosa', 4], ['betao-armado', 200])).e)!.estado).toBe('naoCumpre')
  })
  it('não se aplica a coberturas correntes, telhados, paredes nem pavimentos', () => {
    for (const d of [cobertura(['brita', 50], ['membrana-betuminosa', 4], ['xps', 100], ['barreira-vapor', 1], ['betao-armado', 200]), cobertura(['brita', 50], ['xps', 100], ['barreira-vapor', 1], ['betao-armado', 200]), cobertura(['telha', 20], ['xps', 100], ['membrana-betuminosa', 4], ['betao-armado', 200]), criar('parede')]) expect(contas(d).c).toBeNull()
    const d = criar('cobertura'); expect(calcularExigencias(calcularTermica(d, { ...d.linhas![0], entreEspacos: true })!, d.linhas![0]).chuva).toBeNull()
    const l = d.linhas![0], virada = { ...l, a: l.b, b: l.a }; expect(calcularChuva(calcularTermica(d, virada)!, virada, 'lisboa')).toBeNull()
  })
  it('a chuva é a da cidade, nunca abaixo de 3, e a escrita à mão ganha', () => {
    const p = (...a: [EscolhaChuva?, string?, string?]) => contas(criar('cobertura'), ...a).c!.p, d = criar('cobertura')
    expect(p()).toMatchObject({ valor: 3, de: 'defeito' }); expect(p({}, 'porto')).toMatchObject({ valor: 4.41, de: 'cidade', cidade: 'Porto' }); expect(p({}, 'lisboa', 'Braga')).toMatchObject({ valor: 5.43, cidade: 'Braga' }); expect(p({}, 'lisboa', 'Caminha')).toMatchObject({ valor: 6.06, cidade: 'Viana do Castelo' })
    expect(p({ precipitacao: { valor: 2.7 } }, 'porto')).toMatchObject({ valor: 2.7, de: 'escrita' }); expect(p({}, 'outro')).toMatchObject({ valor: 3, de: 'defeito', cidade: null }); expect(CLIMAS.every((c) => CHUVAS[c.id] > 1)).toBe(true); expect(d.linhas![0].chuva).toBeUndefined()
  })
  it('as opções batem certo com a conta feita no desenho com essa espessura', () => {
    const d = criar('cobertura'), { r, c, linha } = contas(d), o = opcoesChuva(r, c!)
    expect(o.map((k) => k.espessura)).toEqual([80, 100, 120, 140, 160, 180, 200]); expect(o[1]).toMatchObject({ atual: true, comChuva: expect.closeTo(c!.U, 9) })
    const f = usarEspessura(d, linha, 100, 140, t); if (f?.tipo !== 'modelo') throw new Error('modelo')
    expect(contas({ ...f.feito.doc, linhas: d.linhas }).e.U).toBeCloseTo(o[3].comChuva!, 9); expect(usarEspessura(d, linha, 100, 200, t)?.tipo).toBe('limites')
  })
  it('numa peça solta a face de baixo fica no sítio; camada bloqueada não muda', () => {
    const d = cobertura(['brita', 50], ['xps', 100], ['membrana-betuminosa', 4], ['betao-armado', 200]), { linha, r, c } = contas(d), f = usarEspessura(d, linha, 100, 200, t); if (f?.tipo !== 'peca') throw new Error('peca')
    expect(contas({ ...f.doc, linhas: d.linhas }).e.U).toBeCloseTo(opcoesChuva(r, c!)[6].comChuva!, 9)
    const [a, b] = [d, f.doc].map((x) => calcularTermica(x, linha)!.travessia); expect(b.ate.y).toBeCloseTo(a.ate.y, 6); expect(b.de.y).toBeCloseTo(a.de.y + 100, 6)
    expect(usarEspessura({ ...d, layers: d.layers.map((l) => ({ ...l, bloqueado: true })) }, linha, 100, 200, t)).toEqual({ tipo: 'bloqueado' })
  })
  it('o relatório mostra a conta e a cobertura corrente cabe numa folha A4', () => {
    for (const [id, local] of [['cobertura', 'braga'], ['coberturaAjardinada', 'viana-do-castelo'], ['cobertura', 'lisboa']]) {
      const d = criar(id), { r, c } = contas(d, {}, local), rel = relatorioTermico(r, t, c), f = comporRelatorios(d, r, [rel], t, new Date(2026, 11, 29))
      expect(f.semLetra).toEqual([]); expect(f.paginas).toHaveLength(id === 'cobertura' ? 1 : 2); expect(rel.formula).toHaveLength(4)
    }
    const { r, c } = contas(criar('cobertura')), rel = relatorioTermico(r, t, c); expect(rel.resultado).toBe('U = 0,42 W/(m²·K)'); expect(rel.nota).toContain('Sem ela seria 0,33'); expect(rel.formula[2]).toMatch(/= 0,094\. U = 0,327 \+ 0,094 = 0,421$/)
  })
  it('as escolhas guardam-se no ficheiro e valores impossíveis são recusados', () => {
    const chuva: EscolhaChuva = { juntas: 'ensaio', ensaio: { valor: 0.002, fonte: 'f' }, precipitacao: { valor: 2.7, fonte: 'IPMA' } }, d = criar('cobertura'), com = (c: unknown) => escreverProjeto(projetoDe({ ...d, linhas: [{ ...d.linhas![0], chuva: c as EscolhaChuva }] }))
    const lido = lerProjeto(com(chuva)); expect('projeto' in lido && lido.projeto.detalhes[0].linhas![0].chuva).toEqual(chuva)
    for (const mau of [{ juntas: 'x' }, { ensaio: { valor: 0.5 } }, { precipitacao: { valor: 0 } }]) expect(lerProjeto(com(mau))).toMatchObject({ erro: 'invalido' })
  })
})
