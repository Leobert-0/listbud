interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: string;
  readonly VITE_DEVICE_MODE?: string;
  readonly VITE_ENABLE_GALLERY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
