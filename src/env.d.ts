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
