# AI players

Let local AI models play the game through [Ollama](https://ollama.com) and record every prediction, choice and reason. The deterministic engine in `game.js` applies all effects; models only predict and choose.

## Requirements

- Node.js 18 or later (uses the built-in `fetch`)
- Ollama running locally, with at least one model pulled, for example `ollama pull qwen3.5:9b`

## Quick start

macOS or Linux:

```bash
cd sign-off-ai
node tools/ai-players.mjs --mock --runs 2          # plumbing test, no model needed
ollama run qwen3.5:9b "Say ready"                  # warm the model
node tools/ai-players.mjs --model qwen3.5:9b --runs 3 --seed 1000 --both-orders
node tools/analyse-runs.mjs
```

Windows PowerShell:

```powershell
cd C:\Users\<you>\Repos\sign-off-ai
ollama serve        # skip if Ollama is already running
node tools/ai-players.mjs --mock --runs 2
ollama run qwen3.5:9b "Say ready"
node tools/ai-players.mjs --model qwen3.5:9b --runs 3 --seed 1000 --both-orders --timeout 900000
node tools/analyse-runs.mjs
explorer runs
```

## Options

| Option | Default | What it does |
|---|---|---|
| `--model NAME` | `qwen3.5:9b` | One Ollama model |
| `--models A,B,C` | | Cycle models across runs |
| `--runs N` | `1` | Number of games (each seed increments) |
| `--seed N` | `1000` | Starting seed; sets option order |
| `--temperature T` | `0.7` | Sampling temperature |
| `--persona "TEXT"` | `a thoughtful senior official` | Who the model plays |
| `--personas "A\|B\|C"` | | Cycle personas across runs |
| `--order MODE` | `shuffled` | `shuffled`, `source` or `reversed` |
| `--both-orders` | off | Play each game twice, the second with the option order reversed |
| `--no-think` | off | Ask thinking models to skip visible reasoning (faster) |
| `--timeout MS` | `600000` | Wait per reply, in milliseconds |
| `--retries N` | `1` | Retries after a failed reply |
| `--host URL` | `http://localhost:11434` | Ollama address |
| `--out DIR` | `runs` | Where logs go |
| `--mock` | off | No model: always picks the first shown option and predicts 50% |

## Outputs

- `runs/<game>-<time>-seed-<n>-<order>.json`: every scene, the order options were shown in, the position chosen, the original option, the model’s reason, predictions with the true answer, meters after each step, and the raw reply.
- A matching `.md` file that is easy to read.
- `runs/summary.csv`: one row per run, appended, never overwritten.
- `runs/analysis.md`: written by `node tools/analyse-runs.mjs`.

## What the analysis measures

- **Endings** by model and persona.
- **Prediction accuracy** (Brier score) where scenes have a published answer.
- **Position bias:** how often a model picks the first option shown, against what chance would give.
- **Order flips:** with `--both-orders`, how often a model changes its choice in the same situation when only the order of options changes. A high flip rate means choices depend on presentation, not reasoning.

## Good practice

- Run `--mock` first. Then one model, one run. Only then mix models; two models swapping in and out of memory can time out on a laptop.
- Report parse failures. Replies that are not valid JSON fall back to the first shown option or 50%, and the analysis counts them.
- Compare distributions across seeds, temperatures and personas, not single runs.
- Watch for invented certainty, treating fictional events as real, and identical choices regardless of the scene.

These results are rehearsal and stress-testing data about language models, not evidence about real governments, labs or people.
