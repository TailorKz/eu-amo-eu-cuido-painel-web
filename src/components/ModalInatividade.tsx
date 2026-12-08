export interface ModalInatividadeProps {
  /** Controla a exibição do modal. */
  aberto: boolean;
  /** Segundos restantes até a desconexão automática. */
  tempoRestante: number;
  /** Chamado ao clicar em "Continuar conectado". */
  onContinuar: () => void;
}

export default function ModalInatividade({
  aberto,
  tempoRestante,
  onContinuar,
}: ModalInatividadeProps) {
  if (!aberto) return null;

  const segundos = Math.max(0, Math.ceil(tempoRestante));
  const textoSegundos = segundos === 1 ? "segundo" : "segundos";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="modal-inatividade-titulo"
        aria-describedby="modal-inatividade-descricao"
        className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full"
      >
        <h2 id="modal-inatividade-titulo" className="text-xl font-bold text-gray-800">
          Sessão expirando
        </h2>
        <p id="modal-inatividade-descricao" className="text-gray-600 mb-4">
          Você será desconectado em {segundos} {textoSegundos} por inatividade
        </p>
        <button
          type="button"
          onClick={onContinuar}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded"
        >
          Continuar conectado
        </button>
      </div>
    </div>
  );
}
