import { expect, it } from 'vitest'
import { t } from '../textos'
import { corpoOpiniao, escreverRespostas } from './pagina'

it('escreve as perguntas todas e assinala as que ficaram por responder', () => {
  const s = escreverRespostas({ ajuda: 'Quase tudo', falta: '  Mais modelos ' }, t)
  t.opiniao.perguntas.forEach((p) => expect(s).toContain(p.texto))
  expect(s).toContain('sem ajuda?\nQuase tudo'); expect(s).toContain('projeto teu?\nMais modelos'); expect(s.match(/\(sem resposta\)/g)).toHaveLength(2)
})
it('tem um campo por pergunta', () => t.opiniao.perguntas.forEach((p) => expect(corpoOpiniao(t)).toContain(`name="${p.id}"`)))
