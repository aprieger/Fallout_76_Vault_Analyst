export type StatKey = 'damage' | 'capacity';
export type Stats = Record<StatKey, number | null>;
export interface Operation { stat: StatKey; operation: 'add'; value: number; source: string }
export interface Mod { id: string; name: string; operations: Operation[]; decision: 'allowed' | 'denied' | 'unknown' }
export interface Catalog {
  revisionId: string; status: 'synthetic'; weaponId: string; name: string;
  level: number; baseline: Stats; mods: Mod[];
}
export interface Configuration { revisionId: string; weaponId: string; modId: string | null }
export interface Trace { stat: StatKey; source: string; operation: 'add'; value: number; before: number | null; after: number | null }
export interface Result { baseline: Stats; current: Stats; delta: Stats; trace: Trace[] }
export const statLabels: Record<StatKey, string> = { damage: 'Damage per shot', capacity: 'Magazine capacity' };

/** Deterministic synthetic additive model. Null baselines remain unknown. */
export function simulate(config: Configuration, catalog: Catalog): Result {
  if (config.revisionId !== catalog.revisionId || config.weaponId !== catalog.weaponId)
    throw new Error('Unknown catalog revision or weapon');
  const mod = config.modId === null ? undefined : catalog.mods.find(m => m.id === config.modId);
  if (config.modId !== null && (!mod || mod.decision !== 'allowed'))
    throw new Error('Mod is unavailable for this weapon');
  const current = { ...catalog.baseline };
  const trace: Trace[] = [];
  for (const op of mod?.operations ?? []) {
    if (!Number.isFinite(op.value)) throw new Error('Invalid operation');
    const before = current[op.stat];
    const after = before === null ? null : before + op.value;
    current[op.stat] = after;
    trace.push({ stat: op.stat, source: op.source, operation: op.operation, value: op.value, before, after });
  }
  const delta: Stats = { damage: null, capacity: null };
  for (const key of Object.keys(delta) as StatKey[]) {
    const base = catalog.baseline[key], value = current[key];
    delta[key] = base === null || value === null ? null : value - base;
  }
  return { baseline: { ...catalog.baseline }, current, delta, trace };
}
