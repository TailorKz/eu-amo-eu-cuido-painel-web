// Trata erros de autenticacao vindos do axios. Retorna true quando o erro foi
// de sessao expirada e o usuario foi redirecionado para o login; nesse caso o
// chamador deve interromper o fluxo (return). Apenas 401 redireciona para o login.
export function handleAuthError(error: any) {
  const status = error?.response?.status;

  // Tratar 401 (token invalido/expirado)
  if (status === 401) {
    localStorage.removeItem("user_ipora");
    window.location.href = "/";
    return true;
  }

  // 403 é "Forbidden" (falta de permissão/IDOR), não "Unauthorized" (sessão expirada).
  // Não faz logout para 403. Apenas loga para diagnóstico.
  if (status === 403) {
    console.warn("[handleAuthError] 403 Forbidden:", error.config?.url);
    return false;
  }

  return false;
}
