import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ChevronDown,
  ShieldCheck,
  Database,
  MapPin,
  Camera,
  Bell,
  Network,
  Building2,
  Lock,
  UserCheck,
  Trash2,
  UserCog,
  Mail,
  Phone,
} from "lucide-react";
import { Link } from "react-router-dom";

type Bloco = { tipo: "paragrafo"; texto: string } | { tipo: "lista"; itens: string[] };

interface Artigo {
  titulo: string;
  icone: LucideIcon;
  blocos: Bloco[];
}

const ARTIGOS: Artigo[] = [
  {
    titulo: "1. Coleta de Dados e Bases Legais",
    icone: Database,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Em conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018), coletamos apenas os dados estritamente necessários para o funcionamento do aplicativo:",
      },
      {
        tipo: "lista",
        itens: [
          "Nome completo: para identificação formal nas solicitações;",
          "Número de telefone: utilizado como credencial de login único por cidade, evitando duplicidade de contas e permitindo contato sobre a demanda;",
          "Cidade de residência: necessário para o correto isolamento dos dados entre municípios (arquitetura multi-tenant);",
          "Senha (criptografada): armazenada exclusivamente em formato hash seguro (bcrypt), nunca em texto plano.",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Bases Legais (Art. 7º da LGPD): O tratamento destes dados fundamenta-se na execução dos serviços da plataforma a pedido do titular (Art. 7º, V), no consentimento para recursos do dispositivo (Art. 7º, I) e no encaminhamento para execução de políticas públicas e atribuições legais de zeladoria pelo respectivo município (Art. 7º, III).",
      },
      {
        tipo: "paragrafo",
        texto:
          "Não coletamos e-mail, CPF, data de nascimento ou quaisquer dados pessoais sensíveis.",
      },
    ],
  },
  {
    titulo: "2. Uso da Localização (GPS)",
    icone: MapPin,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "O aplicativo solicita permissão para acessar sua localização geográfica exata (GPS) exclusivamente no momento em que você cria uma nova solicitação de zeladoria urbana. Essa informação é essencial para que a equipe responsável localize com precisão o problema reportado.",
      },
      {
        tipo: "lista",
        itens: [
          "Não rastreamos sua localização em segundo plano;",
          "Não armazenamos histórico de deslocamentos;",
          "A localização é usada apenas para preencher o endereço da solicitação, podendo ser ajustada manualmente pelo mapa interativo;",
          "Você pode negar a permissão de GPS e informar o endereço manualmente a qualquer momento.",
        ],
      },
    ],
  },
  {
    titulo: "3. Uso da Câmera e Imagens",
    icone: Camera,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "As fotografias capturadas pela câmera ou selecionadas pelo usuário dentro do aplicativo são enviadas de forma segura para nossos servidores e anexadas à sua solicitação, ficando visíveis exclusivamente para você e para as equipes encarregadas do atendimento no seu município.",
      },
      {
        tipo: "lista",
        itens: [
          "O acesso à câmera ou mídia ocorre apenas mediante sua ação direta ao anexar fotos à solicitação;",
          "As imagens são armazenadas em servidor seguro (Amazon AWS S3) com política de acesso controlado;",
          "As fotos são utilizadas exclusivamente para documentar, atender e comprovar a resolução do problema reportado;",
          "Fotos de resolução (anexadas pela equipe) ficam disponíveis para consulta do cidadão na própria solicitação.",
        ],
      },
    ],
  },
  {
    titulo: "4. Notificações Push",
    icone: Bell,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Com sua permissão, enviamos notificações push para mantê-lo informado sobre o andamento das suas solicitações, como mudanças de status (Em Andamento, Resolvido), alertas municipais e respostas oficiais.",
      },
      {
        tipo: "lista",
        itens: [
          "As notificações de acompanhamento são enviadas exclusivamente sobre as suas próprias solicitações;",
          "O token de notificação (identificador do dispositivo) é armazenado de forma segura e isolado por cidade;",
          "Você pode desativar as notificações a qualquer momento nas configurações do seu dispositivo;",
          "Não enviamos notificações de marketing comercial ou publicidade de terceiros.",
        ],
      },
    ],
  },
  {
    titulo: "5. Compartilhamento e Transferência Internacional",
    icone: Network,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Seus dados pessoais são compartilhados de forma restrita e apenas com as entidades estritamente necessárias para a prestação do serviço:",
      },
      {
        tipo: "lista",
        itens: [
          "Município / Entidade Contratante da sua localidade: gestores e equipes de atendimento do órgão competente têm acesso às solicitações da sua cidade, incluindo nome e telefone do solicitante, exclusivamente para fins de atendimento, contato e resolução da demanda;",
          "Amazon AWS S3: serviço de infraestrutura em nuvem para armazenamento seguro das imagens das solicitações;",
          "Twilio: serviço de mensageria utilizado para envio de notificações e códigos de verificação via WhatsApp/SMS.",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Transferência Internacional (Art. 33 da LGPD): Como os provedores de infraestrutura em nuvem (AWS e Twilio) possuem servidores globais, seus dados podem ser processados ou armazenados fora do território nacional, sempre sob padrões rigorosos de criptografia, segurança da informação e cláusulas contratuais compatíveis com a LGPD.",
      },
      {
        tipo: "paragrafo",
        texto:
          "Não vendemos, alugamos ou comercializamos seus dados com terceiros.",
      },
    ],
  },
  {
    titulo: "6. Isolamento de Dados por Cidade",
    icone: Building2,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "O sistema 'Eu Amo Eu Cuido' opera com arquitetura multi-tenant, o que significa que múltiplas cidades compartilham a mesma tecnologia, porém com isolamento lógico rigoroso de dados.",
      },
      {
        tipo: "lista",
        itens: [
          "Os dados de uma cidade jamais são acessados por outro município;",
          "Todas as consultas ao banco de dados são obrigatoriamente filtradas pelo identificador da cidade e validadas por token de autenticação;",
          "Gestores e agentes públicos autorizados têm acesso somente às solicitações vinculadas à sua própria jurisdição e área de atuação;",
          "O isolamento e o controle de acesso são garantidos por regras de segurança diretamente no servidor (back-end), impedindo que um cidadão acesse solicitações de terceiros.",
        ],
      },
    ],
  },
  {
    titulo: "7. Segurança dos Dados",
    icone: Lock,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Adotamos medidas técnicas e administrativas aptas a proteger seus dados pessoais contra acessos não autorizados, alteração, divulgação ou destruição:",
      },
      {
        tipo: "lista",
        itens: [
          "Senhas armazenadas exclusivamente com hash criptográfico bcrypt (irreversível);",
          "Comunicação entre aplicativo, painel e servidor protegida por criptografia em trânsito (HTTPS/TLS);",
          "Armazenamento de imagens em nuvem segura (AWS S3);",
          "Controle estrito de acesso baseado em funções no servidor (RBAC), segregando rigorosamente o ambiente do cidadão das áreas restritas à equipe municipal autorizada;",
          "Infraestrutura hospedada em ambiente seguro com rotinas de backup.",
        ],
      },
    ],
  },
  {
    titulo: "8. Seus Direitos (LGPD)",
    icone: UserCheck,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Conforme o Art. 18 da LGPD, você possui os seguintes direitos em relação aos seus dados pessoais:",
      },
      {
        tipo: "lista",
        itens: [
          "Confirmação e Acesso: saber se tratamos seus dados e solicitar acesso a eles;",
          "Correção: solicitar a atualização de dados incompletos, inexatos ou desatualizados;",
          "Eliminação: solicitar a exclusão da sua conta e dos seus dados pessoais;",
          "Portabilidade e Informação: solicitar informações sobre as entidades com as quais seus dados são compartilhados;",
          "Revogação de consentimento: retirar permissões concedidas (GPS, câmera, notificações) diretamente nas configurações do aparelho.",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Para exercer seus direitos, utilize a opção 'Excluir minha conta' disponível na tela de Perfil do aplicativo, ou entre em contato pelos nossos canais oficiais: e-mail contato@tesdesenvolve.com.br ou telefone/WhatsApp +55 49 99164-6337.",
      },
    ],
  },
  {
    titulo: "9. Retenção e Exclusão de Dados",
    icone: Trash2,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Mantemos seus dados pessoais apenas pelo tempo necessário para o cumprimento das finalidades descritas nesta política e das obrigações legais aplicáveis:",
      },
      {
        tipo: "lista",
        itens: [
          "Dados da conta: mantidos enquanto a sua conta permanecer ativa;",
          "Exclusão de conta: você pode excluir sua conta a qualquer momento pelo botão 'Excluir minha conta' no seu Perfil;",
          "Efeitos da exclusão: ao confirmar a exclusão, suas credenciais e dados de perfil são removidos. As solicitações de zeladoria urbana já protocoladas junto ao município são desvinculadas do perfil ativo e podem ser retidas pelo ente público exclusivamente para fins de histórico de atendimento de interesse público, prestação de contas e estatísticas municipais (nos termos do Art. 7º, III e Art. 16 da LGPD).",
        ],
      },
    ],
  },
  {
    titulo: "10. Controlador, Operadora e Encarregado (DPO)",
    icone: UserCog,
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "O aplicativo 'Eu Amo Eu Cuido' opera como uma plataforma tecnológica SaaS disponibilizada aos municípios e entidades contratantes para uso gratuito pelos cidadãos (usuários finais). Nos termos da LGPD, os agentes de tratamento estruturam-se da seguinte forma:",
      },
      {
        tipo: "lista",
        itens: [
          "Controlador de Dados: O Município ou Órgão Público contratante correspondente à cidade selecionada pelo usuário em seu cadastro, sendo o responsável pelas decisões referentes ao atendimento das demandas públicas da sua localidade;",
          "Operadora Tecnológica da Plataforma: TES - TECNOLOGIA ESPECIALIZADA EM SERVIÇOS LTDA, inscrita no CNPJ sob o nº 68.263.787/0001-18, com sede na Rua São José, nº 31, Centro, Iporã do Oeste - SC, CEP 89899-000, responsável pelo desenvolvimento, hospedagem e segurança da infraestrutura de software.",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Canal de Privacidade e Encarregado pelo Tratamento de Dados (DPO da Plataforma):",
      },
      {
        tipo: "lista",
        itens: [
          "E-mail institucional: contato@tesdesenvolve.com.br",
          "Telefone / WhatsApp: +55 49 99164-6337",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Esta Política poderá ser atualizada periodicamente para refletir melhorias de segurança ou exigências legais, sendo as alterações relevantes comunicadas pelo aplicativo.",
      },
    ],
  },
];

function ItemAccordion({
  artigo,
  aberto,
  onAlternar,
}: {
  artigo: Artigo;
  aberto: boolean;
  onAlternar: () => void;
}) {
  const Icone = artigo.icone;
  const idConteudo = `artigo-${artigo.titulo
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={onAlternar}
        aria-expanded={aberto}
        aria-controls={idConteudo}
        className="w-full flex items-center gap-3 px-4 py-4 sm:px-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-primary">
          <Icone className="h-5 w-5" />
        </span>
        <span className="flex-1 font-semibold text-gray-800 text-sm sm:text-base">
          {artigo.titulo}
        </span>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-gray-400 transition-transform duration-300 ${
            aberto ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        id={idConteudo}
        className={`grid transition-all duration-300 ease-in-out ${
          aberto ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-5 sm:px-5 sm:pl-[4.25rem] text-sm sm:text-[15px] leading-relaxed text-gray-600 space-y-3">
            {artigo.blocos.map((bloco, i) =>
              bloco.tipo === "paragrafo" ? (
                <p key={i}>{bloco.texto}</p>
              ) : (
                <ul key={i} className="space-y-2 pt-1">
                  {bloco.itens.map((item, j) => (
                    <li key={j} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Privacidade() {
  const [abertos, setAbertos] = useState<number[]>([]);

  // Scroll suave apenas enquanto esta página estiver montada
  useEffect(() => {
    const html = document.documentElement;
    const anterior = html.style.scrollBehavior;
    html.style.scrollBehavior = "smooth";
    return () => {
      html.style.scrollBehavior = anterior;
    };
  }, []);

  const alternar = (indice: number) => {
    setAbertos((atual) =>
      atual.includes(indice)
        ? atual.filter((i) => i !== indice)
        : [...atual, indice]
    );
  };

  const expandirTodos = () => setAbertos(ARTIGOS.map((_, i) => i));
  const recolherTodos = () => setAbertos([]);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* HEADER */}
      <header className="sticky top-0 z-10 bg-primary text-white shadow-md">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-4 flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Link>
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            <h1 className="text-lg sm:text-xl font-bold truncate">
              Política de Privacidade
            </h1>
          </div>
        </div>
      </header>

      {/* CONTEUDO */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 py-8 space-y-6">
        <section>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            Em conformidade com a LGPD (Lei nº 13.709/2018), coletamos apenas o
            essencial. Toque em cada seção para ver os detalhes completos.
          </p>
        </section>

        <div className="flex justify-end gap-2 text-sm">
          <button
            type="button"
            onClick={expandirTodos}
            className="px-3 py-1.5 rounded-lg text-primary hover:bg-blue-50 font-medium transition-colors"
          >
            Expandir todos
          </button>
          <button
            type="button"
            onClick={recolherTodos}
            className="px-3 py-1.5 rounded-lg text-gray-500 hover:bg-gray-200 font-medium transition-colors"
          >
            Recolher todos
          </button>
        </div>

        <div className="space-y-3">
          {ARTIGOS.map((artigo, indice) => (
            <ItemAccordion
              key={artigo.titulo}
              artigo={artigo}
              aberto={abertos.includes(indice)}
              onAlternar={() => alternar(indice)}
            />
          ))}
        </div>

        {/* Canal do encarregado */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">
            Dúvidas sobre privacidade
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <a
              href="mailto:contato@tesdesenvolve.com.br"
              className="flex items-center gap-3 rounded-lg border border-gray-200 px-4 py-3 text-gray-700 hover:border-primary hover:text-primary transition-colors"
            >
              <Mail className="h-4 w-4 shrink-0" />
              contato@tesdesenvolve.com.br
            </a>
            <div className="flex items-center gap-3 rounded-lg border border-gray-200 px-4 py-3 text-gray-700">
              <Phone className="h-4 w-4 shrink-0" />
              +55 49 99164-6337
            </div>
          </div>
        </div>
      </main>

      {/* RODAPE */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-gray-500">
          <p>Última atualização: Outubro de 2026</p>
          <p>Eu Amo Eu Cuido — Versão da Política 2.1</p>
        </div>
      </footer>
    </div>
  );
}
