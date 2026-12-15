// Trata erros de autenticacao vindos do axios, chamado nos catch das paginas.
// Retorna true quando o erro foi de sessao expirada e o usuario foi redirecionado
// para o login; nesse caso o chamador deve interromper o fluxo (return).
//
// - 401: o interceptor global (App.tsx) ja tentou renovar a sessao quando
//   aplicavel; chegar aqui significa que a renovacao falhou ou nao era possivel,
//   entao limpamos a sessao e redirecionamos para o login.
// - 403: e "Forbidden" (falta de permissao/IDOR), nunca "sessao expirada".
//   NUNCA redireciona nem apaga a sessao por 403 — inclusive quando a mensagem
//   indicar "usuario bloqueado" (esse caso e tratado no interceptor, nao aqui).
export function handleAuthError(error: any) {
  const status = error?.response?.status;

  if (status === 401) {
    localStorage.removeItem("user_ipora");
    window.location.href = "/";
    return true;
  }

  if (status === 403) {
    console.warn("[handleAuthError] 403 Forbidden:", error.config?.url);
    return false;
  }

  return false;
}
