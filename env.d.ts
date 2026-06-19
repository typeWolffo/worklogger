interface ImportMetaEnv {
  readonly WXT_PUBLIC_LOCAL_FRONTEND: string;
  readonly WXT_PUBLIC_LOCAL_API: string;
  readonly WXT_PUBLIC_DEPLOYED_FRONTEND: string;
  readonly WXT_PUBLIC_DEPLOYED_API: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
