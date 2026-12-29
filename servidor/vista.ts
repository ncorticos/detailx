// O que aparece dentro da conversa: o desenho, a conta e o botão para abrir na app. Desenha com o que a IA pediu, sem ir à rede.
import { App } from '@modelcontextprotocol/ext-apps'
import { escreverSvg } from '../src/exportar/svg'
import { caixaFormas, formasDesenho, transformar } from '../src/modelo/desenho'
import type { Documento } from '../src/modelo/tipos'
import { escreverLigacaoIA } from '../src/partilha/ligacaoIA'
import { t } from '../src/textos'
import { daIA, prepararPormenor, type Pedido } from './pormenor'

const s = t.servidor.vista, raiz = document.getElementById('raiz')!, app = new App({ name: 'detalhes-construtivos', version: '1.0.0' })
const el = (tag: string, texto = '', classe = '') => Object.assign(document.createElement(tag), { textContent: texto, className: classe })

function svgDe(doc: Documento): string {
  const formas = formasDesenho(doc), c = caixaFormas(formas), k = 1 / doc.escala
  return c ? escreverSvg(transformar(formas, k, 2 - c.x1 * k, 2 - c.y1 * k), Math.ceil((c.x2 - c.x1) * k + 4), Math.ceil((c.y2 - c.y1) * k + 4), doc.nome) : ''
}

async function mostrar(p: Pedido) {
  const r = prepararPormenor(p)
  if ('recusado' in r) { raiz.replaceChildren(el('p', s.recusado, 'nota')); return }
  const ligacao = await escreverLigacaoIA(daIA(p)), desenho = el('div'), fim = el('div', '', 'fim'), abrir = el('button', s.abrir)
  desenho.id = 'desenho'
  // escreverSvg escapa todos os textos
  desenho.innerHTML = svgDe(r.doc)
  abrir.addEventListener('click', async () => {
    const { isError } = await app.openLink({ url: ligacao }).catch(() => ({ isError: true }))
    if (isError && !document.getElementById('falhou')) raiz.append(Object.assign(el('p', s.naoAbriu, 'nota'), { id: 'falhou' }))
  })
  fim.append(abrir, ...(r.contas[0] ? [el('span', r.contas[0])] : []), ...(r.avisos.length ? [el('span', r.avisos.length === 1 ? s.umAviso : s.avisos.replace('{n}', String(r.avisos.length)), 'nota')] : []))
  raiz.replaceChildren(el('h1', r.doc.nome), desenho, fim, el('p', s.nota, 'nota'))
}

raiz.replaceChildren(el('p', s.espera, 'nota'))
app.ontoolinput = ({ arguments: p }) => { void mostrar(p ?? {}) }
void app.connect()
