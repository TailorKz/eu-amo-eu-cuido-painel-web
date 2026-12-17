import { useCallback, useSyncExternalStore } from 'react';

/** Tema suportado pela aplicação. */
export type Tema = 'claro' | 'escuro';

/** Chave usada para persistir o tema no localStorage. */
export const CHAVE_TEMA = 'tema_painel';

/**
 * Lê o tema salvo no localStorage. Em caso de erro (ex.: localStorage
 * bloqueado) ou valor inválido, retorna o padrão "claro". Só considera
 * "escuro" quando o valor salvo for exatamente "escuro".
 */
export function lerTemaSalvo(): Tema {
  try {
    return localStorage.getItem(CHAVE_TEMA) === 'escuro' ? 'escuro' : 'claro';
  } catch {
    return 'claro';
  }
}

/**
 * Aplica o tema no DOM, adicionando ou removendo a classe "dark" no <html>.
 * O restante do visual (paleta escura) é resolvido pelo CSS global.
 */
export function aplicarTema(tema: Tema): void {
  document.documentElement.classList.toggle('dark', tema === 'escuro');
}

// ---------------------------------------------------------------------------
// Mini-store síncrona do tema.
//
// A Sidebar é renderizada duas vezes por página (desktop + drawer mobile) e
// ambas as instâncias são montadas ao mesmo tempo. Para manter o controle de
// tema sincronizado entre elas (e entre abas), o estado vive fora do React,
// em uma única variável de módulo, e é exposto via useSyncExternalStore.
// ---------------------------------------------------------------------------

let temaAtual: Tema = lerTemaSalvo();

const ouvintes = new Set<() => void>();

/** Registra um listener e devolve a função para cancelar a assinatura. */
function assinarTema(listener: () => void): () => void {
  ouvintes.add(listener);
  return () => {
    ouvintes.delete(listener);
  };
}

/** Avisa todos os assinantes que o tema mudou. */
function notificarTema(): void {
  ouvintes.forEach((listener) => listener());
}

/** Snapshot estável (string primitiva) lida pelo useSyncExternalStore. */
function getSnapshot(): Tema {
  return temaAtual;
}

/** Atualiza o tema: DOM imediato + persistência + notificação dos assinantes. */
function definirTema(tema: Tema): void {
  temaAtual = tema;
  aplicarTema(tema);
  try {
    localStorage.setItem(CHAVE_TEMA, tema);
  } catch {
    // Ignora falhas de escrita (ex.: localStorage cheio ou bloqueado).
  }
  notificarTema();
}

/** Sincroniza o estado quando outra aba altera o tema (evento "storage"). */
function escutarStorage(evento: StorageEvent): void {
  if (evento.key !== CHAVE_TEMA) return;
  temaAtual = lerTemaSalvo();
  notificarTema();
}

// Registrado uma única vez, no carregamento do módulo.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', escutarStorage);
}

/**
 * Hook de tema. Retorna o tema atual, um booleano `escuro` e a função
 * `alternar` que alterna entre "claro" e "escuro", sincronizando todas as
 * instâncias do componente que usam este hook.
 */
export function useTema() {
  const tema = useSyncExternalStore(assinarTema, getSnapshot, getSnapshot);

  const alternar = useCallback(() => {
    definirTema(temaAtual === 'escuro' ? 'claro' : 'escuro');
  }, []);

  return { tema, escuro: tema === 'escuro', alternar };
}
