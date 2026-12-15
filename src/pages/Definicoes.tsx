import { useState, useEffect } from "react";
import {
  MapPin,
  Settings,
  Save,
  Image as ImageIcon,
  Bell,
  UserPlus,
  UserCheck,
  Briefcase,
  Plus,
  Trash2,
  Menu,
  ChevronUp,
  ChevronDown,
  Wrench,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../lib/api";
import { handleAuthError } from "../lib/auth";
import Sidebar from "../components/Sidebar";

interface Setor {
  id: number;
  nome: string;
  icone: string;
  link?: string;
  ordem?: number | null;
}

export default function Definicoes() {
  const navigate = useNavigate();

  const usuarioLogado = JSON.parse(localStorage.getItem("user_ipora") || "{}");
  const isSuperAdmin = usuarioLogado.perfil === "SUPER_ADMIN";
  const cidadeAdmin = usuarioLogado.cidade;

  const [imagemFundoLogin, setImagemFundoLogin] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [brasaoUrl, setBrasaoUrl] = useState("");
  
  const [latitudeCentro, setLatitudeCentro] = useState<number | "">("");
  const [longitudeCentro, setLongitudeCentro] = useState<number | "">("");
  const [raioAtendimentoKm, setRaioAtendimentoKm] = useState<number | "">("");
  const [tituloPopUp, setTituloPopUp] = useState("");
  const [mensagemPopUp, setMensagemPopUp] = useState("");
  const [imagemPopUp, setImagemPopUp] = useState("");
  const [popUpAtivo, setPopUpAtivo] = useState(false);
  const [popUpApenasUmaVez, setPopUpApenasUmaVez] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingAviso, setIsSavingAviso] = useState(false);

  const [emManutencao, setEmManutencao] = useState(false);
  const [mensagemManutencao, setMensagemManutencao] = useState(
    "O sistema está temporariamente em manutenção. Voltaremos em breve."
  );
  const [isSavingManutencao, setIsSavingManutencao] = useState(false);

  const [setores, setSetores] = useState<Setor[]>([]);
  const [novoSetorNome, setNovoSetorNome] = useState("");
  const [novoSetorIcone, setNovoSetorIcone] = useState("");
  const [novoSetorLink, setNovoSetorLink] = useState("");
  const [isSavingSetor, setIsSavingSetor] = useState(false);
  const [setorEmEdicao, setSetorEmEdicao] = useState<number | null>(null);
  const [isSavingOrdem, setIsSavingOrdem] = useState(false);
  const [ordemSuja, setOrdemSuja] = useState(false);

  const [vipTelefone, setVipTelefone] = useState("");
  const [vipPerfil, setVipPerfil] = useState("CIDADÃO");
  const [vipSetor, setVipSetor] = useState("");
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  const [diretoNome, setDiretoNome] = useState("");
  const [diretoTelefone, setDiretoTelefone] = useState("");
  const [diretoSenha, setDiretoSenha] = useState("");
  const [diretoPerfil, setDiretoPerfil] = useState("CIDADÃO");
  const [diretoSetor, setDiretoSetor] = useState("");
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  const [novaCidadeNome, setNovaCidadeNome] = useState("");
  const [novaCidadeTelefone, setNovaCidadeTelefone] = useState("");
  const [novaCidadeSenha, setNovaCidadeSenha] = useState("");
  const [isCreatingCidade, setIsCreatingCidade] = useState(false);

  // menu drawer mobile
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);

  useEffect(() => {
    if (!usuarioLogado.id || !isSuperAdmin) {
      navigate("/solicitacoes");
      return;
    }
    carregarConfiguracoes();
    carregarSetores();
    carregarManutencao();
  }, []);

  const carregarConfiguracoes = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/configuracoes?cidade=${cidadeAdmin}`
      );
      const config = response.data;
      setImagemFundoLogin(config.imagemFundoLogin || "");
      setLogoUrl(config.logoUrl || "");
      setBrasaoUrl(config.brasaoUrl || "");
      
      setLatitudeCentro(config.latitudeCentro ?? "");
      setLongitudeCentro(config.longitudeCentro ?? "");
      setRaioAtendimentoKm(config.raioAtendimentoKm ?? "");

      setTituloPopUp(config.tituloPopUp || "");
      setMensagemPopUp(config.mensagemPopUp || "");
      setImagemPopUp(config.imagemPopUp || "");
      setPopUpAtivo(config.popUpAtivo || false);
      setPopUpApenasUmaVez(config.popUpApenasUmaVez !== undefined ? config.popUpApenasUmaVez : true);
    } catch (error) {
      if (handleAuthError(error)) return;
      console.error("Erro ao carregar configurações:", error);
    }
  };

  const carregarSetores = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/api/setores?cidade=${cidadeAdmin}`
      );
      setSetores(response.data);
      setOrdemSuja(false);
    } catch (error) {
      if (handleAuthError(error)) return;
      console.error("Erro ao carregar setores:", error);
    }
  };

  const carregarManutencao = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/configuracao-global`);
      setEmManutencao(!!response.data?.emManutencao);
      if (response.data?.mensagemManutencao) {
        setMensagemManutencao(response.data.mensagemManutencao);
      }
    } catch (error) {
      if (handleAuthError(error)) return;
      console.error("Erro ao carregar configuração de manutenção:", error);
    }
  };

  const handleSalvarManutencao = async () => {
    setIsSavingManutencao(true);
    try {
      await axios.put(`${API_URL}/api/configuracao-global`, {
        emManutencao,
        mensagemManutencao,
      });
      alert("Configuração de manutenção guardada com sucesso!");
    } catch (error) {
      if (handleAuthError(error)) return;
      console.error(error);
      alert("Erro ao guardar a configuração de manutenção.");
    } finally {
      setIsSavingManutencao(false);
    }
  };

  // Reordena apenas em memoria. So grava no backend quando o usuario clica
  // em "Salvar ordem", para nao disparar um PUT a cada clique nas setas.
  const moverSetor = (indice: number, direcao: -1 | 1) => {
    const destino = indice + direcao;
    if (destino < 0 || destino >= setores.length) return;
    const copia = [...setores];
    const [removido] = copia.splice(indice, 1);
    copia.splice(destino, 0, removido);
    setSetores(copia);
    setOrdemSuja(true);
  };

  const handleSalvarOrdem = async () => {
    setIsSavingOrdem(true);
    try {
      // Sem ?cidade=: o backend deriva a cidade do token. Mandar a string do
      // localStorage como parametro ja causou 403 em operacao legitima.
      const response = await axios.put(
        `${API_URL}/api/setores/ordem`,
        setores.map((s) => s.id)
      );
      setSetores(response.data);
      setOrdemSuja(false);
      alert("Ordem dos setores guardada. Já aparece assim no aplicativo.");
    } catch (error) {
      console.error("Erro ao guardar a ordem:", error);
      // Mostra a mensagem do backend: 403 pode ser role OU tenant, e uma
      // mensagem generica deixava imposible saber qual dos dois foi.
      if (axios.isAxiosError(error)) {
        const detalhe = error.response?.data;
        alert(
          typeof detalhe === "string" && detalhe
            ? `Erro ao guardar a ordem: ${detalhe}`
            : `Erro ao guardar a ordem dos setores (HTTP ${error.response?.status ?? "?"}).`
        );
      } else {
        alert("Erro ao guardar a ordem dos setores.");
      }
    } finally {
      setIsSavingOrdem(false);
    }
  };

  const handleSalvar = async () => {
    setIsSaving(true);
    try {
      await axios.put(
        `${API_URL}/api/configuracoes?cidade=${cidadeAdmin}`,
        { 
          imagemFundoLogin, logoUrl, brasaoUrl,
          latitudeCentro: latitudeCentro !== "" ? Number(latitudeCentro) : null,
          longitudeCentro: longitudeCentro !== "" ? Number(longitudeCentro) : null,
          raioAtendimentoKm: raioAtendimentoKm !== "" ? Number(raioAtendimentoKm) : null,
          tituloPopUp, mensagemPopUp, popUpAtivo, popUpApenasUmaVez, imagemPopUp
        }
      );
      alert("Configurações globais guardadas com sucesso!");
    } catch (error) {
      if (handleAuthError(error)) return;
      console.error(error);
      alert("Erro ao guardar configurações.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSalvarAviso = async () => {
    // Se o pop-up estiver ativo, exige pelo menos um dos três conteúdos.
    if (popUpAtivo) {
      const temConteudo =
        tituloPopUp.trim() !== "" ||
        mensagemPopUp.trim() !== "" ||
        imagemPopUp.trim() !== "";
      if (!temConteudo) {
        alert("Para ativar o pop-up, preencha o título, a mensagem ou a URL da imagem.");
        return;
      }
    }

    setIsSavingAviso(true);
    try {
      // O PUT sobrescreve a configuração inteira. Enviamos também os campos de
      // identidade visual e geofencing já carregados em memória para não perder
      // as definições que o gestor salvou em outra seção.
      await axios.put(
        `${API_URL}/api/configuracoes?cidade=${cidadeAdmin}`,
        {
          imagemFundoLogin, logoUrl, brasaoUrl,
          latitudeCentro: latitudeCentro !== "" ? Number(latitudeCentro) : null,
          longitudeCentro: longitudeCentro !== "" ? Number(longitudeCentro) : null,
          raioAtendimentoKm: raioAtendimentoKm !== "" ? Number(raioAtendimentoKm) : null,
          tituloPopUp, mensagemPopUp, popUpAtivo, popUpApenasUmaVez, imagemPopUp
        }
      );
      alert("Aviso salvo com sucesso!");
    } catch (error) {
      if (handleAuthError(error)) return;
      console.error(error);
      alert("Erro ao guardar o aviso.");
    } finally {
      setIsSavingAviso(false);
    }
  };

  const handlePreAprovarNumero = async () => {
    if (!vipTelefone || vipTelefone.length < 11) return alert("Preencha corretamente o número de celular (11 dígitos)!");
    if ((vipPerfil === "FUNCIONARIO" || vipPerfil === "GESTOR_SETOR") && !vipSetor) return alert("Selecione o Setor de Atuação.");
    setIsAuthorizing(true);
    try {
      await axios.post(
        `${API_URL}/api/cidadaos/admin-pre-aprovar`,
        {
          telefone: vipTelefone, cidade: cidadeAdmin, perfil: vipPerfil,
          setorAtuacao: (vipPerfil === "FUNCIONARIO" || vipPerfil === "GESTOR_SETOR") ? vipSetor : null,
        },
      );
      alert("Número autorizado com sucesso! A pessoa receberá o cargo ao se cadastrar pelo app.");
      setVipTelefone(""); setVipPerfil("CIDADÃO"); setVipSetor("");
    } catch (error) {
      if (handleAuthError(error)) return;
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        alert("Erro: Este número já tem conta ou já foi autorizado.");
      } else {
        alert("Erro ao autorizar número.");
      }
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleCriarUsuarioDireto = async () => {
    if (!diretoNome || !diretoTelefone || !diretoSenha) return alert("Preencha o Nome, Celular e Senha Inicial!");
    if (diretoTelefone.length < 11) return alert("O telefone deve ter 11 dígitos.");
    if ((diretoPerfil === "FUNCIONARIO" || diretoPerfil === "GESTOR_SETOR") && !diretoSetor) return alert("Selecione o Setor de Atuação.");
    setIsCreatingUser(true);
    try {
      await axios.post(
        `${API_URL}/api/cidadaos/admin-criar`,
        {
          nome: diretoNome, telefone: diretoTelefone, senha: diretoSenha, cidade: cidadeAdmin,
          perfil: diretoPerfil,
          setorAtuacao: (diretoPerfil === "FUNCIONARIO" || diretoPerfil === "GESTOR_SETOR") ? diretoSetor : null,
        },
      );
      alert("Conta completa criada com sucesso! Pode entregar o número e a senha para o acesso imediato.");
      setDiretoNome(""); setDiretoTelefone(""); setDiretoSenha(""); setDiretoPerfil("CIDADÃO"); setDiretoSetor("");
    } catch (error) {
      if (handleAuthError(error)) return;
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        alert("Erro: Este número de celular já está cadastrado.");
      } else {
        alert("Erro ao criar conta de acesso.");
      }
    } finally {
      setIsCreatingUser(false);
    }
  };
// --- MÁGICA SAAS: CRIA A CIDADE E O ADMIN INICIAL ---
  const handleCriarNovaCidadeSaaS = async () => {
    if (!novaCidadeNome || !novaCidadeTelefone || !novaCidadeSenha) {
      return alert("Preencha o Nome da Cidade, o Celular do Novo Gestor e a Senha Inicial!");
    }
    if (novaCidadeTelefone.length < 11) {
      return alert("O telefone deve ter 11 dígitos.");
    }
    
    if (!window.confirm(`Confirma a implantação da prefeitura de ${novaCidadeNome}?`)) return;

    setIsCreatingCidade(true);
    try {
      // Cria a Configuração Base. Isto regista a cidade no banco e faz ela aparecer no App/Web
      await axios.put(
        `${API_URL}/api/configuracoes?cidade=${novaCidadeNome}`,
        {
          imagemFundoLogin: "", logoUrl: "", brasaoUrl: "",
          latitudeCentro: null, longitudeCentro: null, raioAtendimentoKm: null,
          tituloPopUp: "Bem-vindo!", mensagemPopUp: "Sistema em implantação.",
          popUpAtivo: false, popUpApenasUmaVez: true, imagemPopUp: ""
        }
      );

      // 2. Cria a conta inicial de SUPER_ADMIN atrelada exclusivamente a nova cidade
      await axios.post(
        `${API_URL}/api/cidadaos/admin-criar`,
        {
          nome: "Admin " + novaCidadeNome, 
          telefone: novaCidadeTelefone, 
          senha: novaCidadeSenha, 
          cidade: novaCidadeNome,
          perfil: "SUPER_ADMIN",
          setorAtuacao: null
        }
      );

      alert(`✅ Sucesso! A infraestrutura para "${novaCidadeNome}" foi criada. Você já pode terminar a sessão e fazer o primeiro login usando as credenciais desta nova prefeitura.`);
      setNovaCidadeNome(""); setNovaCidadeTelefone(""); setNovaCidadeSenha("");
    } catch (error) {
      if (handleAuthError(error)) return;
      console.error(error);
      alert("Erro ao criar a nova cidade. Verifique se esse número de telefone já não possui conta.");
    } finally {
      setIsCreatingCidade(false);
    }
  };


  const handleEditarSetor = (setor: Setor) => {
    setSetorEmEdicao(setor.id);
    setNovoSetorNome(setor.nome);
    setNovoSetorIcone(setor.icone);
    setNovoSetorLink(setor.link || "");
  };

  const handleCancelarEdicao = () => {
    setSetorEmEdicao(null);
    setNovoSetorNome("");
    setNovoSetorIcone("");
    setNovoSetorLink("");
  };

  const handleSalvarSetor = async () => {
    if (!novoSetorNome || !novoSetorIcone) return alert("Preencha o nome e o link da imagem do setor.");
    setIsSavingSetor(true);
    try {
      if (setorEmEdicao) {
        // Se estiver em edição, faz um PUT (Atualizar)
        await axios.put(`${API_URL}/api/setores/${setorEmEdicao}`, {
          nome: novoSetorNome,
          icone: novoSetorIcone,
          link: novoSetorLink || null,
          cidade: cidadeAdmin
        });
      } else {
        // Se não, faz um POST (Criar novo)
        await axios.post(`${API_URL}/api/setores`, {
          nome: novoSetorNome,
          icone: novoSetorIcone,
          link: novoSetorLink || null,
          cidade: cidadeAdmin
        });
      }
      handleCancelarEdicao();
      carregarSetores();
    } catch (error) {
      if (handleAuthError(error)) return;
      console.error(error);
      // Mostra a mensagem real do backend quando ela vier (ex.: error.response.data
      // string), com fallback para a mensagem generica.
      if (axios.isAxiosError(error)) {
        const detalhe = error.response?.data;
        alert(
          typeof detalhe === "string" && detalhe
            ? `Erro ao salvar setor: ${detalhe}`
            : `Erro ao salvar setor (HTTP ${error.response?.status ?? "?"}).`
        );
      } else {
        alert("Erro ao salvar setor.");
      }
    } finally {
      setIsSavingSetor(false);
    }
  };

  const handleApagarSetor = async (id: number) => {
    if (window.confirm("Tem certeza que deseja apagar este setor?")) {
      try {
        await axios.delete(`${API_URL}/api/setores/${id}`);
        carregarSetores();
      } catch (error) {
        if (handleAuthError(error)) return;
        console.error(error);
        alert("Erro ao apagar setor.");
      }
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">

      <aside className="hidden md:flex w-64 bg-white shadow-md flex-col z-10">
        <Sidebar activePath="/definicoes" onNavigate={() => setMenuMobileAberto(false)} />
      </aside>

      {menuMobileAberto && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMenuMobileAberto(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-xl flex flex-col z-50">
            <Sidebar activePath="/definicoes" onNavigate={() => setMenuMobileAberto(false)} />
          </aside>
        </div>
      )}

      <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
        <header className="mb-6 sm:mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            {/* Hamburger no mobile */}
            <button
              className="md:hidden p-2 rounded-lg bg-white border border-gray-200 shadow-sm text-gray-600 flex-shrink-0"
              onClick={() => setMenuMobileAberto(true)}
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-xl sm:text-3xl font-bold text-gray-800">Definições do Sistema</h1>
              <p className="text-xs sm:text-sm text-gray-500">Configure a aparência e acessos da plataforma.</p>
            </div>
          </div>
          <button onClick={handleSalvar} disabled={isSaving}
            className="flex items-center gap-2 bg-primary hover:bg-primaryDark text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg font-bold shadow-md transition-colors disabled:opacity-50 text-sm sm:text-base w-full sm:w-auto justify-center">
            <Save size={18} />
            {isSaving ? "A guardar..." : "Salvar Alterações"}
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8 mb-6 sm:mb-8">

          {/* BLOCO 1: POP-UP DE AVISO */}
          <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-5 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100">
              <div className="p-2 bg-amber-50 text-amber-500 rounded-lg flex-shrink-0">
                <Bell size={22} />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-800">Aviso Geral (Pop-up)</h2>
                <p className="text-xs sm:text-sm text-gray-500">Aparece para os cidadãos ao abrir o aplicativo.</p>
              </div>
            </div>
            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center justify-between bg-gray-50 p-3 sm:p-4 rounded-lg border border-gray-200">
                <span className="font-medium text-gray-700 text-sm">Ativar Pop-up no Celular?</span>
                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                  <input type="checkbox" className="sr-only peer" checked={popUpAtivo} onChange={(e) => setPopUpAtivo(e.target.checked)} />
                  <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                </label>
              </div>
              <div className="flex items-center justify-between bg-gray-50 p-3 sm:p-4 rounded-lg border border-gray-200">
                <span className="font-medium text-gray-700 text-sm">Mostrar apenas uma vez por pessoa?</span>
                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                  <input type="checkbox" className="sr-only peer" checked={popUpApenasUmaVez} onChange={(e) => setPopUpApenasUmaVez(e.target.checked)} disabled={!popUpAtivo} />
                  <div className={`w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all ${!popUpAtivo ? "opacity-50" : "peer-checked:bg-primary"}`}></div>
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Título do Aviso</label>
                <input type="text" value={tituloPopUp} onChange={(e) => setTituloPopUp(e.target.value)}
                  placeholder="Ex: Feriado Municipal"
                  className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" disabled={!popUpAtivo} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mensagem</label>
                <textarea rows={3} value={mensagemPopUp} onChange={(e) => setMensagemPopUp(e.target.value)}
                  placeholder="Ex: Informamos que..."
                  className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none resize-none text-sm" disabled={!popUpAtivo} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL da Imagem</label>
                <input type="text" value={imagemPopUp} onChange={(e) => setImagemPopUp(e.target.value)}
                  placeholder="Ex: http://site.com/aviso.png"
                  className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" disabled={!popUpAtivo} />
              </div>
              {imagemPopUp && (
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500 mb-2">Pré-visualização da imagem</p>
                  <img
                    src={imagemPopUp}
                    alt="Pré-visualização do aviso"
                    className="w-full max-h-48 object-contain rounded-lg bg-white"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                  />
                </div>
              )}
            </div>

            {/* Botão de salvar independente do Aviso */}
            <div className="mt-5 sm:mt-6 pt-4 border-t border-gray-100">
              <button onClick={handleSalvarAviso} disabled={isSavingAviso}
                className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 sm:py-3 rounded-lg font-bold transition-colors disabled:opacity-50 text-sm shadow-md">
                <Save size={18} />
                {isSavingAviso ? "A guardar..." : "Salvar Aviso"}
              </button>
              <p className="text-xs text-gray-500 mt-2 text-center">Este bloco salva apenas o aviso, independente das demais definições.</p>
            </div>
          </div>

          <div className="space-y-5 sm:space-y-8">
            {/* BLOCO 2: IMAGEM DE FUNDO */}
            <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100">
                <div className="p-2 bg-blue-50 text-blue-500 rounded-lg flex-shrink-0"><ImageIcon size={22} /></div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-800">Identidade Visual da Cidade</h2>
                  <p className="text-xs sm:text-sm text-gray-500">Logos e imagens utilizadas na aplicação.</p>
                </div>
              </div>
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Link do Logo Principal (URL)</label>
                  <input type="text" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="Ex: http://site.com/logo.png"
                    className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Link do Brasão (URL)</label>
                  <input type="text" value={brasaoUrl} onChange={(e) => setBrasaoUrl(e.target.value)}
                    placeholder="Ex: http://site.com/brasao.png"
                    className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Imagem de Fundo (App Mobile)</label>
                  <input type="text" value={imagemFundoLogin} onChange={(e) => setImagemFundoLogin(e.target.value)}
                    placeholder="Ex: http://site.com/fundo.jpg"
                    className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" />
                </div>
              </div>

              {/* SESSÃO GEOFENCING */}
              <div className="flex items-center gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100 mt-6">
                <div className="p-2 bg-emerald-50 text-emerald-500 rounded-lg flex-shrink-0"><MapPin size={22} /></div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-800">Cerca Virtual (Geofencing)</h2>
                  <p className="text-xs sm:text-sm text-gray-500">Limite a área onde os cidadãos podem abrir chamados.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Latitude Central</label>
                  <input type="number" step="any" value={latitudeCentro} onChange={(e) => setLatitudeCentro(e.target.value ? Number(e.target.value) : "")}
                    placeholder="-26.9877"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Longitude Central</label>
                  <input type="number" step="any" value={longitudeCentro} onChange={(e) => setLongitudeCentro(e.target.value ? Number(e.target.value) : "")}
                    placeholder="-53.5350"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Raio Máx. (Km)</label>
                  <input type="number" step="any" value={raioAtendimentoKm} onChange={(e) => setRaioAtendimentoKm(e.target.value ? Number(e.target.value) : "")}
                    placeholder="25"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm" />
                </div>
              </div>
            </div>

            {/* BLOCO 3: PRÉ-APROVAÇÃO DE NÚMERO */}
            <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100">
                <div className="p-2 bg-purple-50 text-purple-500 rounded-lg flex-shrink-0"><UserCheck size={22} /></div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-800">Autorizar Número Previamente</h2>
                  <p className="text-xs sm:text-sm text-gray-500">A pessoa se cadastra pelo App e recebe o cargo.</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Celular (Apenas Números)</label>
                    <input type="text" inputMode="numeric" maxLength={11} value={vipTelefone}
                      onChange={(e) => setVipTelefone(e.target.value.replace(/\D/g, ""))}
                      placeholder="49999999999"
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Cargo / Perfil</label>
                    <select value={vipPerfil} onChange={(e) => { setVipPerfil(e.target.value); setVipSetor(""); }}
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm bg-white">
                      <option value="CIDADÃO">Cidadão</option>
                      <option value="VEREADOR">Vereador</option>
                      <option value="FUNCIONARIO">Funcionário setor</option>
                      <option value="GESTOR_SETOR">Gestor de Setor</option>
                      <option value="PREFEITO">Prefeito (Visão Global)</option>
                      <option value="SUPER_ADMIN">Administrador</option>
                    </select>
                  </div>
                </div>
                {(vipPerfil === "FUNCIONARIO" || vipPerfil === "GESTOR_SETOR") && (
                  <div className="animate-in fade-in slide-in-from-top-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1 uppercase text-blue-600">Qual o Setor de Atuação?</label>
                    <select value={vipSetor} onChange={(e) => setVipSetor(e.target.value)}
                      className="w-full p-2.5 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-blue-50">
                      <option value="" disabled>Escolha o setor...</option>
                      {setores.filter(s => !s.link).map(s => <option key={s.id} value={s.nome}>{s.nome}</option>)}
                    </select>
                  </div>
                )}
                <button onClick={handlePreAprovarNumero} disabled={isAuthorizing}
                  className="w-full mt-2 py-2.5 bg-purple-100 text-purple-700 hover:bg-purple-200 font-bold rounded-lg transition-colors disabled:opacity-50 text-sm border border-purple-200">
                  {isAuthorizing ? "A autorizar..." : "Pré-aprovar Acesso"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* BLOCO 4: CRIAÇÃO DIRETA DE CONTA */}
        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100 mb-6 sm:mb-8">
          <div className="flex items-center gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100">
            <div className="p-2 bg-indigo-50 text-indigo-500 rounded-lg flex-shrink-0"><UserPlus size={22} /></div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-800">Criação Direta de Conta (Sem SMS)</h2>
              <p className="text-xs sm:text-sm text-gray-500">Crie a conta completa com senha para uso imediato.</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Nome Completo</label>
                <input type="text" value={diretoNome} onChange={(e) => setDiretoNome(e.target.value)}
                  placeholder="Ex: João da Silva"
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Celular (Sem espaços)</label>
                <input type="text" inputMode="numeric" maxLength={11} value={diretoTelefone}
                  onChange={(e) => setDiretoTelefone(e.target.value.replace(/\D/g, ""))}
                  placeholder="49999999999"
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Senha Inicial</label>
                <input type="text" value={diretoSenha} onChange={(e) => setDiretoSenha(e.target.value)}
                  placeholder="Senha temporária"
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Cargo / Perfil</label>
                <select value={diretoPerfil} onChange={(e) => { setDiretoPerfil(e.target.value); setDiretoSetor(""); }}
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white">
                  <option value="CIDADÃO">Cidadão</option>
                  <option value="VEREADOR">Vereador</option>
                  <option value="FUNCIONARIO">Funcionário Setor</option>
                  <option value="GESTOR_SETOR">Gestor de Setor</option>
                  <option value="PREFEITO">Prefeito (Visão Global)</option>
                  <option value="SUPER_ADMIN">Administrador</option>
                </select>
              </div>
            </div>
            {(diretoPerfil === "FUNCIONARIO" || diretoPerfil === "GESTOR_SETOR") && (
              <div className="animate-in fade-in">
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase text-indigo-600">Qual o Setor de Atuação?</label>
                <select value={diretoSetor} onChange={(e) => setDiretoSetor(e.target.value)}
                  className="w-full sm:w-1/2 lg:w-1/4 p-2.5 border border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-indigo-50">
                  <option value="" disabled>Escolha o setor...</option>
                  {setores.filter(s => !s.link).map(s => <option key={s.id} value={s.nome}>{s.nome}</option>)}
                </select>
              </div>
            )}
            <button onClick={handleCriarUsuarioDireto} disabled={isCreatingUser}
              className="w-full sm:w-auto px-5 sm:px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors disabled:opacity-50 text-sm shadow-md">
              {isCreatingUser ? "A criar conta..." : "Criar Conta Imediata"}
            </button>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100 mb-6 sm:mb-8">
          <div className="flex items-center gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100">
            <div className="p-2 bg-green-50 text-green-500 rounded-lg flex-shrink-0"><Briefcase size={22} /></div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-800">Setores de Atendimento</h2>
              <p className="text-xs sm:text-sm text-gray-500">Estes setores aparecem como botões na tela inicial do Cidadão.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <div className="md:col-span-2 order-2 md:order-1">
              <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-100 text-gray-600 text-xs sm:text-sm">
                    <tr>
                      <th className="p-3 font-semibold">ID</th>
                      <th className="p-3 font-semibold">Nome do Setor</th>
                      <th className="p-3 font-semibold">Ordem</th>
                      <th className="p-3 font-semibold text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {setores.length === 0 ? (
                      <tr><td colSpan={4} className="p-4 text-center text-gray-500 text-sm">Nenhum setor cadastrado.</td></tr>
                    ) : (
                      setores.map((setor, index) => (
                        <tr key={setor.id} className="bg-white">
                          <td className="p-3 text-gray-500 text-sm">#{setor.id}</td>
                          <td className="p-3 font-medium text-gray-800 text-sm">
                            {setor.nome}
                            {setor.link && <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Link externo</span>}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => moverSetor(index, -1)}
                                disabled={index === 0}
                                title="Subir na lista (aparece antes no aplicativo)"
                                aria-label={`Subir ${setor.nome}`}
                                className="text-gray-500 hover:bg-blue-50 hover:text-blue-600 p-2 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent">
                                <ChevronUp size={16} />
                              </button>
                              <button
                                onClick={() => moverSetor(index, 1)}
                                disabled={index === setores.length - 1}
                                title="Descer na lista (aparece depois no aplicativo)"
                                aria-label={`Descer ${setor.nome}`}
                                className="text-gray-500 hover:bg-blue-50 hover:text-blue-600 p-2 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent">
                                <ChevronDown size={16} />
                              </button>
                            </div>
                          </td>
                          <td className="p-3 text-right">
                            <button onClick={() => handleEditarSetor(setor)}
                              className="text-blue-500 hover:bg-blue-50 p-2 rounded-lg transition-colors mr-2">
                              <Settings size={16} />
                            </button>
                            <button onClick={() => handleApagarSetor(setor.id)}
                              className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors">
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {setores.length > 1 && (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs text-gray-500">
                      {ordemSuja
                        ? "Alterações por guardar. O aplicativo só muda depois de salvar."
                        : "Esta é a ordem em que os setores aparecem no aplicativo."}
                    </p>
                    <button
                      onClick={handleSalvarOrdem}
                      disabled={!ordemSuja || isSavingOrdem}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed">
                      <Save size={16} />
                      {isSavingOrdem ? "A guardar..." : "Salvar Ordem"}
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="bg-gray-50 p-4 sm:p-5 rounded-lg border border-gray-200 h-fit order-1 md:order-2">
              <h3 className="font-bold text-gray-800 mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base"><Plus size={16} /> Adicionar Novo</h3>
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Setor</label>
                  <input type="text" value={novoSetorNome} onChange={(e) => setNovoSetorNome(e.target.value)}
                    placeholder="Ex: Defesa Civil"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Link da Imagem (URL)</label>
                  <input type="text" value={novoSetorIcone} onChange={(e) => setNovoSetorIcone(e.target.value)}
                    placeholder="http://site.com/imagem.png"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Link Externo (opcional)</label>
                  <input type="text" value={novoSetorLink} onChange={(e) => setNovoSetorLink(e.target.value)}
                    placeholder="https://... (se preenchido, vira botão de link no app)"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" />
                </div>
                <a className="text-blue-500 hover:text-blue-700 transition-colors block text-xs sm:text-sm font-medium text-center"
                  href="https://redimensionador-imagem.vercel.app/" target="_blank" rel="noopener noreferrer">
                  Clique aqui para acessar o projeto de redimensionamento e gerar link da imagem.
                </a>
                <div className="flex gap-2">
                  <button onClick={handleSalvarSetor} disabled={isSavingSetor}
                    className="flex-1 py-2.5 bg-green-500 hover:bg-green-600 text-white font-bold rounded-lg transition-colors disabled:opacity-50 text-sm">
                    {isSavingSetor ? "A salvar..." : (setorEmEdicao ? "Salvar Edição" : "Adicionar Setor")}
                  </button>
                  {setorEmEdicao && (
                    <button onClick={handleCancelarEdicao}
                      className="py-2.5 px-4 bg-gray-300 hover:bg-gray-400 text-gray-700 font-bold rounded-lg transition-colors text-sm">
                      Cancelar
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BLOCO 5: IMPLANTAÇÃO DE NOVA CIDADE (SAAS) */}
        {isSuperAdmin && (
          <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100 mb-6 sm:mb-8 border-l-4 border-l-emerald-500">
            <div className="flex items-center gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg flex-shrink-0"><MapPin size={22} /></div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-800">Implantar Nova Cidade</h2>
                <p className="text-xs sm:text-sm text-gray-500">Crie um novo ambiente isolado no banco de dados para uma nova prefeitura cliente.</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Nome Exato da Cidade</label>
                  <input type="text" value={novaCidadeNome} onChange={(e) => setNovaCidadeNome(e.target.value)}
                    placeholder="Ex: São Miguel do Oeste"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Celular do Novo Gestor</label>
                  <input type="text" inputMode="numeric" maxLength={11} value={novaCidadeTelefone}
                    onChange={(e) => setNovaCidadeTelefone(e.target.value.replace(/\D/g, ""))}
                    placeholder="49999999999"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1 uppercase">Senha de Acesso Inicial</label>
                  <input type="text" value={novaCidadeSenha} onChange={(e) => setNovaCidadeSenha(e.target.value)}
                    placeholder="Senha do novo admin"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm" />
                </div>
              </div>
              <button onClick={handleCriarNovaCidadeSaaS} disabled={isCreatingCidade}
                className="w-full sm:w-auto px-5 sm:px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors disabled:opacity-50 text-sm shadow-md">
                {isCreatingCidade ? "A preparar infraestrutura..." : "Implantar Nova Cidade"}
              </button>
            </div>
          </div>
        )}

        {/* BLOCO 6: ALERTA DE EMERGÊNCIA */}
        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100 mb-6 sm:mb-8 border-l-4 border-l-red-500">
          <div className="flex items-center gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100">
            <div className="p-2 bg-red-50 text-red-500 rounded-lg flex-shrink-0"><Bell size={22} /></div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-800">Alerta de Emergência (Push)</h2>
              <p className="text-xs sm:text-sm text-gray-500">Esta mensagem fará todos os celulares da cidade receberem a notificação.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Título do Alerta</label>
                <input id="pushTitulo" type="text" placeholder="Ex: Alerta de Tempestade"
                  className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mensagem</label>
                <textarea id="pushMensagem" rows={3} placeholder="Ex: Evite sair de casa nas próximas 2 horas..."
                  className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none resize-none text-sm" />
              </div>
              <button onClick={async () => {
                const titulo = (document.getElementById("pushTitulo") as HTMLInputElement).value;
                const mensagem = (document.getElementById("pushMensagem") as HTMLTextAreaElement).value;
                if (!titulo || !mensagem) return alert("Preencha o título e a mensagem!");
                if (window.confirm("ATENÇÃO: Isto vai apitar no celular de todos os cidadãos. Confirmar?")) {
                  try {
                    await axios.post(`${API_URL}/api/configuracoes/enviar-alerta?titulo=${titulo}&mensagem=${mensagem}&cidade=${cidadeAdmin}`);
                    alert("Alertas disparados com sucesso!");
                    (document.getElementById("pushTitulo") as HTMLInputElement).value = "";
                    (document.getElementById("pushMensagem") as HTMLTextAreaElement).value = "";
                  } catch (error) { if (handleAuthError(error)) return; console.error(error); alert("Erro ao disparar alertas."); }
                }
              }} className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 sm:py-3 px-4 rounded-xl transition-colors duration-300 shadow-md shadow-red-200 text-sm sm:text-base">
                Disparar Alerta para a Cidade
              </button>
            </div>
          </div>
        </div>

        {/* BLOCO 7: MODO MANUTENÇÃO */}
        {isSuperAdmin && (
          <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100 mb-6 sm:mb-8 border-l-4 border-l-amber-500">
            <div className="flex items-center gap-3 mb-4 sm:mb-6 pb-3 sm:pb-4 border-b border-gray-100">
              <div className="p-2 bg-amber-50 text-amber-500 rounded-lg flex-shrink-0"><Wrench size={22} /></div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-800">Modo Manutenção</h2>
                <p className="text-xs sm:text-sm text-gray-500">Bloqueia o app e o painel para todos, exceto administradores.</p>
              </div>
            </div>
            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center justify-between bg-gray-50 p-3 sm:p-4 rounded-lg border border-gray-200">
                <span className="font-medium text-gray-700 text-sm">Ativar modo manutenção</span>
                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                  <input type="checkbox" className="sr-only peer" checked={emManutencao} onChange={(e) => setEmManutencao(e.target.checked)} />
                  <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mensagem de manutenção</label>
                <textarea
                  rows={3}
                  value={mensagemManutencao}
                  onChange={(e) => setMensagemManutencao(e.target.value)}
                  placeholder="Ex: Estamos fazendo melhorias. Voltaremos em breve."
                  className="w-full p-2.5 sm:p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none resize-none text-sm"
                />
              </div>
              <button onClick={handleSalvarManutencao} disabled={isSavingManutencao}
                className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 sm:py-3 rounded-lg font-bold transition-colors disabled:opacity-50 text-sm shadow-md">
                <Save size={18} />
                {isSavingManutencao ? "A guardar..." : "Salvar Configuração de Manutenção"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
