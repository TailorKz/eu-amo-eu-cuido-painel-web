import React, { useState, useEffect } from "react"; // <-- Adicionado useEffect aqui
import { Lock, Phone, MapPin, MessageSquare } from "lucide-react"; 
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../lib/api";

// Perfis autorizados a entrar no painel (definidos em app/termos.tsx do mobile).
// Usamos lista de permissao (allowlist) e nao de bloqueio: assim um perfil novo
// nunca entra por engano.
const PERFIS_DO_PAINEL = [
  "FUNCIONARIO",
  "GESTOR_SETOR",
  "VEREADOR",
  "PREFEITO",
  "SUPER_ADMIN",
];

// O banco grava "CIDADÃO" (com til) em /api/cidadaos, mas a entidade tem
// "CIDADAO" como valor padrao. Normalizar evita que a comparacao falhe.
const normalizarPerfil = (perfil?: string | null) =>
  (perfil ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();

const podeAcessarPainel = (perfil?: string | null) =>
  PERFIS_DO_PAINEL.includes(normalizarPerfil(perfil));

// Etapas do login: senha normal, escolha do canal do OTP e digitacao do codigo.
type Etapa = "senha" | "escolhaCanal" | "codigo";
type CanalOtp = "WHATSAPP" | "SMS";

// Mensagens genericas: nao revelam se o usuario existe, esta bloqueado etc.
const MSG_OTP_ENVIO = "Não foi possível enviar o código. Verifique os dados e tente novamente.";
const MSG_OTP_INVALIDO = "Código inválido ou expirado.";
const MSG_OTP_LIMITE_ENVIO = "Muitas tentativas. Aguarde antes de pedir um novo código.";
const MSG_OTP_LIMITE_VALIDACAO = "Muitas tentativas. Aguarde 15 minutos e tente novamente.";
const MSG_ACESSO_NEGADO = "Acesso negado. Apenas funcionários e gestores podem acessar este painel.";

const COOLDOWN_REENVIO_SEGUNDOS = 60;

const statusDoErro = (error: unknown) =>
  axios.isAxiosError(error) ? error.response?.status : undefined;

// Texto da mensagem devolvida pelo backend (normalizado para comparacao)
const textoDoErro = (error: unknown) => {
  if (!axios.isAxiosError(error)) return "";
  const data = error.response?.data;
  const texto =
    typeof data === "string" ? data : data?.message ?? data?.erro ?? "";
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
};

export default function Login() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [cidade, setCidade] = useState(""); // <-- Agora começa vazio para forçar a escolha
  const [isLoading, setIsLoading] = useState(false);
  const [isValidando, setIsValidando] = useState(false); // validacao previa do OTP

  // ESTADOS DO LOGIN SEM SENHA (OTP)
  const [etapa, setEtapa] = useState<Etapa>("senha");
  const [canal, setCanal] = useState<CanalOtp>("WHATSAPP");
  const [codigo, setCodigo] = useState("");
  const [cooldown, setCooldown] = useState(0); // segundos até poder reenviar
  const [mensagemOtp, setMensagemOtp] = useState<string | null>(null);
  const [erroOtp, setErroOtp] = useState<string | null>(null);

  // ERROS INLINE (por campo e geral)
  const [erroTelefone, setErroTelefone] = useState<string | null>(null);
  const [erroSenha, setErroSenha] = useState<string | null>(null);
  const [erroCidade, setErroCidade] = useState<string | null>(null);
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  // ESTADOS DINÂMICOS
  const [cidadesAtendidas, setCidadesAtendidas] = useState<string[]>([]);
  const [logoDinamica, setLogoDinamica] = useState<string | null>(null);

  // 1. Efeito para carregar a lista de cidades do Java
  useEffect(() => {
    const carregarCidades = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/api/configuracoes/todas`
        );
        if (response.data && response.data.length > 0) {
          // --- FILTRO CIRÚRGICO ---
          // Remove cidades que venham vazias ou apenas com espaços
          const cidadesLimpas = response.data.filter((c: string) => c && c.trim() !== "");
          setCidadesAtendidas(cidadesLimpas.length > 0 ? cidadesLimpas : ["Iporã do Oeste"]);
        } else {
          setCidadesAtendidas(["Iporã do Oeste"]); // Fallback
        }
      } catch (error) {
        console.error("Erro ao buscar cidades:", error);
        setCidadesAtendidas(["Iporã do Oeste"]); // Fallback de segurança
      }
    };
    carregarCidades();
  }, []);

  // 2. Efeito para carregar o Logo da cidade assim que ela for selecionada
  useEffect(() => {
    const buscarLogoCidade = async () => {
      if (!cidade) return;
      try {
        const response = await axios.get(
          `${API_URL}/api/configuracoes?cidade=${encodeURIComponent(cidade)}`
        );
        if (response.data && response.data.logoUrl) {
          setLogoDinamica(response.data.logoUrl);
        } else {
          setLogoDinamica(null); 
        }
      } catch (error) {
        console.error("Erro ao carregar logo:", error);
        setLogoDinamica(null);
      }
    };
    buscarLogoCidade();
  }, [cidade]);

  // verifica se já está logado e entrar direto!
  useEffect(() => {
    const storageUser = localStorage.getItem("user_ipora");
    if (storageUser) {
      const user = JSON.parse(storageUser);
      // Com cookies HttpOnly nao ha token no localStorage; a sessao e validada
      // pelo cookie. Aqui basta confirmar que ha um usuario e um perfil valido.
      if (user && user.id) {
        // Revalida o perfil: senao um cidadao que entrou por uma falha
        // antiga continuaria sendo aceito pelo localStorage.
        if (!podeAcessarPainel(user.perfil)) {
          localStorage.removeItem("user_ipora");
          return;
        }
        navigate("/solicitacoes");
      }
    }
  }, [navigate]);

  // Motivo de redirecionamento definido pelo interceptor global (ex.: conta
  // bloqueada pela administracao). Exibe uma unica vez e limpa o marcador.
  useEffect(() => {
    const motivo = sessionStorage.getItem("motivo_sessao");
    if (motivo) {
      setErroGeral(motivo);
      sessionStorage.removeItem("motivo_sessao");
    }
  }, []);

  // Contagem regressiva do botao "Reenviar codigo"
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const limparMensagensOtp = () => {
    setErroOtp(null);
    setMensagemOtp(null);
  };

  const limparErros = () => {
    setErroTelefone(null);
    setErroSenha(null);
    setErroCidade(null);
    setErroGeral(null);
  };

  const voltarParaSenha = () => {
    limparMensagensOtp();
    limparErros();
    setCodigo("");
    setEtapa("senha");
  };

  // Validacao previa: confere usuario, bloqueio e perfil antes de enviar OTP.
  // Retorna true somente se o backend responder 200. Em caso de erro, mostra
  // a mensagem inline correspondente e retorna false.
  const validarUsuarioPreOtp = async (): Promise<boolean> => {
    limparMensagensOtp();
    limparErros();
    setIsValidando(true);

    try {
      await axios.post(`${API_URL}/api/auth/login-otp/validar-usuario`, {
        telefone: phone.replace(/\D/g, ""),
        cidade: cidade,
      });
      return true;
    } catch (error) {
      console.error(error);
      const status = statusDoErro(error);
      const texto = textoDoErro(error);

      if (status === 404) {
        setErroTelefone("Número não encontrado nesta cidade");
      } else if (status === 403 && texto.includes("bloque")) {
        setErroGeral("Usuário bloqueado. Contate o administrador.");
      } else if (status === 403 && texto.includes("acesso")) {
        setErroGeral("Este número não tem acesso ao painel administrativo.");
      } else if (status === 429) {
        setErroGeral("Muitas tentativas. Aguarde 1 hora.");
      } else {
        setErroGeral("Erro ao validar. Tente novamente.");
      }
      return false;
    } finally {
      setIsValidando(false);
    }
  };

  // Fluxo do "Enviar codigo": valida o usuario e so entao envia o OTP
  const validarEEnviarOtp = async () => {
    const valido = await validarUsuarioPreOtp();
    if (!valido) return;
    await solicitarOtp();
  };

  // Solicita o envio do codigo (usado no "Enviar codigo" e no "Reenviar codigo")
  const solicitarOtp = async () => {
    limparMensagensOtp();
    limparErros();
    setIsLoading(true);

    try {
      await axios.post(`${API_URL}/api/auth/login-otp/solicitar`, {
        telefone: phone.replace(/\D/g, ""),
        cidade: cidade,
        canal: canal,
      });

      setCodigo("");
      setEtapa("codigo");
      setCooldown(COOLDOWN_REENVIO_SEGUNDOS);
      setMensagemOtp("Código enviado! Verifique seu WhatsApp/SMS");
    } catch (error) {
      console.error(error);
      setErroOtp(
        statusDoErro(error) === 429 ? MSG_OTP_LIMITE_ENVIO : MSG_OTP_ENVIO,
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Valida o codigo OTP e, se correto, entra igual ao login com senha
  const validarOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    limparMensagensOtp();
    limparErros();
    setIsLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/auth/login-otp/validar`,
        {
          telefone: phone.replace(/\D/g, ""),
          cidade: cidade,
          codigo: codigo,
        },
      );

      const { usuario } = response.data;

      // BARREIRA DE SEGURANCA (mesma regra do login com senha)
      if (!podeAcessarPainel(usuario.perfil)) {
        // O backend ja gravou os cookies de sessao: remove-os com logout.
        try {
          await axios.post(`${API_URL}/api/auth/logout`);
        } catch (logoutError) {
          console.error(logoutError);
        }
        localStorage.removeItem("user_ipora");
        setCodigo("");
        setEtapa("senha");
        setErroGeral(MSG_ACESSO_NEGADO);
        return;
      }

      localStorage.setItem("user_ipora", JSON.stringify(usuario));
      navigate("/solicitacoes");
    } catch (error) {
      console.error(error);
      const status = statusDoErro(error);
      if (status === 403) {
        setErroGeral("Usuário bloqueado. Contate o administrador.");
      } else {
        setErroOtp(
          status === 429 ? MSG_OTP_LIMITE_VALIDACAO : MSG_OTP_INVALIDO,
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Despacha o submit do formulario conforme a etapa atual
  const handleSubmit = (e: React.FormEvent) => {
    if (etapa === "codigo") return validarOtp(e);
    if (etapa === "escolhaCanal") {
      e.preventDefault();
      return validarEEnviarOtp();
    }
    return handleLogin(e);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    limparErros();
    setIsLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/auth/login`,
        {
          telefone: phone.replace(/\D/g, ""),
          senha: password,
          cidade: cidade,
        },
      );

      // O backend devolve { accessToken, refreshToken, expiresIn, usuario } e
      // seta access_token/refresh_token em cookies HttpOnly. Aqui guardamos
      // apenas dados NAO sensiveis do usuario (sem token).
      const { usuario } = response.data;

      // BARREIRA DE SEGURANCA
      if (!podeAcessarPainel(usuario.perfil)) {
        setErroGeral(MSG_ACESSO_NEGADO);
        setIsLoading(false);
        return;
      }

      // Guarda os dados dele na memória do navegador
      localStorage.setItem("user_ipora", JSON.stringify(usuario));

      // Entra no sistema!
      navigate("/solicitacoes");
    } catch (error) {
      console.error(error);
      const status = statusDoErro(error);
      if (status === 401) {
        setErroSenha("Senha incorreta");
      } else if (status === 403) {
        setErroGeral("Usuário bloqueado. Contate o administrador.");
      } else {
        setErroGeral("Erro ao fazer login. Tente novamente.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Função que formata o número enquanto o utilizador escreve
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, ""); // Remove tudo que não for número
    if (val.length > 11) val = val.slice(0, 11); // Limita a 11 dígitos

    // Aplica a máscara
    if (val.length > 2) val = `(${val.slice(0, 2)}) ${val.slice(2)}`;
    if (val.length > 10) val = `${val.slice(0, 10)}-${val.slice(10)}`;

    setPhone(val);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white rounded-2xl shadow-xl flex w-full max-w-4xl overflow-hidden">
        <div className="hidden md:flex flex-col justify-center items-center w-1/2 bg-gradient-to-br from-blue-100 to-primary dark:from-slate-800 dark:to-primary p-12 text-white">
          
          <img 
            // <-- AQUI: Usa a logo da cidade escolhida, ou a padrão se não tiver
            src={logoDinamica || "/logos/logoeuamo.png"} 
            alt="Logo Eu Amo Eu Cuido" 
            className="w-64 mb-6 drop-shadow-md object-contain max-h-48"
          />
          
          <h1 className="text-4xl font-bold mb-4 text-center">
            Painel de Gestão
          </h1>
          <p className="text-center text-blue-50 text-lg">
            O cuidado com a cidade na palma da sua mão. Central de
            administração e controle.
          </p>
        </div>

        <div className="w-full md:w-1/2 p-8 md:p-12">
          <div className="mb-8 text-center md:text-left">
            <h2 className="text-3xl font-bold text-gray-800">Bem-vindo</h2>
            <p className="text-gray-500 mt-2">
              Acesso restrito a gestores e administração
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* ERRO GERAL (acesso negado, bloqueio, falha de login) */}
            {erroGeral && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 animate-in fade-in"
              >
                {erroGeral}
              </div>
            )}

            {/* SELEÇÃO DA CIDADE */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Prefeitura / Cidade
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MapPin className="h-5 w-5 text-gray-400" />
                </div>
                <select
                  value={cidade}
                  onChange={(e) => {
                    setCidade(e.target.value);
                    setErroCidade(null);
                  }}
                  className={`w-full pl-10 pr-4 py-3 bg-gray-50 border rounded-xl focus:ring-2 focus:border-transparent outline-none transition-all duration-200 appearance-none disabled:opacity-60 ${erroCidade ? "border-red-500 focus:border-red-500 focus:ring-red-500" : "border-gray-200 focus:ring-blue-500"}`}
                  aria-invalid={!!erroCidade}
                  required
                  disabled={etapa === "codigo"}
                >
                  <option value="">Selecione sua cidade</option>
                  {cidadesAtendidas.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                {/* Ícone de setinha para baixo nativo do select */}
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
              {erroCidade && (
                <p className="text-red-500 text-sm mt-1 animate-in fade-in">{erroCidade}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Número de Telemóvel
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Phone className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 outline-none transition-all duration-200 ${erroTelefone ? "border-red-500 focus:border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-primary focus:border-primary"}`}
                  placeholder="(00) 00000-0000"
                  value={phone}
                  onChange={(e) => {
                    handlePhoneChange(e);
                    setErroTelefone(null);
                  }}
                  required
                  disabled={etapa === "codigo"}
                  aria-invalid={!!erroTelefone}
                />
              </div>
              {erroTelefone && (
                <p className="text-red-500 text-sm mt-1 animate-in fade-in">{erroTelefone}</p>
              )}
            </div>

            {/* PALAVRA-PASSE: so aparece na etapa de login com senha */}
            {etapa === "senha" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Palavra-passe
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="password"
                    className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:ring-2 outline-none transition-all duration-200 ${erroSenha ? "border-red-500 focus:border-red-500 focus:ring-red-500" : "border-gray-300 focus:ring-primary focus:border-primary"}`}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErroSenha(null);
                    }}
                    required={etapa === "senha"}
                    aria-invalid={!!erroSenha}
                  />
                </div>
                {erroSenha && (
                  <p className="text-red-500 text-sm mt-1 animate-in fade-in">{erroSenha}</p>
                )}
              </div>
            )}

            {/* ESCOLHA DO CANAL (SMS / WHATSAPP) */}
            {etapa === "escolhaCanal" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enviar código por
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MessageSquare className="h-5 w-5 text-gray-400" />
                  </div>
                  <select
                    value={canal}
                    onChange={(e) => setCanal(e.target.value as CanalOtp)}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all appearance-none"
                  >
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="SMS">SMS</option>
                  </select>
                </div>
              </div>
            )}

            {/* CODIGO OTP (4 digitos) */}
            {etapa === "codigo" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Código de verificação
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={4}
                    pattern="\d{4}"
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all tracking-widest"
                    placeholder="0000"
                    value={codigo}
                    onChange={(e) =>
                      setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    required
                  />
                </div>
              </div>
            )}

            {/* MENSAGENS DO FLUXO OTP */}
            {erroOtp && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                {erroOtp}
              </p>
            )}
            {mensagemOtp && (
              <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                {mensagemOtp}
              </p>
            )}

            {/* BOTAO PRINCIPAL (muda conforme a etapa) */}
            <button
              type="submit"
              disabled={isLoading || isValidando}
              className="w-full bg-primary hover:bg-primaryDark text-white font-bold py-3 px-4 rounded-xl transition-colors duration-300 mt-2 shadow-lg shadow-blue-200 dark:shadow-none disabled:opacity-70"
            >
              {etapa === "senha" &&
                (isLoading ? "A verificar..." : "Entrar no Sistema")}
              {etapa === "escolhaCanal" &&
                (isValidando
                  ? "A validar..."
                  : isLoading
                    ? "A enviar..."
                    : "Enviar código")}
              {etapa === "codigo" &&
                (isLoading ? "A verificar..." : "Validar código")}
            </button>

            {/* LINK PARA LOGIN SEM SENHA */}
            {etapa === "senha" && (
              <button
                type="button"
                onClick={() => {
                  limparMensagensOtp();
                  limparErros();
                  setEtapa("escolhaCanal");
                }}
                disabled={isLoading}
                className="w-full text-sm text-primary hover:text-primaryDark font-medium transition-colors disabled:opacity-70"
              >
                Entrar sem senha (via SMS/WhatsApp)
              </button>
            )}

            {/* VOLTAR (escolha de canal e codigo) */}
            {etapa !== "senha" && (
              <button
                type="button"
                onClick={voltarParaSenha}
                disabled={isLoading}
                className="w-full text-sm text-gray-500 hover:text-gray-700 font-medium transition-colors disabled:opacity-70"
              >
                Voltar
              </button>
            )}

            {/* REENVIAR CODIGO (libera 60s apos o primeiro envio) */}
            {etapa === "codigo" && (
              <button
                type="button"
                onClick={solicitarOtp}
                disabled={isLoading || cooldown > 0}
                className="w-full text-sm text-primary hover:text-primaryDark font-medium transition-colors disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                {cooldown > 0
                  ? `Reenviar código (${cooldown}s)`
                  : "Reenviar código"}
              </button>
            )}
          </form>

          {/* LINKS LEGAIS (discretos) */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-gray-400">
            <Link to="/termos" className="hover:text-primary hover:underline transition-colors">
              Termos de Uso
            </Link>
            <span aria-hidden="true">•</span>
            <Link to="/privacidade" className="hover:text-primary hover:underline transition-colors">
              Política de Privacidade
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
