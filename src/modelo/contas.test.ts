import { describe, expect, it } from 'vitest'
import { t } from '../textos'
import { casos, escreverConta, naApp } from './contas'

/** Faz a conta escrita, sem usar nada da app. */
const fazer = (c: string) => { expect(c).toMatch(/^(?:[\d.]+|[-+*/() ]|log)+$/); return Function('log', `return ${c}`)(Math.log10) as number }
const meia = (casas: number) => 0.5 * 10 ** -casas + 1e-9

describe.each(casos)('conta à mão: $id', (caso) => {
  const app = naApp(caso, t, 2026), daMao = caso.linhas.flatMap((l) => ('material' in l.de ? [{ ...l.de, valor: l.valor }] : []))
  it('as parcelas escritas dão o que está escrito', () => caso.linhas.forEach((l) => { if (l.conta) expect(Math.abs(fazer(l.conta) - l.valor)).toBeLessThanOrEqual(meia(caso.casas)) }))
  it('a soma, sem arredondar as parcelas, dá o total', () => expect(Math.abs(caso.linhas.reduce((n, l) => n + (l.conta ? fazer(l.conta) : l.valor), 0) - caso.total)).toBeLessThanOrEqual(meia(caso.casas) + 0.001))
  it('a última conta dá o resultado', () => {
    const n = Number(/[\d]+(?:,\d+)?/.exec(caso.resultado)![0].replace(',', '.')), casas = /,(\d+)/.exec(caso.resultado)?.[1].length ?? 0
    expect(Math.abs((caso.final ? fazer(caso.final) : caso.linhas.reduce((x, l) => x + (l.conta ? fazer(l.conta) : l.valor), 0)) - n)).toBeLessThanOrEqual(meia(casas))
  })
  it('a app usa as mesmas camadas e dá o mesmo em cada uma', () => {
    expect(app.valores.map((v) => [v.material, v.espessura])).toEqual(daMao.map((v) => [v.material, v.espessura]))
    app.valores.forEach((v, i) => expect(Math.abs(v.valor - daMao[i].valor)).toBeLessThanOrEqual(meia(caso.casas)))
  })
  it('a app mostra o mesmo total, o mesmo resultado e as mesmas faltas', () => {
    expect(Math.abs(app.total - caso.total)).toBeLessThanOrEqual(meia(caso.casas)); expect(app.resultado).toBe(caso.resultado); expect(app.semValor).toEqual(caso.semValor)
  })
})
it('escreve a conta em português', () => expect(escreverConta('36.5 * log(631) - 38.5 / 2')).toBe('36,5 × log(631) − 38,5 ÷ 2'))
