const FALLBACK_PRODUCTION = "https://tailorkz-production-eu-amo.up.railway.app";

const raw = import.meta.env.VITE_API_URL || FALLBACK_PRODUCTION;

export const API_URL = raw.replace(/\/+$/, "");

if (import.meta.env.DEV && !import.meta.env.VITE_API_URL) {
  console.warn(
    `[api] VITE_API_URL nao definida. Usando fallback de producao (${FALLBACK_PRODUCTION}). ` +
      `Crie o arquivo .env na raiz do projeto para apontar para o backend local.`,
  );
}
