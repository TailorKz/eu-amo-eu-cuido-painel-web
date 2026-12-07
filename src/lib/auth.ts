// Trata erros de autenticacao vindos do axios. Retorna true quando o erro foi
// de sessao expirada e o usuario foi redirecionado para o login; nesse caso o
// chamador deve interromper o fluxo (return). 401 sempre redireciona. 403 redireciona
// quando ha usuario logado (user_ipora no localStorage), independente da mensagem
// (o backend responde "Acesso negado." quando o token expira).
export function handleAuthError(error: any) {
  const status = error?.response?.status;

  // Tratar 401 (token invalido/expirado)
  if (status === 401) {
    localStorage.removeItem("user_ipora");
    window.location.href = "/";
    return true;
  }

  // Tratar 403 quando houver usuario logado
  if (status === 403 && localStorage.getItem("user_ipora")) {
    localStorage.removeItem("user_ipora");
    window.location.href = "/";
    return true;
  }

  return false;
}
