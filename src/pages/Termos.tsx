import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ChevronDown,
  FileText,
  CheckCircle2,
  Info,
  Users,
  ClipboardCheck,
  ShieldAlert,
  Send,
  Scale,
  Layers,
  Copyright,
  Gavel,
  AlertTriangle,
  Ban,
} from "lucide-react";
import { Link } from "react-router-dom";

// Cores do painel
const WARNING = "#E65100";
const DANGER = "#C62828";

type Tom = "padrao" | "atencao" | "proibicao";

type Bloco = { tipo: "paragrafo"; texto: string } | { tipo: "lista"; itens: string[] };

interface Clausula {
  titulo: string;
  icone: LucideIcon;
  tom: Tom;
  blocos: Bloco[];
}

const CLAUSULAS: Clausula[] = [
  {
    titulo: "1. Aceitação dos Termos",
    icone: CheckCircle2,
    tom: "padrao",
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Ao baixar, instalar, cadastrar-se ou utilizar o aplicativo 'Eu Amo Eu Cuido', você declara ter lido, compreendido e concordado integralmente com estes Termos de Uso e com a nossa Política de Privacidade.",
      },
      {
        tipo: "lista",
        itens: [
          "Caso não concorde com qualquer parte destes termos, não utilize o aplicativo;",
          "Alterações relevantes nestes termos serão comunicadas no aplicativo ou por notificação push;",
          "O uso continuado da plataforma após a comunicação de atualizações implica na concordância com as novas condições;",
          "Estes termos são regidos pela legislação brasileira.",
        ],
      },
    ],
  },
  {
    titulo: "2. Descrição do Serviço",
    icone: Info,
    tom: "padrao",
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "O 'Eu Amo Eu Cuido' é uma solução tecnológica de zeladoria urbana licenciada sob o modelo SaaS para prefeituras e entidades contratantes (B2G/B2B) e disponibilizada gratuitamente aos cidadãos (usuários finais). O serviço permite:",
      },
      {
        tipo: "lista",
        itens: [
          "Reportar demandas e problemas urbanos (infraestrutura, iluminação, limpeza, saneamento, etc.);",
          "Acompanhar o status de atendimento das solicitações em tempo real;",
          "Receber notificações sobre respostas oficiais e atualizações do município;",
          "Visualizar ou indicar a localização dos problemas reportados em mapa interativo.",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "O sistema opera com isolamento lógico de dados por município (arquitetura multi-tenant), garantindo que cada prefeitura ou órgão acesse exclusivamente as informações da sua respectiva jurisdição.",
      },
    ],
  },
  {
    titulo: "3. Cadastro, Idade Mínima e Acesso",
    icone: Users,
    tom: "padrao",
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Para utilizar o aplicativo, é necessário criar uma conta fornecendo informações verdadeiras e atualizadas:",
      },
      {
        tipo: "lista",
        itens: [
          "O cadastro é vinculado ao número de telefone e à cidade do cidadão, permitindo uma conta única por telefone em cada município;",
          "Faixa etária: o uso autônomo da plataforma é destinado a maiores de 16 (dezesseis) anos. Menores de 16 anos somente devem utilizar o aplicativo com a assistência e o consentimento de seus pais ou responsáveis legais (Art. 14 da LGPD);",
          "Você é inteiramente responsável pela guarda e confidencialidade da sua senha;",
          "O compartilhamento de conta com terceiros não é permitido;",
          "As permissões de acesso de servidores, gestores e agentes públicos são concedidas e geridas pela equipe técnica da plataforma, exclusivamente mediante solicitação e autorização formal da administração municipal contratante.",
        ],
      },
    ],
  },
  {
    titulo: "4. Uso Correto do Aplicativo",
    icone: ClipboardCheck,
    tom: "padrao",
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "O aplicativo deve ser utilizado exclusivamente para sua finalidade cívica: reportar problemas reais de infraestrutura e zeladoria urbana no município cadastrado.",
      },
      {
        tipo: "paragrafo",
        texto: "Usos permitidos:",
      },
      {
        tipo: "lista",
        itens: [
          "Reportar problemas visíveis no espaço público da sua cidade;",
          "Acompanhar e interagir com suas próprias solicitações;",
          "Utilizar o GPS (ou indicação manual de endereço) e a câmera para documentar o problema com precisão;",
          "Consultar as respostas e comprovantes de resolução enviados pela equipe municipal.",
        ],
      },
    ],
  },
  {
    titulo: "5. Condutas Proibidas",
    icone: Ban,
    tom: "proibicao",
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "É estritamente proibido, sob pena de bloqueio ou banimento imediato da conta, sem prejuízo das medidas legais cabíveis:",
      },
      {
        tipo: "lista",
        itens: [
          "Fazer reportes falsos (trotes), fictícios ou com localização incorreta propositalmente;",
          "Enviar imagens impróprias, ofensivas, com nudez, conteúdo violento ou que exponham terceiros de má-fé;",
          "Utilizar linguagem ofensiva, caluniosa, discriminatória ou de assédio nas descrições e mensagens;",
          "Criar múltiplas contas para burlar restrições ou tumultuar o atendimento público;",
          "Tentar acessar dados de outros usuários, de outros municípios ou áreas restritas à equipe;",
          "Usar o aplicativo para fins comerciais, autopromoção política ou campanha eleitoral;",
          "Realizar engenharia reversa, decompilação, automação abusiva ou qualquer ataque à infraestrutura da plataforma.",
        ],
      },
    ],
  },
  {
    titulo: "6. Conteúdo Enviado pelo Usuário",
    icone: Send,
    tom: "padrao",
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Ao enviar fotos, textos e localizações pelo aplicativo, você declara e garante que:",
      },
      {
        tipo: "lista",
        itens: [
          "O conteúdo é verídico e refere-se a uma demanda real no espaço público;",
          "As fotografias buscam retratar o problema urbano e não violam a intimidade ou direitos de imagem de terceiros;",
          "Você concede ao município contratante e à plataforma licença não exclusiva e gratuita para utilizar o conteúdo enviado exclusivamente para fins de triagem, atendimento, comprovação e histórico do serviço público;",
          "Conteúdos que violem estes Termos poderão ser removidos ou moderados sem aviso prévio.",
        ],
      },
    ],
  },
  {
    titulo: "7. Responsabilidades e Limitações",
    icone: ShieldAlert,
    tom: "atencao",
    blocos: [
      {
        tipo: "paragrafo",
        texto: "A plataforma 'Eu Amo Eu Cuido' se compromete a:",
      },
      {
        tipo: "lista",
        itens: [
          "Manter a infraestrutura tecnológica disponível empregando os melhores esforços técnicos;",
          "Proteger os dados pessoais dos usuários em conformidade com a LGPD;",
          "Encaminhar digitalmente as solicitações registradas ao painel do município contratante.",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "A plataforma tecnológica (TES) atua exclusivamente como provedora do software e não se responsabiliza por:",
      },
      {
        tipo: "lista",
        itens: [
          "Prazos, priorização, execução de obras ou efetividade do atendimento presencial das demandas (que são de competência exclusiva da Prefeitura Municipal ou órgão responsável);",
          "Indisponibilidades temporárias decorrentes de manutenção, falhas de operadoras de telecomunicações ou serviços de terceiros;",
          "Danos decorrentes do uso indevido do aplicativo ou de informações falsas inseridas pelo usuário.",
        ],
      },
    ],
  },
  {
    titulo: "8. Níveis de Acesso e Credenciais",
    icone: Layers,
    tom: "padrao",
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "O sistema opera com controle de permissões validado diretamente no servidor, dividindo os usuários em categorias distintas:",
      },
      {
        tipo: "lista",
        itens: [
          "Cidadão (Usuário Final): acesso destinado exclusivamente à abertura de solicitações, acompanhamento das próprias demandas e recebimento de notificações;",
          "Equipe e Gestão Municipal: acesso restrito a servidores, gestores e agentes públicos para triagem, resposta oficial, acompanhamento estatístico e resolução das demandas da sua respectiva localidade;",
          "Administração da Plataforma: acesso técnico restrito à equipe da desenvolvedora para manutenção operacional, configuração dos municípios, gestão de permissões e segurança do sistema.",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "A ativação ou revogação de acessos da Equipe e Gestão Municipal é executada pela administração da plataforma estritamente a pedido do órgão público contratante, cabendo ao município informar imediatamente eventuais desligamentos ou alterações em seu quadro de pessoal.",
      },
    ],
  },
  {
    titulo: "9. Modificações e Descontinuação",
    icone: Scale,
    tom: "atencao",
    blocos: [
      {
        tipo: "paragrafo",
        texto: "Reservamo-nos o direito de:",
      },
      {
        tipo: "lista",
        itens: [
          "Modificar, atualizar ou aprimorar funcionalidades do aplicativo a qualquer momento;",
          "Aplicar correções de erros ou atualizações de segurança imediatamente;",
          "Suspender temporariamente o acesso para manutenções programadas ou emergenciais;",
          "Descontinuar o acesso a determinado município caso o respectivo contrato administrativo seja encerrado.",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Em caso de encerramento contratual com o município, o tratamento do acervo de dados observará a legislação aplicável e as diretrizes da Política de Privacidade.",
      },
    ],
  },
  {
    titulo: "10. Propriedade Intelectual e Desenvolvedora",
    icone: Copyright,
    tom: "padrao",
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Todo o código-fonte, arquitetura, design, marca, logotipo e funcionalidades do sistema 'Eu Amo Eu Cuido' são de titularidade e propriedade intelectual exclusiva de:",
      },
      {
        tipo: "lista",
        itens: [
          "TES - TECNOLOGIA ESPECIALIZADA EM SERVIÇOS LTDA",
          "CNPJ: 68.263.787/0001-18",
          "Endereço: Rua São José, nº 31, Centro, Iporã do Oeste - SC, CEP 89899-000",
          "Contato oficial: contato@tesdesenvolve.com.br | +55 49 99164-6337",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "O software encontra-se devidamente protegido pela Lei de Software (Lei nº 9.609/1998) e Lei de Direitos Autorais (Lei nº 9.610/1998), sendo vedada sua cópia, reprodução, modificação ou redistribuição sem autorização expressa.",
      },
    ],
  },
  {
    titulo: "11. Legislação Aplicável e Foro",
    icone: Gavel,
    tom: "padrao",
    blocos: [
      {
        tipo: "paragrafo",
        texto:
          "Estes Termos de Uso são regidos e interpretados de acordo com as leis da República Federativa do Brasil, observando-se, no que couber:",
      },
      {
        tipo: "lista",
        itens: [
          "Lei nº 13.709/2018 (LGPD — Lei Geral de Proteção de Dados Pessoais);",
          "Lei nº 12.965/2014 (Marco Civil da Internet);",
          "Lei nº 13.460/2017 (Código de Defesa dos Usuários dos Serviços Públicos) e Lei nº 8.078/1990 (Código de Defesa do Consumidor).",
        ],
      },
      {
        tipo: "paragrafo",
        texto:
          "Eventuais controvérsias decorrentes do uso deste aplicativo serão dirimidas no foro da Comarca que abranja o domicílio do usuário ou a sede do Município contratante onde o serviço é prestado, conforme a prerrogativa legal aplicável a cada parte pela legislação vigente.",
      },
    ],
  },
];

const ESTILO_TOM: Record<
  Tom,
  { cor: string; fundoIcone: string; borda: string; fundoAberto: string }
> = {
  padrao: {
    cor: "#1F41BB",
    fundoIcone: "bg-blue-50 text-[#1F41BB]",
    borda: "border-gray-200",
    fundoAberto: "bg-white",
  },
  atencao: {
    cor: WARNING,
    fundoIcone: "bg-orange-50 text-[#E65100]",
    borda: "border-[#E65100]/40",
    fundoAberto: "bg-orange-50/40",
  },
  proibicao: {
    cor: DANGER,
    fundoIcone: "bg-red-50 text-[#C62828]",
    borda: "border-[#C62828]/40",
    fundoAberto: "bg-red-50/40",
  },
};

function ItemAccordion({
  clausula,
  aberto,
  onAlternar,
}: {
  clausula: Clausula;
  aberto: boolean;
  onAlternar: () => void;
}) {
  const Icone = clausula.icone;
  const estilo = ESTILO_TOM[clausula.tom];
  const idConteudo = `clausula-${clausula.titulo
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <div
      className={`rounded-xl border transition-colors duration-300 ${estilo.borda} ${
        aberto ? estilo.fundoAberto : "bg-white"
      } shadow-sm`}
    >
      <button
        type="button"
        onClick={onAlternar}
        aria-expanded={aberto}
        aria-controls={idConteudo}
        className="w-full flex items-center gap-3 px-4 py-4 sm:px-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
      >
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${estilo.fundoIcone}`}
        >
          <Icone className="h-5 w-5" />
        </span>
        <span
          className="flex-1 font-semibold text-gray-800 text-sm sm:text-base"
          style={clausula.tom !== "padrao" ? { color: estilo.cor } : undefined}
        >
          {clausula.titulo}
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
            {clausula.blocos.map((bloco, i) =>
              bloco.tipo === "paragrafo" ? (
                <p key={i}>{bloco.texto}</p>
              ) : (
                <ul key={i} className="space-y-2 pt-1">
                  {bloco.itens.map((item, j) => (
                    <li key={j} className="flex gap-2">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: estilo.cor }}
                      />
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

function LegendaCores() {
  const itens = [
    { rotulo: "Padrão", cor: "#1F41BB", descricao: "Informações gerais" },
    { rotulo: "Atenção", cor: WARNING, descricao: "Responsabilidades e alterações" },
    { rotulo: "Proibição", cor: DANGER, descricao: "Condutas vedadas" },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">Legenda</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {itens.map((item) => (
          <div key={item.rotulo} className="flex items-center gap-3">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: item.cor }}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-medium text-gray-800">{item.rotulo}</p>
              <p className="text-xs text-gray-500">{item.descricao}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Termos() {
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

  const expandirTodos = () =>
    setAbertos(CLAUSULAS.map((_, i) => i));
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
            <FileText className="h-5 w-5 shrink-0" />
            <h1 className="text-lg sm:text-xl font-bold truncate">
              Termos de Uso
            </h1>
          </div>
        </div>
      </header>

      {/* CONTEUDO */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 py-8 space-y-6">
        <section className="space-y-2">
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            Ao utilizar o{" "}
            <strong className="text-gray-800">&apos;Eu Amo Eu Cuido&apos;</strong>,
            você concorda com estas condições. Toque em cada cláusula para ler os
            detalhes completos.
          </p>
        </section>

        <LegendaCores />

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
          {CLAUSULAS.map((clausula, indice) => (
            <ItemAccordion
              key={clausula.titulo}
              clausula={clausula}
              aberto={abertos.includes(indice)}
              onAlternar={() => alternar(indice)}
            />
          ))}
        </div>

        {/* Destaque de alerta da plataforma */}
        <div className="flex gap-3 rounded-xl border border-[#E65100]/40 bg-orange-50/60 p-4 text-sm text-gray-700">
          <AlertTriangle className="h-5 w-5 shrink-0 text-[#E65100]" />
          <p>
            Em caso de dúvidas sobre estes Termos, entre em contato pelo e-mail{" "}
            <a
              href="mailto:contato@tesdesenvolve.com.br"
              className="font-medium text-primary hover:underline"
            >
              contato@tesdesenvolve.com.br
            </a>{" "}
            ou pelo telefone{" "}
            <span className="font-medium text-gray-800">+55 49 99164-6337</span>.
          </p>
        </div>
      </main>

      {/* RODAPE */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-gray-500">
          <p>Última atualização: Outubro de 2026</p>
          <p>Eu Amo Eu Cuido — Termos de Uso v2.1</p>
        </div>
      </footer>
    </div>
  );
}
