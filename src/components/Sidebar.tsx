import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  LayoutDashboard,
  Users,
  MapPin,
  Settings,
  LogOut,
  FileDown,
} from "lucide-react";
import { API_URL } from "../lib/api";
import { useTema } from "../hooks/useTema";
import TemaSwitch from "./TemaSwitch";

// Logo usada quando não há logo configurada, a busca falha ou a imagem não carrega.
const LOGO_PADRAO = "/logos/logoeuamoipora.png";

// Perfis que podem gerar relatórios. Um mesmo acesso pode ter vários perfis
// (ex.: prefeitos), então olhamos a lista inteira.
const PERFIS_RELATORIO = ["GESTOR_SETOR", "PREFEITO", "SUPER_ADMIN"];

interface UsuarioLogado {
  id?: number;
  nome?: string;
  cidade?: string;
  perfil?: string;
  perfis?: string[];
  setorAtuacao?: string;
  token?: string;
}

interface NavItem {
  label: string;
  icon: ReactNode;
  path: string;
}

interface SidebarProps {
  /** Caminho da rota ativa, usado para destacar o item atual. */
  activePath: string;
  /** Quantidade de notificações exibida na bolinha de "Solicitações". */
  totalNotificacoes?: number;
  /** Logo da cidade. Se omitido, busca a logo da cidade do usuário logado. */
  logoUrl?: string;
  /** Callback opcional disparado antes da navegação (ex.: fechar o drawer mobile). */
  onNavigate?: (path: string) => void;
}

function lerUsuario(): UsuarioLogado {
  try {
    return JSON.parse(localStorage.getItem("user_ipora") || "{}");
  } catch {
    return {};
  }
}

export default function Sidebar({
  activePath,
  totalNotificacoes = 0,
  logoUrl,
  onNavigate,
}: SidebarProps) {
  const navigate = useNavigate();
  const usuario = lerUsuario();
  const { escuro, alternar } = useTema();
  const cidadeUsuario = usuario.cidade || "";
  const temLogoProp = Boolean(logoUrl);

  // Logo buscada da cidade do usuário. Só é consultada quando a prop `logoUrl`
  // não foi informada.
  const [logoBuscada, setLogoBuscada] = useState<string>("");
  // Última logo que falhou ao carregar; nesse caso exibimos LOGO_PADRAO.
  const [logoFalhou, setLogoFalhou] = useState<string | null>(null);

  useEffect(() => {
    if (temLogoProp || !cidadeUsuario) return;

    let ativo = true;
    setLogoBuscada("");

    axios
      .get<{ logoUrl?: string }>(
        `${API_URL}/api/configuracoes?cidade=${encodeURIComponent(cidadeUsuario)}`
      )
      .then((res) => {
        if (ativo) setLogoBuscada(res.data?.logoUrl || "");
      })
      .catch((error) => {
        console.error("Erro ao buscar a logo da cidade:", error);
        if (ativo) setLogoBuscada("");
      });

    return () => {
      ativo = false;
    };
  }, [cidadeUsuario, temLogoProp]);

  // Lista de perfis: alguns acessos (prefeitos) carregam vários perfis.
  const perfis: string[] = usuario.perfis?.length
    ? usuario.perfis
    : [usuario.perfil].filter((p): p is string => Boolean(p));

  const isSuperAdmin = perfis.includes("SUPER_ADMIN");
  const podeGerarRelatorio = perfis.some((p) => PERFIS_RELATORIO.includes(p));

  // Prioridade: prop `logoUrl` > logo buscada da cidade > LOGO_PADRAO.
  const logoCandidata = logoUrl || logoBuscada || LOGO_PADRAO;
  const logoAtual = logoCandidata === logoFalhou ? LOGO_PADRAO : logoCandidata;

  const rotuloSetor = isSuperAdmin
    ? "ADMINISTRAÇÃO GERAL"
    : `SETOR: ${usuario.setorAtuacao || "—"}`;

  const irPara = (path: string) => {
    onNavigate?.(path);
    navigate(path);
  };

  const handleLogout = async () => {
    try {
      // Revoga o refresh token e coloca o access token na denylist. Os cookies
      // HttpOnly sao enviados automaticamente (withCredentials) e limpos pelo
      // backend na resposta.
      await axios.post(`${API_URL}/api/auth/logout`);
    } catch (error) {
      console.error("Erro ao encerrar a sessao no servidor:", error);
    } finally {
      localStorage.removeItem("user_ipora");
      navigate("/");
    }
  };

  const navItems: NavItem[] = [
    { label: "Solicitações", icon: <MapPin size={20} />, path: "/solicitacoes" },
    { label: "Dashboard", icon: <LayoutDashboard size={20} />, path: "/dashboard" },
  ];

  if (podeGerarRelatorio) {
    navItems.push({
      label: "Gerar Relatórios",
      icon: <FileDown size={20} />,
      path: "/relatorios",
    });
  }

  if (isSuperAdmin) {
    navItems.push({
      label: "Gestão de Perfis",
      icon: <Users size={20} />,
      path: "/perfis",
    });
    navItems.push({
      label: "Definições",
      icon: <Settings size={20} />,
      path: "/definicoes",
    });
  }

  return (
    <>
      <div className="p-6 flex flex-col gap-1 border-b border-gray-100">
        <div className="flex justify-center items-center mb-2">
          <img
            src={logoAtual}
            alt={`Eu amo ${usuario.cidade ?? ""} eu cuido`}
            className="h-16 w-auto object-contain"
            onError={() => setLogoFalhou(logoCandidata)}
          />
        </div>
        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider text-center">
          {rotuloSetor}
        </span>
        <span className="text-sm text-gray-600 font-medium text-center">
          Olá, {usuario.nome ?? "Usuário"}
        </span>
      </div>

      <nav className="flex-1 px-4 space-y-1 mt-4">
        {navItems.map((item) => {
          const ativo = item.path === activePath;
          return (
            <a
              key={item.path}
              href="#"
              onClick={(e) => {
                e.preventDefault();
                irPara(item.path);
              }}
              className={`flex items-center gap-3 p-3 rounded-lg transition-colors text-sm font-medium
                ${ativo ? "bg-blue-50 text-primary" : "text-gray-600 hover:bg-gray-50"}`}
            >
              {item.icon}
              <span className="flex-1">{item.label}</span>
              {item.path === "/solicitacoes" && totalNotificacoes > 0 && (
                <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                  {totalNotificacoes}
                </span>
              )}
            </a>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-100">
        {/* Linha clicável inteira: o checkbox do switch fica dentro da label (uma única vez) */}
        <label className="flex items-center gap-3 p-3 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors w-full text-sm font-medium cursor-pointer">
          <span className="flex-1">{escuro ? "Tema claro" : "Tema escuro"}</span>
          <TemaSwitch escuro={escuro} alternar={alternar} />
        </label>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 p-3 text-red-500 hover:bg-red-50 rounded-lg transition-colors w-full text-sm font-medium"
        >
          <LogOut size={20} /> Terminar Sessão
        </button>
      </div>
    </>
  );
}
