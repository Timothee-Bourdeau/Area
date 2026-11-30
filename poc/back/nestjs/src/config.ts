export const POC_CONFIG = Symbol('POC_CONFIG');

export interface PocConfig {
  port: number;
  dbPath: string;
  maxAmount: number;
  maxBodyBytes: number;
}

function readNumber(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive number (got "${raw}").`);
  }
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): PocConfig {
  return {
    port: readNumber(env, 'PORT', 8000),
    dbPath: env.DB_PATH || './poc.sqlite',
    maxAmount: readNumber(env, 'POC_MAX_AMOUNT', 1_000_000),
    maxBodyBytes: readNumber(env, 'POC_MAX_BODY_BYTES', 1_048_576),
  };
}
