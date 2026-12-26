interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: string;
  readonly VITE_DEVICE_MODE?: string;
  readonly VITE_ENABLE_GALLERY?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
