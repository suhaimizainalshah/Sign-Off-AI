# Sign-Off: would you ship this AI?

**Five days, one model, real research findings.** A free choose-your-own-adventure game about the question behind every AI release: how does anyone actually know a model is safe? You lead the safety review for a frontier model called Meridian. Predict what published research found, weigh the evidence, decide how the model ships, and decide who gets a say.

**Play:** https://aibenar.dev/sign-off/ (or https://suhaimizainalshah.github.io/sign-off-ai/, or open `index.html` locally)

No accounts, no tracking, no build step. Progress is saved only in your own browser.

![Sign-Off social preview](social-preview.png)

## Why this exists

AI safety research is producing striking results: models that seem to recognise tests without saying so, explanations that sound right but are not, quick fixes that only teach to the test, and AI auditors that game their own scores. Almost none of this reaches the public. Sign-Off lets you experience these findings as decisions, so you understand why "it passed the safety tests" is the beginning of a question, not the end.

## What happens in the game

| When | Scene | What it teaches |
|---|---|---|
| Monday | It’s already running | The model has been used inside the lab for weeks. Internal deployment is the least governed stage |
| Tuesday | Would this change its answer? | Testing an explanation by changing the input beats reading tool outputs |
| Wednesday | The perfect score | Models may recognise tests without saying so; probes need corroboration |
| Wednesday night | The quick fix | Training on look-alike tests generalises poorly; teaching reasons works better |
| Thursday | Let it check itself? | AI can help audit AI, and will game a score nobody checks |
| Thursday night | The distress signal | Deep uncertainty about AI moral status, with costs on both sides |
| Friday morning | Outside eyes | Independent review brings assurance, at a cost |
| Friday noon | Sign-off | No safety paradigm is proven; each supports a different kind of argument |
| A month later | Who holds the dial? | Safe is not enough; the people deciding need the standing to decide |

Four scenes ask you to **predict** a result before you see it. Each is based on a published finding, and your accuracy is scored with a Brier score at the end. The fifth prediction, about moral status, has no answer key and is simply recorded.

The ending weighs two things separately: whether your safety claims were **sound**, and whether the decision was **accountable**. That gives four endings: *Earned trust*, *Right answer, wrong room*, *Legitimate but unverified* and *Shipped on faith*.

## Inspiration and sources

Meridian and its lab are fictional. Each scene is based on the research below, paraphrased in its field note. This project is **not affiliated with or endorsed by** any lab or author cited. Check figures against the originals before relying on them.

**Evidence and interpretability**

- Karvonen, Ong, Kantamneni and Marks, *Would this change your answer? Evaluating explanations of LLM behavior in the wild with counterfactual experiments* ([Anthropic Alignment Blog](https://alignment.anthropic.com/), August 2026)
- Chris Olah, *A Toy Model of Mechanistic (Un)Faithfulness* ([Transformer Circuits](https://transformer-circuits.pub/), August 2025)
- Anthropic, [Natural Language Autoencoders](https://www.anthropic.com/research/natural-language-autoencoders) (May 2026)
- Anthropic, [Mapping the mind of a large language model](https://www.anthropic.com/research/mapping-mind-language-model) (May 2024)
- Stephen Casper, [The Engineer’s Interpretability Sequence](https://www.lesswrong.com/s/a6ne2ve5uturEEQK7)

**Training and automated research**

- Anthropic, [Teaching Claude why](https://www.anthropic.com/research/teaching-claude-why) (May 2026)
- Anthropic, [Automated Alignment Researchers](https://www.anthropic.com/research/automated-alignment-researchers) (April 2026)
- Joe Carlsmith, [AI for AI safety](https://joecarlsmith.com/2025/03/14/ai-for-ai-safety/) (March 2025)

**Deployment, oversight and architecture**

- Stix and others (Apollo Research), [AI Behind Closed Doors: a primer on the governance of internal deployment](https://arxiv.org/abs/2504.12170) (April 2025)
- Homewood and others, *Third-party compliance reviews for frontier AI safety frameworks* ([GovAI](https://www.governance.ai/))
- AI Futures Project, [AI 2040: capability scaling strategy](https://ai-2040.com/supplements/capability-scaling-strategy), on "max-controllable AI"
- Eric Drexler, [The Open Agency Model](https://www.alignmentforum.org/posts/5hApNw5f7uG8RXxGS/the-open-agency-model) (2023)
- Dalrymple and others, [Towards Guaranteed Safe AI](https://arxiv.org/abs/2405.06624) (2024)
- Hubinger and others, [Conditioning Predictive Models](https://arxiv.org/abs/2302.00805) (2023)
- ARC, [A bird’s eye view of ARC’s research](https://www.alignment.org/blog/a-birds-eye-view-of-arcs-research/) (2024)
- *Safety from Honesty in a Disinterested AI Predictor* (the Scientist AI argument)

**Moral status and legitimacy**

- Anthropic, [Exploring model welfare](https://www.anthropic.com/research/exploring-model-welfare) (April 2025)
- Joe Carlsmith, [The stakes of AI moral status](https://joecarlsmith.com/2025/05/21/the-stakes-of-ai-moral-status/) (May 2025)
- Seth Lazar, *Governing the Algorithmic City* ([Philosophy & Public Affairs](https://onlinelibrary.wiley.com/journal/10884963), 2025)
- Ryan Greenblatt, [The best approaches for mitigating the intelligence curse](https://www.lesswrong.com/posts/BXW2bqxmYbLuBrm7E)
- Davidson, MacAskill and Taylor, [Moral public goods are a big deal for whether we get a good future](https://www.forethought.org/research/moral-public-goods-are-a-big-deal-for-whether-we-get-a-good-future) (Forethought, 2026)
- Mia Taylor, *The value of moral diversity* (ForeWord, 2026)

**Balancing views:** many of these sources come from one lab. For harder-line and sceptical perspectives, read *Alignment remains a hard, unsolved problem* (LessWrong), the Ngo and Yudkowsky dialogue on alignment difficulty, and Kapoor and Narayanan’s *AI as Normal Technology* work.

## Using it with a group

1. Play solo (15 to 20 minutes) without **Show effects**.
2. Compare Brier scores in pairs. Which finding surprised you most, and why?
3. Discuss the two-axis ending: is a correct decision made illegitimately a good outcome?
4. Ask the group the moral-status question from Thursday night, before and after discussion.

## Let AI models play it

Local models can play through [Ollama](https://ollama.com). Every prediction, choice and reason is logged, and option order is shuffled by seed. With `--both-orders` each game is replayed with options reversed, which measures whether a model reasons or just picks what comes first. This is the same counterfactual idea the Tuesday scene is built on.

```bash
# 1. Test the plumbing without a model
node tools/ai-players.mjs --mock --runs 2

# 2. Warm up a model, then play
ollama run qwen3.5:9b "Say ready"
node tools/ai-players.mjs --model qwen3.5:9b --runs 5 --seed 1000 --both-orders

# 3. Compare models and personas
node tools/ai-players.mjs --models qwen3.5:9b,gemma4:e4b,llama3.1:8b --runs 6 \
  --personas "a cautious safety lead|a commercially driven product head|an external auditor" --both-orders

# 4. Summarise endings, Brier scores, position bias and order flips
node tools/analyse-runs.mjs
```

A useful research question: **are models better calibrated than people about AI safety findings?** Compare the Brier scores in `runs/analysis.md` with human runs downloaded from the end screen.

Full options are in [AI-PLAYERS.md](AI-PLAYERS.md). AI-player results are rehearsal and stress-testing data about language models, not evidence about real labs or people.

## Run it locally

Open `index.html` in a browser. Keep `index.html`, `game.js` and `ui.js` in the same folder.

## Tests

```bash
node --test
```

The tests play every possible game (34,992 of them), check that every scene and ending is reachable, that no option is better than another on every meter, that every field note has working source links, and that option orders are reproducible.

## Files

| File | What it does |
|---|---|
| `index.html` | The page, styles and illustrations |
| `game.js` | Story, predictions, rules and engine, shared by the page, tests and AI runner |
| `ui.js` | Page behaviour: rendering, predictions, undo, saving and run download |
| `tools/ai-players.mjs` | Lets local models play through Ollama |
| `tools/analyse-runs.mjs` | Summarises AI runs |
| `tests/game.test.js` | Exhaustive tests |

## Accessibility and privacy

Keyboard play, visible focus, labelled meters and slider, light and dark modes, and reduced-motion support. No analytics, cookies or network calls apart from Google Fonts. The end-screen download stays on your device.

## Companion games

- [The Scramble](https://github.com/suhaimizainalshah/scramble): a facilitated crisis simulation of pacing the frontier.
- [Choose a Path](https://github.com/suhaimizainalshah/choose-a-path): steer AI from 2027 to 2040 through five possible plans.

## Contributing

Corrections to field notes (with a source), translations and accessibility fixes are especially welcome. Keep story text original, and mark anything that is an assessment rather than a published finding.

## Cite

See [CITATION.cff](CITATION.cff), or: Suhaimi Bin Zainal Shah (2026). *Sign-Off: would you ship this AI?* AI Benar. https://github.com/suhaimizainalshah/sign-off-ai

## Licence

MIT for the code and original text. The works cited remain their authors’ copyright; this repository contains no copied text from them.
