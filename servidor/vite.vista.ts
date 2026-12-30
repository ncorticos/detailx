// Escreve os textos fixos do servidor e junta a vista da conversa num só ficheiro HTML, com o código lá dentro: a conversa não a deixa ir buscar nada à rede.
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { escreverModelos, escreverRegras } from '../src/modelo/descrever/pedidoIA'
import { t } from '../src/textos'

export default defineConfig({
  root: 'servidor',
  build: { outDir: 'gerado', emptyOutDir: true, modulePreload: false, rollupOptions: { input: 'servidor/vista.html' } },
  plugins: [{
    name: 'num-so-ficheiro', enforce: 'post',
    generateBundle(_, saida) {
      const html = saida['vista.html'], js = Object.values(saida).filter((f) => f.type === 'chunk')
      if (html?.type !== 'asset' || js.length !== 1) throw new Error('a vista tem de dar um HTML e um só ficheiro de código')
      const codigo = js[0].code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')
      const antes = String(html.source), depois = antes.replace(/<script[^>]*src=[^>]*><\/script>/, '').replace('</body>', () => `<script type="module">${codigo}</script></body>`)
      if (depois.includes('src="')) throw new Error('ficou código por juntar')
      html.source = depois
      delete saida[js[0].fileName]
      this.emitFile({ type: 'asset', fileName: 'regras.txt', source: escreverRegras(t.servidor.inicio, readFileSync('docs/regras-da-app.md', 'utf8'), t) })
      this.emitFile({ type: 'asset', fileName: 'modelos.txt', source: escreverModelos(t) })
    },
  }],
})
