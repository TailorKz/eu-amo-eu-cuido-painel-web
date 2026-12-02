import { Wrench } from "lucide-react";

interface ManutencaoProps {
  mensagem: string;
}

/**
 * Tela de "Sistema em Manutenção" do painel web.
 *
 * É exibida no lugar das rotas normais quando a flag global de manutenção está
 * ativa e o usuário logado não é SUPER_ADMIN. Sem menu, sem navegação e sem
 * chamadas adicionais: apenas a mensagem vinda do backend (ou o padrão).
 */
export default function Manutencao({ mensagem }: ManutencaoProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-10 text-center">
        <div className="mx-auto w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-6">
          <Wrench className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-3">
          Sistema em Manutenção
        </h1>
        <p className="text-gray-500 leading-relaxed">{mensagem}</p>
      </div>
    </div>
  );
}
