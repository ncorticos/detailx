// Gestos do visualizador: dois dedos ampliam, um dedo arrasta, tocar liga o número à legenda.
/** Vai escrita por extenso dentro da página que se descarrega: não pode usar nada de fora de si própria. */
export function ligarObra(raiz: ParentNode) {
  const caixa = raiz.querySelector<HTMLElement>('.desenho'), svg = caixa?.querySelector('svg')
  if (!caixa || !svg) return
  const inicial = (svg.getAttribute('viewBox') ?? '0 0 1 1').split(' ').map(Number)
  let [x, y, l, a] = inicial
  const mostrar = () => svg.setAttribute('viewBox', [x, y, l, a].join(' '))
  /** mm de papel por píxel, com o desenho centrado na caixa. */
  const medida = () => { const r = svg.getBoundingClientRect(), k = Math.max(l / r.width, a / r.height); return { k, x0: r.left + (r.width - l / k) / 2, y0: r.top + (r.height - a / k) / 2 } }
  const ponto = (cx: number, cy: number) => { const m = medida(); return { x: x + (cx - m.x0) * m.k, y: y + (cy - m.y0) * m.k } }
  const ampliar = (f: number, cx: number, cy: number) => {
    const novo = Math.min(inicial[2] * 2, Math.max(inicial[2] / 30, l / f)), g = l / novo, p = ponto(cx, cy)
    x = p.x - (p.x - x) / g; y = p.y - (p.y - y) / g; l /= g; a /= g; mostrar()
  }
  const arrastar = (dx: number, dy: number) => {
    const { k } = medida()
    // O centro da vista não sai do desenho, para nunca se perder
    x = Math.min(inicial[2] - l / 2, Math.max(-l / 2, x - dx * k)); y = Math.min(inicial[3] - a / 2, Math.max(-a / 2, y - dy * k)); mostrar()
  }
  const escolher = (n: string | null, rolar: boolean) => {
    raiz.querySelectorAll('[data-n]').forEach((e) => {
      const sim = e.getAttribute('data-n') === n
      e.classList.toggle('escolhido', sim)
      if (e.tagName !== 'BUTTON') return
      e.setAttribute('aria-pressed', String(sim))
      if (sim && rolar) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    })
  }
  const tocar = (cx: number, cy: number) => {
    let melhor: string | null = null, perto = 26
    caixa.querySelectorAll('.aros circle').forEach((e) => {
      const r = e.getBoundingClientRect(), d = Math.max(0, Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy) - r.width / 2 + 8)
      if (d < perto) { perto = d; melhor = e.getAttribute('data-n') }
    })
    escolher(melhor, true)
  }
  const dedos = new Map<number, { x: number; y: number }>()
  let andou = 0, varios = false
  caixa.addEventListener('pointerdown', (e) => {
    if (e.button || (e.target as Element).closest('button')) return
    if (!dedos.size) { andou = 0; varios = false }
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); varios = varios || dedos.size > 1
    try { caixa.setPointerCapture(e.pointerId) } catch { /* o dedo já levantou */ }
  })
  caixa.addEventListener('pointermove', (e) => {
    const antes = dedos.get(e.pointerId)
    if (!antes) return
    const outro = [...dedos].find(([id]) => id !== e.pointerId)?.[1], agora = { x: e.clientX, y: e.clientY }
    andou += Math.hypot(agora.x - antes.x, agora.y - antes.y)
    if (outro) {
      const d1 = Math.hypot(antes.x - outro.x, antes.y - outro.y), d2 = Math.hypot(agora.x - outro.x, agora.y - outro.y)
      if (d1 > 0 && d2 > 0) ampliar(d2 / d1, (agora.x + outro.x) / 2, (agora.y + outro.y) / 2)
      arrastar((agora.x - antes.x) / 2, (agora.y - antes.y) / 2)
    } else if (andou > 8) arrastar(agora.x - antes.x, agora.y - antes.y)
    dedos.set(e.pointerId, agora)
  })
  const largar = (e: PointerEvent) => {
    if (!dedos.delete(e.pointerId)) return
    if (e.type === 'pointerup' && !dedos.size && !varios && andou <= 8) tocar(e.clientX, e.clientY)
  }
  caixa.addEventListener('pointerup', largar); caixa.addEventListener('pointercancel', largar)
  caixa.addEventListener('wheel', (e) => { e.preventDefault(); ampliar(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.clientX, e.clientY) }, { passive: false })
  const tudo = () => { [x, y, l, a] = inicial; mostrar() }
  caixa.querySelector('.tudo')?.addEventListener('click', tudo)
  caixa.addEventListener('keydown', (e) => {
    if (e.target !== caixa) return
    const r = svg.getBoundingClientRect(), meio = [r.left + r.width / 2, r.top + r.height / 2] as const
    const setas: Record<string, [number, number]> = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }
    if (setas[e.key]) arrastar(...setas[e.key])
    else if (e.key === '+' || e.key === '=') ampliar(1.4, ...meio)
    else if (e.key === '-') ampliar(1 / 1.4, ...meio)
    else if (e.key === '0') tudo()
    else return
    e.preventDefault()
  })
  raiz.querySelectorAll('.legenda button').forEach((b) => b.addEventListener('click', () => escolher(b.getAttribute('aria-pressed') === 'true' ? null : b.getAttribute('data-n'), false)))
}
