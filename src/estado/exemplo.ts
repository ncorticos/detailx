// Abre na app um exemplo da página de entrada, sem perder o trabalho que lá estiver.
import { criarExemplo, type Exemplo } from '../modelo/exemplos'
import { projetoDe } from '../modelo/projeto'
import { t } from '../textos'
import { useEditor } from './editor'

export function abrirExemplo(id: Exemplo) {
  const s = useEditor.getState(), doc = criarExemplo(id, t)
  if (s.projeto !== s.guardado) {
    // Há trabalho por guardar: o exemplo junta-se a ele, como mais um detalhe
    s.novoDetalhe(doc)
    useEditor.setState({ aviso: `${t.entrada.junto} ${useEditor.getState().doc.codigo}.` })
    return
  }
  const projeto = projetoDe(doc)
  s.carregar(projeto, null)
  useEditor.setState({ guardado: projeto, recuperado: false })
}
