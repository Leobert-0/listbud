interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: string;
  readonly VITE_DEVICE_MODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
