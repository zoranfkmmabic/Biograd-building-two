import type { D1Like, D1StatementLike } from '../../src/lib/inquiry/security';

export interface Call {
  sql: string;
  args: unknown[];
  op: 'run' | 'first';
}

/** Lažna D1 baza: pamti sve upite redom; rate_limit i leads su u memoriji. */
export function fakeD1(opts: { failInsertLeads?: boolean; failAll?: boolean } = {}) {
  const calls: Call[] = [];
  const rate: { ip_hash: string; ts: number }[] = [];
  const leads: unknown[][] = [];
  let nextId = 1;
  const db: D1Like = {
    prepare(sql: string): D1StatementLike {
      let args: unknown[] = [];
      const st: D1StatementLike = {
        bind(...v: unknown[]) {
          args = v;
          return st;
        },
        async run() {
          calls.push({ sql, args, op: 'run' });
          if (opts.failAll) throw new Error('D1 nedostupan');
          if (sql.startsWith('DELETE FROM rate_limit')) {
            const since = Number(args[0]);
            for (let i = rate.length - 1; i >= 0; i--) if ((rate[i]?.ts ?? 0) < since) rate.splice(i, 1);
          } else if (sql.startsWith('INSERT INTO rate_limit')) {
            rate.push({ ip_hash: String(args[0]), ts: Number(args[1]) });
          } else if (sql.startsWith('INSERT INTO leads')) {
            if (opts.failInsertLeads) throw new Error('INSERT nije uspio');
            leads.push(args);
            return { meta: { last_row_id: nextId++ } };
          }
          return { meta: {} };
        },
        async first<T>() {
          calls.push({ sql, args, op: 'first' });
          if (opts.failAll) throw new Error('D1 nedostupan');
          if (sql.includes('FROM rate_limit')) {
            const [h, since] = args as [string, number];
            return { n: rate.filter((r) => r.ip_hash === h && r.ts >= since).length } as T;
          }
          return null;
        },
      };
      return st;
    },
  };
  return { db, calls, leads, rate };
}

export const validBody = {
  name: 'Ana Horvat',
  email: 'ana@example.com',
  phone: '',
  unit: 'S5',
  preferred_time: 'ujutro',
  message: 'Zanima me S5.',
  wants_viewing_a: true,
  consent: true,
  lang: 'hr',
  website: '',
  turnstile_token: 'tok',
};
