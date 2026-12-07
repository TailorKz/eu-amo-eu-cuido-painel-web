import { useState, useEffect } from "react";
import {
  Menu,
  FileText,
  BarChart3,
  FileDown,
  Calendar,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../lib/api";
import { handleAuthError } from "../lib/auth";
import { gerarRelatorioLote, gerarRelatorioMetricas, type ChamadoRelatorio } from "../lib/pdf";
import Sidebar from "../components/Sidebar";

interface Setor {
  id: number;
  nome: string;
  link?: string;
}

const hojeIso = () => new Date().toISOString().slice(0, 10);
const primeiroDiaDoMes = () => hojeIso().slice(0, 8) + "01";

const PERFIS_RELATORIO = ["GESTOR_SETOR", "PREFEITO", "SUPER_ADMIN"];

const STATUS_OPCOES = [
  { value: "", label: "Todas as situações" },
  { value: "PENDENTE", label: "Pendente" },
  { value: "EM_ANDAMENTO", label: "Em Andamento" },
  { value: "RESOLVIDO", label: "Resolvido" },
];

export default function Relatorios() {
  const navigate = useNavigate();
  const usuarioLogado = JSON.parse(localStorage.getItem("user_ipora") || "{}");
  const cidadeAdmin = usuarioLogado.cidade || "";
  const perfis = usuarioLogado.perfis || [usuarioLogado.perfil];
  const podeVer = perfis.some((p: string) => PERFIS_RELATORIO.includes(p));

  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  const [setores, setSetores] = useState<Setor[]>([]);
  const [logoAtual, setLogoAtual] = useState("");

  // relatorio de varias solicitacoes
  const [deLista, setDeLista] = useState(primeiroDiaDoMes());
  const [ateLista, setAteLista] = useState(hojeIso());
  const [setorLista, setSetorLista] = useState("");
  const [statusLista, setStatusLista] = useState("");
  const [carregandoLista, setCarregandoLista] = useState(false);
  const [erroLista, setErroLista] = useState("");
  const [avisoLista, setAvisoLista] = useState("");
  const [incluirImagensLista, setIncluirImagensLista] = useState(false);

  // relatorio de metricas
  const [deMetricas, setDeMetricas] = useState(primeiroDiaDoMes());
  const [ateMetricas, setAteMetricas] = useState(hojeIso());
  const [carregandoMetricas, setCarregandoMetricas] = useState(false);
  const [erroMetricas, setErroMetricas] = useState("");

  useEffect(() => {
    if (!usuarioLogado.id || !podeVer) {
      navigate("/solicitacoes");
      return;
    }
    carregarSetores();
    carregarLogo();
  }, []);

  const carregarSetores = async () => {
    try {
      const resp = await axios.get(`${API_URL}/api/setores?cidade=${encodeURIComponent(cidadeAdmin)}`);
      setSetores(resp.data || []);
    } catch (error) {
      if (handleAuthError(error)) return;
      setSetores([]);
    }
  };

  const carregarLogo = async () => {
    try {
      const resp = await axios.get(`${API_URL}/api/configuracoes?cidade=${encodeURIComponent(cidadeAdmin)}`);
      setLogoAtual(resp.data?.logoUrl || "/logos/logoeuamoipora.png");
    } catch (error) {
      if (handleAuthError(error)) return;
      setLogoAtual("/logos/logoeuamoipora.png");
    }
  };

  const gerarLista = async () => {
    setErroLista("");
    setAvisoLista("");
    setCarregandoLista(true);

    if (incluirImagensLista) {
      const diffDias = (new Date(ateLista).getTime() - new Date(deLista).getTime()) / (1000 * 60 * 60 * 24);
      if (diffDias > 30) {
        setErroLista("Para incluir imagens, o período deve ser de no máximo 30 dias.");
        setCarregandoLista(false);
        return;
      }
    }

    try {
      const params = new URLSearchParams({ de: deLista, ate: ateLista });
      if (setorLista) params.append("setor", setorLista);
      if (statusLista) params.append("status", statusLista);

      const resp = await axios.get(
        `${API_URL}/api/solicitacoes/relatorio/lista?${params.toString()}&incluirImagens=${incluirImagensLista}`
      );
      const itens: ChamadoRelatorio[] = resp.data.itens || [];

      const filtros = [
        `de ${deLista} ate ${ateLista}`,
        setorLista ? `setor: ${setorLista}` : "todos os setores",
        statusLista
          ? `situacao: ${STATUS_OPCOES.find((s) => s.value === statusLista)?.label}`
          : "todas as situacoes",
      ].join(" - ");

      if (itens.length === 0) {
        setErroLista("Nenhuma solicitacao encontrada com esses filtros.");
        return;
      }

      const localData = JSON.parse(localStorage.getItem("user_ipora") || "{}");
      await gerarRelatorioLote(
        itens,
        cidadeAdmin,
        filtros,
        !!resp.data.truncado,
        incluirImagensLista,
        localData.token,
        API_URL
      );
      if (resp.data.truncado) {
        setAvisoLista(
          `Mostrando ${itens.length} de ${resp.data.totalNoPeriodo} solicitacoes (limite de ${resp.data.limite} por documento).`
        );
      }
    } catch (e: any) {
      if (handleAuthError(e)) return;
      setErroLista(
        e?.response?.data?.message ||
          e?.response?.data ||
          "Nao foi possivel gerar o relatorio."
      );
    } finally {
      setCarregandoLista(false);
    }
  };

  const gerarMetricas = async () => {
    setErroMetricas("");
    setCarregandoMetricas(true);
    try {
      const resp = await axios.get(
        `${API_URL}/api/solicitacoes/relatorio/metricas/por-setor?de=${deMetricas}&ate=${ateMetricas}`
      );
      await gerarRelatorioMetricas(resp.data);
    } catch (e: any) {
      if (handleAuthError(e)) return;
      setErroMetricas(
        e?.response?.data?.message ||
          e?.response?.data ||
          "Nao foi possivel gerar o relatorio de metricas."
      );
    } finally {
      setCarregandoMetricas(false);
    }
  };

  const Cartao = ({ children }: { children: React.ReactNode }) => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6">
      {children}
    </div>
  );

  const rotuloData = (value: string) => {
    const d = new Date(`${value}T12:00:00`);
    return isNaN(d.getTime()) ? value : d.toLocaleDateString("pt-BR");
  };

  // Setores que são links externos não recebem solicitações, portanto ficam
  // de fora dos filtros de relatório.
  const setoresRelatorio = setores.filter((s) => !s.link);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      <aside className="hidden md:flex w-64 bg-white shadow-md flex-col z-10">
        <Sidebar
          activePath="/relatorios"
          logoUrl={logoAtual}
          onNavigate={() => setMenuMobileAberto(false)}
        />
      </aside>

      {menuMobileAberto && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMenuMobileAberto(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-xl flex flex-col z-50">
            <Sidebar
              activePath="/relatorios"
              logoUrl={logoAtual}
              onNavigate={() => setMenuMobileAberto(false)}
            />
          </aside>
        </div>
      )}

      <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
        <header className="mb-6 sm:mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2 rounded-lg bg-white border border-gray-200 shadow-sm text-gray-600 flex-shrink-0"
              onClick={() => setMenuMobileAberto(true)}
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Gerar Relatórios</h1>
              <p className="text-sm text-gray-500 mt-1">Documentos em PDF para impressão e conferência</p>
            </div>
          </div>
        </header>

        <div className="max-w-4xl space-y-5 sm:space-y-6">

          <Cartao>
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-blue-50 text-primary flex-shrink-0">
                <FileDown size={24} />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-gray-800">Protocolo de uma solicitação</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Documento individual com protocolo, descrição do cidadão, resposta oficial e a foto do problema.
                </p>
                <button
                  onClick={() => navigate("/solicitacoes")}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
                >
                  Abrir solicitações <ArrowRight size={18} />
                </button>
                <p className="text-xs text-gray-500 mt-2">
                  O botão <strong>Baixar protocolo</strong> fica nos detalhes de cada solicitação, abaixo da foto.
                </p>
              </div>
            </div>
          </Cartao>

          <Cartao>
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600 flex-shrink-0">
                <FileText size={24} />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-gray-800">Relatório de várias solicitações</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Lista em PDF de um período, com filtro opcional por setor e situação.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                      <Calendar size={15} /> De
                    </label>
                    <input type="date" value={deLista} max={ateLista}
                      onChange={(e) => setDeLista(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 outline-none" />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                      <Calendar size={15} /> Até
                    </label>
                    <input type="date" value={ateLista} min={deLista}
                      onChange={(e) => setAteLista(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Setor</label>
                    <select value={setorLista} onChange={(e) => setSetorLista(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 outline-none bg-white">
                      <option value="">Todos os setores</option>
                      {setoresRelatorio.map((s) => (
                        <option key={s.id} value={s.nome}>{s.nome}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Situação</label>
                    <select value={statusLista} onChange={(e) => setStatusLista(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 outline-none bg-white">
                      {STATUS_OPCOES.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 mt-3 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={incluirImagensLista}
                    onChange={(e) => setIncluirImagensLista(e.target.checked)}
                    className="w-4 h-4 text-primary rounded"
                  />
                  Incluir fotos no PDF (máx. 30 dias / 50 solicitações)
                </label>

                <p className="text-xs text-gray-500 mt-3">
                  Período selecionado: {rotuloData(deLista)} até {rotuloData(ateLista)}
                </p>

                {erroLista && (
                  <p className="mt-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">{erroLista}</p>
                )}
                {avisoLista && (
                  <p className="mt-3 flex items-start gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-lg p-3">
                    <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" /> {avisoLista}
                  </p>
                )}

                <button
                  onClick={gerarLista}
                  disabled={carregandoLista || !deLista || !ateLista}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FileDown size={18} />
                  {carregandoLista ? "Gerando..." : "Gerar PDF"}
                </button>
              </div>
            </div>
          </Cartao>

          <Cartao>
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 flex-shrink-0">
                <BarChart3 size={24} />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-gray-800">Relatório de métricas</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Consolidado do período por situação, com percentuais. Não carrega as solicitações, só as contagens.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                      <Calendar size={15} /> De
                    </label>
                    <input type="date" value={deMetricas} max={ateMetricas}
                      onChange={(e) => setDeMetricas(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 outline-none" />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                      <Calendar size={15} /> Até
                    </label>
                    <input type="date" value={ateMetricas} min={deMetricas}
                      onChange={(e) => setAteMetricas(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 outline-none" />
                  </div>
                </div>

                {erroMetricas && (
                  <p className="mt-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">{erroMetricas}</p>
                )}

                <button
                  onClick={gerarMetricas}
                  disabled={carregandoMetricas || !deMetricas || !ateMetricas}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FileDown size={18} />
                  {carregandoMetricas ? "Gerando..." : "Gerar PDF"}
                </button>
              </div>
            </div>
          </Cartao>

        </div>
      </main>
    </div>
  );
}
