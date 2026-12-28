import { expect, it } from 'vitest'
import { casos } from '../modelo/contas'
import { t } from '../textos'
import { corpoContas } from './pagina'

it('mostra todos os casos, e todos coincidem', () => {
  const h = corpoContas(t, 2026)
  expect(h.split(t.contas.igual)).toHaveLength(casos.length + 1); expect(h).not.toContain(t.contas.diferente); expect(h).not.toMatch(/undefined|NaN/)
})
it('os fatores fora de validade não mudam a comparação', () => expect(corpoContas(t, 2030)).not.toContain(t.contas.diferente))
