import { expect, it } from 'vitest'
import { t } from '../textos'
import { corpoEntrada } from './pagina'

const h = corpoEntrada(t, 2026, { parede: 'abc', cobertura: null, caixilho: 'def' })
it('mostra os valores calculados e o que fica de fora', () => {
  expect(h.match(/0,42 W\/\(m²·K\)/g)).toHaveLength(2); expect(h).toContain('0,33 W/(m²·K)<small>não conta: brita, geotêxtil, membrana betuminosa e correção da água da chuva</small>')
  expect(h.match(/25,5 kg CO₂e\/m²<small>não conta: reboco armado sobre isolamento<\/small>/g)).toHaveLength(2); expect(h).toContain('91,6 kg CO₂e/m²</dd>'); expect(h).not.toMatch(/undefined|NaN/)
})
it('liga cada exemplo à app e à página da obra, quando há ligação', () => { for (const e of ['parede', 'cobertura', 'caixilho']) expect(h).toContain(`./app/#exemplo=${e}`); expect(h.match(/\.\/v\/#/g)).toHaveLength(2) })
