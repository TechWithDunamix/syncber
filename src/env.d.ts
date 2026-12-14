/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

declare module "@pagefind/default-ui" {
  export class PagefindUI {
    constructor(options: {
      element: string;
      showImages?: boolean;
      showSubResults?: boolean;
    });
  }
}

interface ImportMetaEnv {
  readonly PUBLIC_PAWABASE_URL: string;
  readonly PUBLIC_PAWABASE_PROJECT: string;
  readonly PUBLIC_PAWABASE_ENV?: string;
  readonly PUBLIC_PAWABASE_PUBLISHABLE: string;
  /** Server only: the secret key that writes enrollments and payments. */
  readonly PAWABASE_SECRET_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
