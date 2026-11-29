/// <reference types="astro/client" />

interface ZbUnit {
  id: string;
  lv: number;
  side: string;
  sold: boolean;
}
interface ZbBridge {
  U: ZbUnit[];
  pick: (id: string) => void;
  cur: () => string;
  onPick: (() => void) | null;
}
interface Window {
  ZB?: ZbBridge;
}

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'light' | 'dark' | 'auto';
      language?: string;
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
}
interface Window {
  turnstile?: TurnstileApi;
}

interface ImportMetaEnv {
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
}

// Cloudflare Workers: vezovi (D1, tajne, varijable) iz wrangler.jsonc i nadzorne ploče.
declare module 'cloudflare:workers' {
  export const env: Record<string, unknown>;
}
