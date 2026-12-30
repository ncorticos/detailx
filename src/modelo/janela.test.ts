import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { compararSolucoes, JANELA, localDaJanela } from './comparaU'
import { documentoVazio } from './exemplo'
import { escreverProjeto, lerProjeto } from './ficheiro'
import { ligacaoDe } from './fontes'
import { calcularJanela, JANELA_INICIAL, opcoesVidro, ufQueCumpre } from './janela'
import { projetoDe } from './projeto'
import { relatorioJanela } from './relatorioJanela'
import { comporRelatorios } from './folhaRelatorios'
import type { EscolhaJanela, Legal, Projeto } from './tipos'

const PERSIANA = { fora: { tipo: 'persianaPlastica' } } as const, PORTADA = { fora: { tipo: 'portadaOpaca' } } as const
const casa: Legal = { edificio: 'habitacao', altura: 'baixa' }, em = (concelho: string, altitude: number, l: Partial<Legal> = {}): Legal => ({ ...casa, concelho, altitude, ...l }), lisboa = em('Lisboa', 64)
const conta = (m: Partial<EscolhaJanela>, legal: Legal = lisboa) => calcularJanela({ ...JANELA_INICIAL, ...m }, { legal })
const pvc = { caixilho: 'pvc3' } as const, obra = (janela?: EscolhaJanela): Projeto => { const p = projetoDe(documentoVazio('x')); return { ...p, detalhes: p.detalhes.map((d) => ({ ...d, ...(janela ? { janela } : {}) })) } }

describe('Uw de uma janela', () => {
  it('soma vidro, caixilho e bordo, pelas áreas', () => {
    const c = conta(pvc); expect(c.areas!.vidro).toBeCloseTo(1.08, 9); expect(c.areas!.caixilho).toBeCloseTo(0.6, 9); expect(c.areas!.bordo).toBeCloseTo(6.6, 9)
    expect(c.U).toBeCloseTo((1.08 * 1.9 + 0.6 * 2 + 6.6 * 0.08) / 1.68, 9); expect(c.U).toBeCloseTo(2.25, 3); expect(c.estado).toBe('cumpre')
  })
  it('a persiana conta em habitação, pela média, e não em serviços', () => {
    const c = conta({ ...pvc, protecoes: PERSIANA }); expect(c.fechada).toBeCloseTo(1.654, 3); expect(c.U).toBeCloseTo(1.952, 3)
    const s = conta({ ...pvc, protecoes: PERSIANA }, { ...lisboa, edificio: 'servicos' }); expect(s.media).toBeNull(); expect([s.U!.toFixed(3), s.max]).toEqual(['2.250', 3.3])
  })
  it('na horizontal muda a resistência superficial e a persiana não conta', () => {
    const c = conta({ modo: 'ficha', Uw: { valor: 2.1, fonte: 'Ficha' }, horizontal: true, protecoes: PERSIANA }); expect(c.U).toBeCloseTo(2.241, 3); expect(c.vertical).toBe(2.1); expect(c.media).toBeNull()
  })
  it('sem fonte não há resultado; um Uf escrito ganha ao da norma', () => {
    expect(conta({}).faltam).toEqual(['Uf']); expect(conta({ Uf: { valor: 2.4 } }).U).toBeNull(); expect(conta({ Uf: { valor: 2.4, fonte: 'Ficha' } }).U).toBeCloseTo(2.511, 3)
    expect(conta({ ...pvc, Uf: { valor: 1.2 } }).U).toBeNull(); expect(conta({ ...pvc, Uf: { valor: 1.2, fonte: 'Ficha' } }).Uf).toBe(1.2)
    expect(conta({ modo: 'ficha', Uw: { valor: 1.3 } }).estado).toBe('porConfirmar'); expect(conta({ vidro: 'ficha', Ug: { valor: 1.1 } }).faltam).toEqual(['Ug', 'Uf'])
  })
  it('sem vidro à vista não há conta', () => { const c = conta({ ...pvc, largura: 300, vidros: 2, aro: 100 }); expect([c.areas, c.U, c.ufMax]).toEqual([null, null, null]); expect(c.faltam).toEqual(['medidas']) })
})
describe('máximo da tabela 6', () => {
  it.each([['Lisboa', 64, 2.8], ['Braga', 193, 2.4], ['Bragança', 676, 2.2], ['Ponta Delgada', 21, 2.9]])('%s a %d m: %d', (c, z, max) => { expect(conta(pvc, em(c, z)).max).toBe(max); expect(conta(pvc, em(c, z, { edificio: 'servicos' })).max).toBe(3.3) })
  it('sem local não conclui', () => { const c = conta(pvc, em('Sintra', 0, { altitude: undefined })); expect([c.max, c.estado]).toEqual([null, 'porConfirmar']); expect(relatorioJanela(c, t).avisos).toEqual([t.relatorios.exigencias.semAltitude]) })
  it('até 3,00 em habitação lembra o conforto térmico', () => {
    const b = em('Bragança', 676); expect(conta(pvc, b)).toMatchObject({ estado: 'naoCumpre', comConforto: true }); expect(conta(pvc, { ...b, edificio: 'servicos' }).comConforto).toBe(false); expect(conta({ ...pvc, vidro: 'simples' }, b).comConforto).toBe(false)
  })
})
describe('caixilho que cumpre', () => {
  it('por vidro, em Lisboa', () => { expect(opcoesVidro(conta({}), { legal: lisboa }).map((o) => ufQueCumpre(o.conta))).toEqual([null, 1.9, 3.2]) })
  it.each([{}, { protecoes: PERSIANA }, { horizontal: true }, { protecoes: PORTADA, vidro: 'duplo' }] as Partial<EscolhaJanela>[])('no limite dá o máximo: %o', (m) => {
    const uf = conta(m).ufMax!; expect(conta({ ...m, Uf: { valor: uf, fonte: 'x' } }).U).toBeCloseTo(2.8, 9)
  })
})
describe('janela no projeto', () => {
  const cheia: EscolhaJanela = { ...JANELA_INICIAL, vidro: 'ficha', Ug: { valor: 1.1, fonte: 'Vidro' }, Uf: { valor: 2.4, fonte: 'Aro' }, Uw: { valor: 1.6 }, protecoes: { fora: { tipo: 'persianaMetal', cor: 'escura' }, dentro: { tipo: 'cortinaOpaca', fixa: true } }, g: { valor: 0.5, fonte: 'Vidro' }, gtot: { valor: 0.08 }, virada: 'SO', recuo: 120, pala: 800, acima: 100, esquerda: 50, direita: 60, fraca: true, base: 20, vaos: 3.5, horizontal: true, legal: lisboa }
  it('grava e lê', () => { const r = lerProjeto(escreverProjeto(obra(cheia))); expect('projeto' in r && r.projeto.detalhes[0].janela).toEqual(cheia) })
  it.each([{ largura: 10 }, { vidros: 1.5 }, { vidro: 'x' }, { Uf: { valor: 90 } }, { protecoes: { fora: { tipo: 'cortinaOpaca' } } }, { protecao: 'x', protecoes: undefined }, { virada: 'X' }, { g: { valor: 2 } }, { recuo: -1 }, { modo: 1 }])('recusa %o', (m) => { expect(lerProjeto(escreverProjeto(obra({ ...cheia, ...m } as EscolhaJanela)))).toMatchObject({ erro: 'invalido' }) })
  it('entra na lista das soluções com o local da obra', () => {
    const p = obra({ ...JANELA_INICIAL, ...pvc, protecoes: PERSIANA, legal: em('Braga', 193) }), [s] = compararSolucoes(p)
    expect(s).toMatchObject({ linhaId: JANELA, resumo: { max: 2.4, estado: 'cumpre' } }); expect(s.conta.U).toBeCloseTo(1.952, 3)
    const comLinha = { ...p, detalhes: p.detalhes.map((d) => ({ ...d, linhas: [{ id: 'l', a: { x: 0, y: 0 }, b: { x: 9, y: 0 }, legal: em('Bragança', 676) }] })) }; expect(localDaJanela(comLinha, comLinha.detalhes[0]).legal!.concelho).toBe('Bragança')
  })
  it('o relatório cabe numa folha, com fontes e sem letras em falta', () => {
    for (const m of [pvc, { ...pvc, protecoes: PORTADA }, { ...pvc, horizontal: true }, {}, { modo: 'ficha', Uw: { valor: 1.4, fonte: 'Ficha' } }] as Partial<EscolhaJanela>[]) {
      const rel = relatorioJanela(conta(m), t), f = comporRelatorios(documentoVazio('x'), null, [rel], t, new Date(2026, 11, 30)); expect([f.paginas.length, f.semLetra]).toEqual([1, []])
    }
    const rel = relatorioJanela(conta({ ...pvc, protecoes: PORTADA }), t); expect(rel.linhas).toHaveLength(6); expect(rel.linhas.every((l) => l.ligacao)).toBe(true); expect(rel.resultado).toMatch(/^Uw dia e noite = /)
    expect(ligacaoDe(rel.outrasFontes![0])).toContain('diariodarepublica'); expect(rel.fonteFormula!.ligacao).toContain('sce.pt')
  })
})
