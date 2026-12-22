// Limite simples de taxa por usuário (balde de fichas). Vale por instância do servidor (Worker):
// é uma proteção de melhor esforço contra robôs/cliques em rajada. A proteção forte contra lances
// duplicados é a checagem de versão no banco (match_commit).
import { RATE_LIMIT } from "./config";

interface Bucket {
  tokens: number;
  at: number;
}

export function createRateLimiter(opts: { burst: number; perSecond: number } = RATE_LIMIT, maxKeys = 10_000) {
  const buckets = new Map<string, Bucket>();
  return {
    /** true = pode; false = devagar. */
    take(key: string, now: number, cost = 1): boolean {
      let b = buckets.get(key);
      if (!b) {
        if (buckets.size >= maxKeys) buckets.clear();
        b = { tokens: opts.burst, at: now };
        buckets.set(key, b);
      }
      b.tokens = Math.min(opts.burst, b.tokens + ((now - b.at) / 1000) * opts.perSecond);
      b.at = now;
      if (b.tokens < cost) return false;
      b.tokens -= cost;
      return true;
    },
  };
}
