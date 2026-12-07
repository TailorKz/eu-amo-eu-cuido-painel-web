import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Solicitacoes from "./pages/Solicitacoes";
import GestaoPerfis from "./pages/GestaoPerfis";
import Definicoes from "./pages/Definicoes";
import Relatorios from "./pages/Relatorios";
import Manutencao from "./pages/Manutencao";
import { API_URL } from "./lib/api";

// O painel autentica por cookies HttpOnly (setados pelo backend no login). Nao
// ha mais Authorization header manual nem token no localStorage.
axios.defaults.withCredentials = true;

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Interceptor de resposta:
// - 401: tenta renovar a sessao via /api/auth/refresh (cookie refresh_token).
//   Se conseguir, refaz a requisicao original; se falhar, limpa o localStorage
//   e redireciona para a tela de login ("/").
// - 403: se houver usuario logado (user_ipora no localStorage), limpa o
//   localStorage e redireciona para "/". Endpoints de autenticacao sao ignorados.
//   (Mantido ate o backend passar a responder 401 quando o token expira.)
axios.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    // Nao trata erros de autenticacao em endpoints de autenticacao
    const url = original?.url ?? "";
    const endpointAuth =
      url.includes("/api/auth/login") ||
      url.includes("/api/auth/refresh") ||
      url.includes("/api/auth/logout");

    if (status === 403) {
      const usuarioLogado = localStorage.getItem("user_ipora");
      if (!endpointAuth && usuarioLogado) {
        localStorage.removeItem("user_ipora");
        window.location.href = "/";
      }
      return Promise.reject(error);
    }

    if (!original || status !== 401 || original._retry || endpointAuth) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      await axios.post(`${API_URL}/api/auth/refresh`);
      return axios(original);
    } catch (refreshError) {
      localStorage.removeItem("user_ipora");
      window.location.href = "/";
      return Promise.reject(refreshError);
    }
  }
);

const MENSAGEM_PADRAO =
  "O sistema está temporariamente em manutenção. Voltaremos em breve.";

function lerPerfilLogado(): string | undefined {
  try {
    const user = JSON.parse(localStorage.getItem("user_ipora") || "{}");
    return user?.perfil;
  } catch {
    return undefined;
  }
}

// Valida se ha um usuario autenticado (dados nao sensiveis no localStorage).
// O token em si fica em cookie HttpOnly, inacessivel ao JavaScript.
function lerUsuarioLogado() {
  try {
    const user = JSON.parse(localStorage.getItem("user_ipora") || "null");
    return user && user.id ? user : null;
  } catch {
    return null;
  }
}

// Rota protegida: sem usuario logado, redireciona para a tela de login ("/").
function PrivateRoute({ children }: { children: ReactNode }) {
  if (!lerUsuarioLogado()) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function App() {
  const [emManutencao, setEmManutencao] = useState(false);
  const [mensagemManutencao, setMensagemManutencao] = useState(MENSAGEM_PADRAO);

  // Consulta a flag global de manutenção na abertura. O endpoint é público,
  // então funciona mesmo antes do usuário autenticar.
  useEffect(() => {
    let ativo = true;

    const verificarManutencao = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/api/configuracao-global/manutencao`
        );
        if (!ativo) return;
        setEmManutencao(!!response.data?.emManutencao);
        if (response.data?.mensagemManutencao) {
          setMensagemManutencao(response.data.mensagemManutencao);
        }
      } catch (error) {
        console.error("Erro ao verificar manutenção:", error);
      }
    };

    verificarManutencao();

    return () => {
      ativo = false;
    };
  }, []);

  const isSuperAdmin = lerPerfilLogado() === "SUPER_ADMIN";

  // Em manutenção, somente o SUPER_ADMIN continua vendo o painel (para poder
  // acessar Definições e desligar a manutenção). Todos os demais veem a tela.
  if (emManutencao && !isSuperAdmin) {
    return <Manutencao mensagem={mensagemManutencao} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/solicitacoes" element={<PrivateRoute><Solicitacoes /></PrivateRoute>} />
        <Route path="/perfis" element={<PrivateRoute><GestaoPerfis /></PrivateRoute>} />
        <Route path="/definicoes" element={<PrivateRoute><Definicoes /></PrivateRoute>} />
        <Route path="/relatorios" element={<PrivateRoute><Relatorios /></PrivateRoute>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
