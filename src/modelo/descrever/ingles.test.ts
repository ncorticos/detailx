import { expect, it } from 'vitest'
import { en } from '../../textos/en'
import { pt } from '../../textos/pt'
import { modelos } from '../modelos'
import type { Atual } from '../modelos/remodelar'
import { lerAlteracao } from './alteracao'
import { comoEscrito, paraPortugues } from './ingles'

const atualDe = (id: string): Atual => {
  const m = modelos.find((x) => x.id === id)!, materiais = Object.fromEntries(m.partes.map((p) => [p.id, p.inicial]))
  return { id: m.id, medidas: Object.fromEntries(m.parametros.map((p) => [p.id, p.inicial])), materiais, tem: [...Object.values(materiais), 'xps', 'betonilha', 'betao-armado'] } as unknown as Atual
}
/** O que muda, sem as palavras de onde veio. */
const feito = (frase: string, id: string) => {
  const i = lerAlteracao(frase, atualDe(id)), v = (o: object) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, (x as { valor: unknown }).valor]))
  return { medidas: v(i.medidas), materiais: v(i.materiais), perguntas: i.perguntas, faltas: i.faltas.map((f) => f.motivo), semUso: i.semUso.length }
}
const pares = Object.entries(pt.alterar.exemplos).flatMap(([id, l]) => l.map((p, k) => [id, p, en.alterar.exemplos[id as keyof typeof en.alterar.exemplos][k]] as const))
it.each(pares)('%s: «%s» faz o mesmo que «%s»', (id, p, e) => {
  const r = feito(paraPortugues(e).pt, id)
  expect(r).toEqual(feito(p, id))
  expect(Object.keys(r.medidas).length + Object.keys(r.materiais).length + r.perguntas.length).toBeGreaterThan(0)
})
it.each([
  ['parede', 'Make the insulation 100 mm thick', { isolamento: 100 }], ['parede', 'Increase the insulation by 2 cm', { isolamento: 100 }], ['parede', 'reduce the insulation by 2 cm', { isolamento: 60 }],
  ['parede', 'Add 2 cm more to the insulation', { isolamento: 100 }], ['parede', 'insulation from 8 to 12 cm', { isolamento: 120 }], ['fundacao', 'I want 10 cm of insulation in the floor', { isolamentoPavimento: 100 }],
])('%s: «%s»', (id, frase, medidas) => expect(feito(paraPortugues(frase).pt, id).medidas).toEqual(medidas))
it('troca materiais ditos de várias maneiras', () => {
  for (const f of ['Swap the cork for mineral wool', 'Use mineral wool instead of cork', 'replace cork by mineral wool']) expect(feito(paraPortugues(f).pt, 'parede').materiais).toEqual({ isolamento: 'la-mineral' })
})
it('diz o que não percebeu com as palavras da pessoa', () => {
  const f = 'Change the insulation to 90 cm and add a balcony', p = paraPortugues(f), i = comoEscrito(lerAlteracao(p.pt, atualDe('parede')), p)
  expect(i.faltas.map((x) => x.trecho).every((x) => f.includes(x)), JSON.stringify(i.faltas)).toBe(true)
  expect(i.faltas.length).toBeGreaterThan(1)
})
it('não mexe numa frase em português', () => expect(paraPortugues('Passa a laje para 20 cm').pt).toBe('Passa a laje para 20 cm'))
