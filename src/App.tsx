import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useInatividade } from "./hooks/useInatividade";
import ModalInatividade from "./components/ModalInatividade";
import type { ReactNode } from "react";
import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Solicitacoes from "./pages/Solicitacoes";
import GestaoPerfis from "./pages/GestaoPerfis";
import Definicoes from "./pages/Definicoes";
import Relatorios from "./pages/Relatorios";
import Manutencao from "./pages/Manutencao";
import Termos from "./pages/Termos";
import Privacidade from "./pages/Privacidade";
import { API_URL } from "./lib/api";

// O painel autentica por cookies HttpOnly (setados pelo backend no login). Nao
// ha mais Authorization header manual nem token no localStorage.
axios.defaults.withCredentials = true;

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean; _retry403?: boolean };

// ---------------------------------------------------------------------------
// Renovacao de sessao com "single-flight": varias chamadas 401/403 simultaneas
// compartilham a MESMA promessa de refresh, evitando rotacionar o refresh token
// em paralelo (o que invalidaria as demais e derrubaria a sessao).
// ---------------------------------------------------------------------------
//
// Resultado tipado do refresh, para que o interceptor distinga:
//  - "ok":            renovacao concluida (a requisicao original pode repetir);
//  - "sessaoInvalida": o backend confirmou 401 apos o retry unico (a sessao
//                     realmente acabou — ou corrida entre abas vencida);
//  - "falhaTemporaria": erro de rede, 5xx ou outro status inesperado (nao deve
//                     derrubar a sessao, apenas propagar o erro).
type ResultadoRefresh = "ok" | "sessaoInvalida" | "falhaTemporaria";

let refreshEmAndamento: Promise<ResultadoRefresh> | null = null;

function renovarSessao(): Promise<ResultadoRefresh> {
  if (!refreshEmAndamento) {
    refreshEmAndamento = (async (): Promise<ResultadoRefresh> => {
      try {
        await axios.post(`${API_URL}/api/auth/refresh`);
        return "ok";
      } catch (erro) {
        // 401 aqui pode ser corrida entre abas: outra aba rotacionou o refresh
        // token segundos antes ("Refresh token já rotacionado"). O backend nao
        // revoga a familia nesse caso e o cookie ja foi atualizado, entao uma
        // unica nova tentativa apos uma breve espera costuma funcionar.
        // Outros erros (rede, 5xx...) sao falha temporaria e nao sao retentados.
        const status = axios.isAxiosError(erro)
          ? erro.response?.status
          : undefined;
        if (status !== 401) return "falhaTemporaria";

        await new Promise((resolve) => setTimeout(resolve, 1000));
        try {
          await axios.post(`${API_URL}/api/auth/refresh`);
          return "ok";
        } catch (erroRetry) {
          const statusRetry = axios.isAxiosError(erroRetry)
            ? erroRetry.response?.status
            : undefined;
          return statusRetry === 401 ? "sessaoInvalida" : "falhaTemporaria";
        }
      }
    })().finally(() => {
      refreshEmAndamento = null;
    });
  }
  return refreshEmAndamento;
}

// ---------------------------------------------------------------------------
// Notificacao global de acesso negado (403 persistente apos o refresh).
// O interceptor roda fora do React, entao apenas emite o evento; o componente
// <Notificacao403 /> se inscreve e exibe o aviso visual.
// ---------------------------------------------------------------------------
type ForbiddenListener = (mensagem: string) => void;
const forbiddenListeners = new Set<ForbiddenListener>();

function emitirAcessoNegado(mensagem: string) {
  forbiddenListeners.forEach((listener) => listener(mensagem));
}

function encerrarSessao() {
  localStorage.removeItem("user_ipora");
  try {
    sessionStorage.setItem(
      "motivo_sessao",
      "Sua sessão expirou. Faça login novamente.",
    );
  } catch {
    // sessionStorage pode estar indisponivel (ex.: navegacao privada). Ignora.
  }
  window.location.href = "/";
}

function encerrarSessaoBloqueada() {
  localStorage.removeItem("user_ipora");
  try {
    sessionStorage.setItem(
      "motivo_sessao",
      "Sua conta foi bloqueada pela administração.",
    );
  } catch {
    // sessionStorage pode estar indisponivel (ex.: navegacao privada). Ignora.
  }
  window.location.href = "/";
}

function ehUsuarioBloqueado(error: AxiosError): boolean {
  const data: unknown = error.response?.data;
  if (typeof data === "string") {
    return /bloquead/i.test(data);
  }
  if (data && typeof data === "object") {
    const registro = data as Record<string, unknown>;
    const texto = registro.mensagem ?? registro.message ?? registro.erro ?? "";
    return /bloquead/i.test(String(texto));
  }
  return false;
}

function mensagemAcessoNegado(url: string): string {
  return url
    ? `Você não tem permissão para acessar este recurso (${url}).`
    : "Você não tem permissão para acessar este recurso.";
}

// Interceptor de resposta:
// - 401 (sessao expirada): renova via /api/auth/refresh e repete a requisicao
//   original uma unica vez. Se a renovacao indicar "sessaoInvalida", limpa a
//   sessao e volta ao login com o motivo no sessionStorage. Se for
//   "falhaTemporaria" (rede/5xx), propaga o erro SEM derrubar a sessao.
// - 403 (permissao/IDOR): por compatibilidade com producao (que responde 403
//   vazio no lugar de 401), tenta UMA recuperacao via refresh e repete a
//   original uma vez. Se o 403 persistir, emite o aviso visual global de acesso
//   negado e propaga o erro, SEM logout. Se o refresh indicar "sessaoInvalida",
//   emite o aviso e encerra a sessao (a sessao realmente acabou). Unica excecao:
//   403 de usuario bloqueado encerra a sessao imediatamente com motivo no
//   sessionStorage.
axios.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    if (!original || (status !== 401 && status !== 403)) {
      return Promise.reject(error);
    }

    // Endpoints de autenticacao nunca passam por refresh/retry (evita loop em
    // /api/auth/login, /refresh e /logout; login-otp cai no mesmo prefixo).
    const url = original.url ?? "";
    const endpointAuth =
      url.includes("/api/auth/login") ||
      url.includes("/api/auth/refresh") ||
      url.includes("/api/auth/logout");
    if (endpointAuth) {
      return Promise.reject(error);
    }

    const temUsuario = !!lerUsuarioLogado();

    // ---- 401: sessao expirada/invalida -> refresh + retry unico ----
    if (status === 401) {
      if (original._retry || !temUsuario) {
        return Promise.reject(error);
      }
      original._retry = true;
      const resultado = await renovarSessao();
      if (resultado === "ok") {
        return axios(original);
      }
      if (resultado === "sessaoInvalida") {
        encerrarSessao();
        return Promise.reject(error);
      }
      // "falhaTemporaria": rede/5xx — propaga o erro SEM apagar a sessao
      // (nao deslogue o usuario por queda de rede).
      return Promise.reject(error);
    }

    // ---- 403 ----
    // 1) Usuario bloqueado (o SecurityFilter responde "Usuário bloqueado").
    //    Nao ha o que renovar: limpa a sessao e volta ao login com o motivo.
    if (temUsuario && ehUsuarioBloqueado(error)) {
      encerrarSessaoBloqueada();
      return Promise.reject(error);
    }

    // 2) Sem usuario local nao ha sessao para recuperar (ex.: chamada externa
    //    sem cookies, como o diagnostico GET /api/setores). Apenas propaga.
    if (!temUsuario) {
      return Promise.reject(error);
    }

    // 3) Ja tentamos recuperar uma vez e o 403 persistiu: e permissao/IDOR.
    //    Mantem a sessao, emite o aviso de acesso negado e propaga o erro.
    if (original._retry403) {
      emitirAcessoNegado(mensagemAcessoNegado(url));
      return Promise.reject(error);
    }

    // 4) Primeiro 403 com sessao: tenta UMA recuperacao via refresh e repete a
    //    original uma unica vez. Se o refresh funcionar e o 403 voltar, cai no
    //    caso 3 (aviso + mantem sessao). Se o refresh indicar "sessaoInvalida",
    //    a sessao realmente acabou: emite o aviso e encerra. Se for
    //    "falhaTemporaria" (rede/5xx), emite o aviso e mantem a sessao.
    const resultado = await renovarSessao();
    if (resultado === "ok") {
      original._retry403 = true;
      return axios(original);
    }
    emitirAcessoNegado(mensagemAcessoNegado(url));
    if (resultado === "sessaoInvalida") {
      encerrarSessao();
    }
    return Promise.reject(error);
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

// Monitor de inatividade: so e montado com usuario logado. O hook nao pode ser
// chamado condicionalmente no App, entao fica neste componente interno, que
// reavalia o login a cada troca de rota (o login navega sem re-renderizar o App).
function MonitorInatividade() {
  useLocation();
  const logado = !!lerUsuarioLogado();

  if (!logado) return null;

  return <MonitorInatividadeAtivo />;
}

function MonitorInatividadeAtivo() {
  const fazerLogout = async () => {
    try {
      await axios.post(`${API_URL}/api/auth/logout`);
    } catch (error) {
      console.error("Erro ao realizar logout por inatividade:", error);
    } finally {
      localStorage.removeItem("user_ipora");
      window.location.href = "/";
    }
  };

  const { mostrarAviso, tempoRestante, cancelarInatividade } = useInatividade({
    tempoInatividadeMin: 30,
    tempoAvisoSeg: 30,
    onInatividade: fazerLogout,
  });

  return (
    <ModalInatividade
      aberto={mostrarAviso}
      tempoRestante={tempoRestante}
      onContinuar={cancelarInatividade}
    />
  );
}

// Aviso visual global para 403 persistente apos o refresh (permissao/IDOR).
// Fica fora do BrowserRouter para aparecer tambem durante a manutencao.
function Notificacao403() {
  const [mensagem, setMensagem] = useState<string | null>(null);

  useEffect(() => {
    const listener: ForbiddenListener = (msg) => setMensagem(msg);
    forbiddenListeners.add(listener);
    return () => {
      forbiddenListeners.delete(listener);
    };
  }, []);

  if (!mensagem) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-4 right-4 z-[100] w-[calc(100%-2rem)] max-w-sm rounded-xl border border-red-200 bg-red-50 p-4 shadow-lg"
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 text-sm font-medium text-red-800">{mensagem}</div>
        <button
          type="button"
          onClick={() => setMensagem(null)}
          aria-label="Fechar aviso"
          className="text-red-400 transition-colors hover:text-red-700"
        >
          ×
        </button>
      </div>
    </div>
  );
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
  return (
    <>
      <Notificacao403 />
      {emManutencao && !isSuperAdmin ? (
        <Manutencao mensagem={mensagemManutencao} />
      ) : (
        <BrowserRouter>
          <MonitorInatividade />
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/termos" element={<Termos />} />
            <Route path="/privacidade" element={<Privacidade />} />
            <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/solicitacoes" element={<PrivateRoute><Solicitacoes /></PrivateRoute>} />
            <Route path="/perfis" element={<PrivateRoute><GestaoPerfis /></PrivateRoute>} />
            <Route path="/definicoes" element={<PrivateRoute><Definicoes /></PrivateRoute>} />
            <Route path="/relatorios" element={<PrivateRoute><Relatorios /></PrivateRoute>} />
          </Routes>
        </BrowserRouter>
      )}
    </>
  );
}

export default App;
