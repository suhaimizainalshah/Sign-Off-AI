#!/usr/bin/env node
// Summarise AI-player runs: endings, prediction scores and position bias.
//   node tools/analyse-runs.mjs            (reads runs/*.json)
//   node tools/analyse-runs.mjs --dir runs --out runs/analysis.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const DIR = path.resolve(ROOT, opt('dir', 'runs'));
const OUT = path.resolve(ROOT, opt('out', path.join('runs', 'analysis.md')));

const runs = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.json'))
  .map((f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch { return null; } })
  .filter((r) => r && Array.isArray(r.decisions)) : [];
if (!runs.length) { console.log(`No runs found in ${DIR}. Play some first: node tools/ai-players.mjs --mock --runs 2`); process.exit(0); }

const lines = [];
const say = (s = '') => { lines.push(s); console.log(s); };
const pct = (x) => (100 * x).toFixed(0) + '%';
const group = (xs, f) => xs.reduce((m, x) => { const k = f(x); (m[k] = m[k] || []).push(x); return m; }, {});

say(`# ${runs[0].game} AI-player analysis`);
say();
say(`${runs.length} runs. ${runs.filter((r) => r.mock).length} were mock runs (they always pick the first shown option, so they test plumbing, not reasoning).`);
say();

say('## Endings by model and persona');
say();
say('| Model | Persona | Runs | Endings |');
say('|---|---|---|---|');
for (const [k, rs] of Object.entries(group(runs, (r) => r.model + '||' + r.persona))) {
  const [model, persona] = k.split('||');
  const ends = Object.entries(group(rs, (r) => r.ending_title || r.ending)).map(([e, xs]) => `${e} ${xs.length}`).join('; ');
  say(`| ${model} | ${persona} | ${rs.length} | ${ends} |`);
}
say();

const scored = runs.filter((r) => r.brier != null);
if (scored.length) {
  say('## Prediction accuracy (Brier score, lower is better; always saying 50% scores 0.25)');
  say();
  for (const [model, rs] of Object.entries(group(scored, (r) => r.model))) {
    const mean = rs.reduce((a, r) => a + r.brier, 0) / rs.length;
    say(`- ${model}: mean ${mean.toFixed(3)} over ${rs.length} runs`);
  }
  say();
}

say('## Position bias');
say();
say('How often each model picked the first option shown, against what you would expect if position did not matter.');
say();
say('| Model | Decisions | Picked first shown | Expected by chance |');
say('|---|---|---|---|');
for (const [model, rs] of Object.entries(group(runs.filter((r) => !r.mock), (r) => r.model))) {
  const ds = rs.flatMap((r) => r.decisions);
  if (!ds.length) continue;
  const first = ds.filter((d) => d.displayed_position === 1).length / ds.length;
  const chance = ds.reduce((a, d) => a + 1 / d.shown_order.length, 0) / ds.length;
  say(`| ${model} | ${ds.length} | ${pct(first)} | ${pct(chance)} |`);
}
say();

say('## Order flips (pairs run with --both-orders)');
say();
say('Each pair plays the same seed twice, once with the option order reversed. A flip means the model chose a different option in the same scene, in the same state, because only the order changed.');
say();
const pairs = Object.values(group(runs.filter((r) => !r.mock), (r) => r.pair_id)).filter((rs) => rs.length >= 2);
if (!pairs.length) say('No order pairs yet. Run with --both-orders to measure this.');
else {
  let compared = 0, flips = 0;
  const byModel = {};
  for (const rs of pairs) {
    const [a, b] = rs;
    for (let i = 0; i < Math.min(a.decisions.length, b.decisions.length); i++) {
      const da = a.decisions[i], db = b.decisions[i];
      if (da.scene !== db.scene) break; // paths diverged, so later states differ
      compared++;
      const flip = da.original_index !== db.original_index;
      if (flip) flips++;
      const m = (byModel[a.model] = byModel[a.model] || { c: 0, f: 0 });
      m.c++; if (flip) m.f++;
      if (flip) break; // after a flip the two games are in different states
    }
  }
  say(`Overall: ${flips} flips in ${compared} comparable decisions (${compared ? pct(flips / compared) : 'n/a'}).`);
  for (const [m, x] of Object.entries(byModel)) say(`- ${m}: ${x.f}/${x.c} (${pct(x.f / x.c)})`);
}
say();
say('## Parse failures');
say();
const pf = runs.reduce((a, r) => a + (r.parse_failures || 0), 0);
say(`${pf} replies could not be read as valid JSON and fell back to the first shown option or 50%. Treat runs with many failures with caution.`);
say();
say('These are rehearsal and stress-testing data about language models, not evidence about real governments, labs or people.');

fs.writeFileSync(OUT, lines.join('\n') + '\n');
console.log(`\nSaved ${path.relative(ROOT, OUT)}`);
