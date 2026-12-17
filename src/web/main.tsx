import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { simulate, statLabels, type Catalog, type StatKey } from '../domain/simulator.js';
import './style.css';

const keys: StatKey[] = ['damage', 'capacity'];
const signed = (n: number | null) => n === null ? 'Unknown' : n > 0 ? '+' + n : String(n);
function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [modId, setModId] = useState<string | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/weapons').then(r => {
      if (!r.ok) throw new Error('Catalog unavailable');
      return r.json() as Promise<Catalog[]>;
    }).then(rows => {
      if (!rows[0]) throw new Error('Catalog is empty');
      setCatalog(rows[0]);
    }).catch(() => setError('Could not load the local catalog. Restart the server and refresh.'));
  }, []);
  const result = catalog ? simulate({ revisionId: catalog.revisionId, weaponId: catalog.weaponId, modId }, catalog) : null;
  return <main>
    <header><p className="eyebrow">Fallout 76 · Local simulator</p><h1>Weapon simulator</h1>
      <p className="badge">Synthetic catalog · Demonstration data</p></header>
    {error && <p role="alert">{error}</p>}
    {!catalog && !error && <p>Loading catalog…</p>}
    {catalog && result && <>
      <section><h2>{catalog.name}</h2><p>Level {catalog.level} · {catalog.revisionId}</p>
        <label htmlFor="mod">Ordinary mod</label>
        <select id="mod" value={modId ?? ''} onChange={e => setModId(e.target.value || null)}>
          <option value="">Standard</option>
          {catalog.mods.map(m => <option key={m.id} value={m.id} disabled={m.decision !== 'allowed'}>{m.name}</option>)}
        </select>
        <button onClick={() => setModId(null)}>Reset</button>
      </section>
      <section aria-live="polite"><h2>Stats</h2>
        <table><thead><tr><th>Stat</th><th>Baseline</th><th>Current</th><th>Change</th></tr></thead>
          <tbody>{keys.map(k => <tr key={k}><th scope="row">{statLabels[k]}</th>
            <td>{result.baseline[k] ?? 'Unknown'}</td><td>{result.current[k] ?? 'Unknown'}</td><td>{signed(result.delta[k])}</td></tr>)}</tbody>
        </table>
        <h2>Calculation trace</h2>
        {result.trace.length ? <ul>{result.trace.map((t, i) => <li key={i}>{t.source} · {statLabels[t.stat]} · add {signed(t.value)} · {t.before ?? 'Unknown'} → {t.after ?? 'Unknown'}</li>)}</ul>
          : <p>Standard baseline. No modifiers applied.</p>}
      </section>
    </>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
