import { createClient } from '@neondatabase/neon-js';

const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL;

if (!authUrl || !dataApiUrl) {
  throw new Error(
    'Variáveis de ambiente VITE_NEON_AUTH_URL e VITE_NEON_DATA_API_URL são obrigatórias.'
  );
}

export const neon = createClient({
  auth: {
    url: authUrl,
  },
  dataApi: {
    url: dataApiUrl,
  },
});

