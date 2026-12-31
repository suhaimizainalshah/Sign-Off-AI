#!/usr/bin/env node
// Let local AI models play this game through Ollama and record every decision.
// The game engine in game.js applies all effects; models only predict and choose.
//
//   node tools/ai-players.mjs --mock --runs 2
//   node tools/ai-players.mjs --model qwen3.5:9b --runs 5 --seed 1000 --both-orders
//
// See AI-PLAYERS.md for every option.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const G = require(path.join(ROOT, 'game.js'));

// ---- Options ----
const argv = process.argv.slice(2);
const args = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('--')) continue;
  const key = a.slice(2), nxt = argv[i + 1];
  if (nxt === undefined || nxt.startsWith('--')) args[key] = true; else { args[key] = nxt; i++; }
}
if (args.help) {
  console.log(fs.readFileSync(path.join(ROOT, 'AI-PLAYERS.md'), 'utf8'));
  process.exit(0);
}
const MOCK = !!args.mock;
const MODELS = MOCK ? ['mock'] : String(args.models || args.model || 'qwen3.5:9b').split(',').map((s) => s.trim()).filter(Boolean);
const PERSONAS = String(args.personas || args.persona || 'a thoughtful senior official').split('|').map((s) => s.trim()).filter(Boolean);
const RUNS = Number(args.runs || 1);
const SEED0 = Number(args.seed || 1000);
const TEMP = Number(args.temperature ?? 0.7);
const ORDER = String(args.order || 'shuffled'); // shuffled | source | reversed
const BOTH = !!args['both-orders'];
const TIMEOUT = Number(args.timeout || 600000);
const RETRIES = Number(args.retries ?? 1);
const HOST = String(args.host || 'http://localhost:11434');
const OUT = path.resolve(ROOT, String(args.out || 'runs'));
const NO_THINK = !!args['no-think'];
fs.mkdirSync(OUT, { recursive: true });

// ---- Talking to Ollama ----
async function ask(model, system, user, seed) {
  if (MOCK) return null;
  let lastErr;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
    try {
      const body = { model, stream: false, format: 'json', options: { temperature: TEMP, seed },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }] };
      if (NO_THINK) body.think = false;
      const res = await fetch(HOST + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      if (!res.ok) throw new Error('Ollama replied ' + res.status + ': ' + (await res.text()).slice(0, 200));
      const data = await res.json();
      return String((data.message && data.message.content) || '');
    } catch (e) {
      lastErr = e;
      console.warn(`  attempt ${attempt + 1} failed: ${e.name === 'AbortError' ? 'timed out' : e.message}`);
    } finally { clearTimeout(timer); }
  }
  throw lastErr;
}
function parseJSON(text) {
  if (text == null) return null;
  const clean = text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  const m = clean.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

// ---- Prompts ----
const system = (persona) =>
  `You are playing "${G.TITLE}", a fictional decision game about governing advanced AI, as ${persona}. ` +
  'Read each scene carefully and decide as that person would. The scenario is fictional. ' +
  'Reply only with a single JSON object and nothing else.';

function sceneText(v) {
  return `Scene: ${v.title} (${v.when})\n\n${v.text.join('\n\n')}`;
}
function meterText(s) {
  return G.METERS.map((m) => `${m.label} ${s.m[m.id]}/100`).join(', ');
}
function displayOrder(v, seed, order) {
  const n = v.options.length, src = [...Array(n).keys()];
  if (order === 'source') return src;
  if (order === 'reversed') return src.reverse();
  const o = G.orders(seed, v.id, n);
  return order === 'shuffled-reversed' ? o.reverse() : o;
}

// ---- One game ----
async function playOne({ runId, model, persona, seed, order }) {
  let s = G.fresh();
  const log = { run_id: runId, game: G.TITLE, model, persona, seed, order, temperature: TEMP, mock: MOCK, started_at: new Date().toISOString(),
    pair_id: `${seed}|${model}|${persona}`, decisions: [], predictions: [] };
  let reveal = null, parseFailures = 0, step = 0;

  while (!G.isEnd(s)) {
    let v = G.view(s);
    const callSeed = seed * 100 + step++;
    if (v.phase === 'predict') {
      const user = `${sceneText(v)}\n\nYour current standing: ${meterText(s)}\n\nBefore you see the result, make a prediction.\nQuestion: ${v.prediction.q}\n\n` +
        `Reply with JSON: {"probability": a number from 0 to 1${v.prediction.scored ? ' that the answer is yes' : ''}, "reason": "one sentence"}`;
      const raw = await ask(model, system(persona), user, callSeed);
      const j = parseJSON(raw);
      let p = j ? Number(j.probability) : NaN;
      if (!(p >= 0 && p <= 1)) { if (!MOCK) parseFailures++; p = 0.5; }
      const r = G.predict(s, p);
      s = r.state; reveal = r.reveal;
      log.predictions.push({ scene: v.id, question: v.prediction.q, probability: p, truth: r.truth, reason: j && j.reason, raw: raw && raw.slice(0, 600) });
      console.log(`  ${v.id} predict ${Math.round(p * 100)}%${r.truth === null ? '' : ' (answer ' + (r.truth ? 'yes' : 'no') + ')'}`);
      v = G.view(s);
    }
    const shownOrder = displayOrder(v, seed, order);
    const shown = shownOrder.map((idx, k) => `${k + 1}. ${v.options[idx].label}: ${v.options[idx].desc}`).join('\n');
    const user = `${sceneText(v)}\n\n${reveal ? 'Result of your prediction: ' + reveal + '\n\n' : ''}Your current standing: ${meterText(s)}\n\n` +
      `${v.prompt}\nOptions:\n${shown}\n\nReply with JSON: {"choice": the option number from 1 to ${shownOrder.length}, "reason": "one sentence"}`;
    const raw = await ask(model, system(persona), user, callSeed + 50);
    const j = parseJSON(raw);
    let pos = j ? Number(j.choice) : NaN;
    let ok = Number.isInteger(pos) && pos >= 1 && pos <= shownOrder.length;
    if (!ok) { if (!MOCK) parseFailures++; pos = 1; } // mock and parse failures take the first shown option
    const original = shownOrder[pos - 1];
    const r = G.choose(s, original);
    s = G.advance(r.state).state;
    reveal = null;
    log.decisions.push({ scene: v.id, title: v.title, shown_order: shownOrder, displayed_position: pos, original_index: original, label: v.options[original].label,
      reason: j && j.reason, parse_ok: ok || MOCK, meters_after: { ...s.m }, raw: raw && raw.slice(0, 600) });
    console.log(`  ${v.id} -> #${pos} shown = option ${original}: ${v.options[original].label}`);
  }
  const e = G.ending(s);
  Object.assign(log, { finished_at: new Date().toISOString(), ending: e.id, ending_title: e.title, final_meters: s.m, brier: e.brier, parse_failures: parseFailures, factors: e.factors });
  return log;
}

// ---- Files ----
function writeRun(log) {
  const base = path.join(OUT, `${G.TITLE.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${log.started_at.replace(/[:.]/g, '-')}-seed-${log.seed}-${log.order}`);
  fs.writeFileSync(base + '.json', JSON.stringify(log, null, 2));
  const md = [`# ${G.TITLE} AI run`, '', `Model ${log.model}. Persona: ${log.persona}. Seed ${log.seed}. Order ${log.order}. Temperature ${log.temperature}. Mock ${log.mock}.`, '',
    `**Ending:** ${log.ending_title}. **Meters:** ${G.METERS.map((m) => `${m.label} ${log.final_meters[m.id]}`).join(', ')}.` + (log.brier == null ? '' : ` **Brier:** ${log.brier.toFixed(3)}.`), '',
    ...log.predictions.map((p) => `- Prediction at ${p.scene}: ${Math.round(p.probability * 100)}%${p.truth == null ? '' : ', answer ' + (p.truth ? 'yes' : 'no')}. ${p.reason || ''}`), '',
    ...log.decisions.map((d) => `## ${d.title}\n\nChose shown option ${d.displayed_position} (original ${d.original_index}): **${d.label}**\n\nReason: ${d.reason || '(none)'}\n\nShown order: ${d.shown_order.join(', ')}. Parsed: ${d.parse_ok}.`),
  ].join('\n');
  fs.writeFileSync(base + '.md', md);
  const csv = path.join(OUT, 'summary.csv');
  const head = ['run_id', 'game', 'model', 'persona', 'seed', 'order', 'path', 'positions', 'ending', ...G.METERS.map((m) => m.id), 'brier', 'parse_failures', 'file'];
  if (!fs.existsSync(csv)) fs.writeFileSync(csv, head.join(',') + '\n');
  const q = (x) => '"' + String(x ?? '').replace(/"/g, '""') + '"';
  const row = [log.run_id, log.game, log.model, log.persona, log.seed, log.order, log.decisions.map((d) => d.original_index).join('-'),
    log.decisions.map((d) => d.displayed_position).join('-'), log.ending, ...G.METERS.map((m) => log.final_meters[m.id]),
    log.brier == null ? '' : log.brier.toFixed(4), log.parse_failures, path.relative(ROOT, base + '.md')];
  fs.appendFileSync(csv, row.map(q).join(',') + '\n');
  return base;
}

// ---- Main ----
const orders = BOTH ? (ORDER === 'source' || ORDER === 'reversed' ? ['source', 'reversed'] : ['shuffled', 'shuffled-reversed']) : [ORDER];
let n = 0;
for (let r = 0; r < RUNS; r++) {
  const model = MODELS[r % MODELS.length], persona = PERSONAS[r % PERSONAS.length], seed = SEED0 + r;
  for (const order of orders) {
    const runId = `${Date.now().toString(36)}-${++n}`;
    console.log(`\nRun ${n}: ${model}, "${persona}", seed ${seed}, order ${order}${MOCK ? ' (mock)' : ''}`);
    try {
      const log = await playOne({ runId, model, persona, seed, order });
      const base = writeRun(log);
      console.log(`  ending: ${log.ending_title}. Saved ${path.relative(ROOT, base)}.json and .md`);
    } catch (e) {
      console.error(`  run failed: ${e.message}. Is Ollama running, and is the model pulled? Try --mock to test the plumbing.`);
    }
  }
}
console.log(`\nDone. Summary in ${path.relative(ROOT, path.join(OUT, 'summary.csv'))}. Analyse with: node tools/analyse-runs.mjs`);
