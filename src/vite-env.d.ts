/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MONEYPILOT_BACKEND_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
