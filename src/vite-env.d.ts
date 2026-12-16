/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_RESORT_DATA_URL?: string;
  readonly VITE_SLOPECAST_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
