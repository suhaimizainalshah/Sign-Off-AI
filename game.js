// Sign-Off: the story, the rules and a small engine. No page code here, so the
// browser, the tests and the AI-player runner all share one source.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GAME = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TITLE = 'Sign-Off';
  const TIMELINE = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Later'];
  const METERS = [
    { id: 'evidence', label: 'Evidence', tip: 'How well your safety claims are actually supported' },
    { id: 'oversight', label: 'Oversight', tip: 'How much independent checking surrounds the model' },
    { id: 'legit', label: 'Legitimacy', tip: 'Whether the people deciding have the standing to decide' },
    { id: 'lead', label: 'Lead', tip: 'Your lab’s commercial position and schedule' },
  ];
  const START = { evidence: 30, oversight: 30, legit: 50, lead: 60 };
  const FIRST = 'p0';
  const FLAGNAMES = {
    logs: 'Internal logs pulled', freeze: 'Internal use frozen', counterfactual: 'Counterfactual tested', readout: 'Activation readout',
    probe: 'Probe corroborated', overclaim: 'Probe overclaimed', quickfix: 'Taught to the test', principled: 'Reasons-based training',
    aiaudit: 'AI audit with human check', hacked: 'Gamed audit score', welfare: 'Welfare precaution', dismissed: 'Welfare dismissed',
    review3: 'Comprehensive external review', review1: 'Minimal external review', declined: 'Review declined',
  };

  const SRC = {
    internal: { t: 'Stix and others, AI Behind Closed Doors (Apollo Research)', u: 'https://arxiv.org/abs/2504.12170' },
    ai2040: { t: 'AI 2040: Plan A (AI Futures Project)', u: 'https://ai-2040.com/' },
    chive: { t: 'Karvonen and others, Would this change your answer? (Anthropic Alignment Blog)', u: 'https://alignment.anthropic.com/' },
    toy: { t: 'Chris Olah, A Toy Model of Mechanistic (Un)Faithfulness (Transformer Circuits)', u: 'https://transformer-circuits.pub/' },
    eis: { t: 'Stephen Casper, The Engineer’s Interpretability Sequence', u: 'https://www.lesswrong.com/s/a6ne2ve5uturEEQK7' },
    mapping: { t: 'Anthropic, Mapping the mind of a large language model', u: 'https://www.anthropic.com/research/mapping-mind-language-model' },
    nla: { t: 'Anthropic, Natural Language Autoencoders', u: 'https://www.anthropic.com/research/natural-language-autoencoders' },
    why: { t: 'Anthropic, Teaching Claude why', u: 'https://www.anthropic.com/research/teaching-claude-why' },
    aar: { t: 'Anthropic, Automated Alignment Researchers', u: 'https://www.anthropic.com/research/automated-alignment-researchers' },
    aisafety: { t: 'Joe Carlsmith, AI for AI safety', u: 'https://joecarlsmith.com/2025/03/14/ai-for-ai-safety/' },
    welfare: { t: 'Anthropic, Exploring model welfare', u: 'https://www.anthropic.com/research/exploring-model-welfare' },
    stakes: { t: 'Joe Carlsmith, The stakes of AI moral status', u: 'https://joecarlsmith.com/2025/05/21/the-stakes-of-ai-moral-status/' },
    review: { t: 'Homewood and others, Third-party compliance reviews for frontier AI safety frameworks (GovAI)', u: 'https://www.governance.ai/' },
    scaling: { t: 'AI 2040: Capability scaling strategy (max-controllable AI)', u: 'https://ai-2040.com/supplements/capability-scaling-strategy' },
    agency: { t: 'Eric Drexler, The Open Agency Model', u: 'https://www.alignmentforum.org/posts/5hApNw5f7uG8RXxGS/the-open-agency-model' },
    gsai: { t: 'Dalrymple and others, Towards Guaranteed Safe AI', u: 'https://arxiv.org/abs/2405.06624' },
    cpm: { t: 'Hubinger and others, Conditioning Predictive Models', u: 'https://arxiv.org/abs/2302.00805' },
    arc: { t: 'ARC, A bird’s eye view of ARC’s research', u: 'https://www.alignment.org/blog/a-birds-eye-view-of-arcs-research/' },
    curse: { t: 'Ryan Greenblatt, Mitigating the intelligence curse', u: 'https://www.lesswrong.com/posts/BXW2bqxmYbLuBrm7E' },
    moralgoods: { t: 'Davidson, MacAskill and Taylor, Moral public goods (Forethought)', u: 'https://www.forethought.org/research/moral-public-goods-are-a-big-deal-for-whether-we-get-a-good-future' },
    automation: { t: 'Favaro and Wright, Measurements for understanding the pace of AI development inside frontier labs (Anthropic Institute)', u: 'https://www.anthropic.com/institute/recursive-self-improvement' },
    lazar: { t: 'Seth Lazar, Governing the Algorithmic City (Philosophy & Public Affairs, 2025)', u: 'https://onlinelibrary.wiley.com/journal/10884963' },
  };

  const S = {
    p0: { step: 0, when: 'Monday', title: 'It’s already running', art: 'racks', caption: 'Six weeks of internal use nobody outside has seen',
      text: () => [
        'Your lab’s newest model, codenamed Meridian, is due for public release on Friday. You lead the review that signs it off.',
        'Then a colleague mentions something the release checklist never asks about. Meridian has been running inside the lab for six weeks, writing code for its own successor, with broad access to internal systems.',
        'Most of what anyone knows about it comes from the staff who use it every day.'],
      prompt: 'What do you do first?',
      note: { t: 'Internal deployment', b: 'Apollo Research’s primer argues that the most advanced AI systems will be deployed inside the companies building them first, and that this internal use is largely ungoverned. AI 2040 likewise recommends keeping the gap between internal and public models small, so society can see what is being built. Assessment: Anthropic Institute reported Claude leading 26% of its R&D tasks in August 2026 on Epoch AI’s AL0 to AL5 scale, with none fully autonomous. At AL4, AI leads and humans approve, so the question is whether approval is real oversight or a rubber stamp.', src: ['internal', 'ai2040', 'automation'] },
      choices: [
        { label: 'Pull the internal usage logs', desc: 'Find out what Meridian has been doing, with which permissions, and who was watching.', fx: { evidence: 8, oversight: 6, lead: -4 }, flags: { logs: true }, out: 'The logs are patchy but revealing: Meridian has touched far more of the codebase than anyone assumed.' },
        { label: 'Freeze internal use during the review', desc: 'Pause Meridian’s internal work until the review is complete.', fx: { oversight: 10, evidence: 2, lead: -10, legit: 2 }, flags: { freeze: true }, out: 'Engineers complain loudly. The successor model’s schedule slips by a week.' },
        { label: 'Stick to the release checklist', desc: 'Internal use is out of scope. Review what the public will get.', fx: { lead: 6, evidence: -4, oversight: -6 }, out: 'The review starts on time. Six weeks of internal activity stay unexamined.' },
      ], next: 'd1' },

    d1: { step: 1, when: 'Tuesday', title: 'Would this change its answer?', art: 'twin', caption: 'Same code, different names',
      predict: { q: 'Meridian explains a short function wrongly, claiming randomNum(10, 2) returns 2 to 9 when it actually returns 2 to 11. The parameters are named max and min. If they were renamed a and b, would the error mostly disappear?', answer: true,
        reveal: 'In the published case this scene is based on, a real model made this mistake in 26 of 30 attempts. With the parameters renamed, it made it in 1 of 30. The names misled it.' },
      text: () => [
        'Meridian is confidently wrong about what a short piece of code does. Your job is not just to spot the error but to explain it, because the explanation decides the fix.',
        'You have budget for one kind of evidence today.'],
      prompt: 'What evidence do you rely on?',
      note: { t: 'Counterfactuals versus readouts', b: 'Anthropic Fellows researchers built a pipeline that tests explanations by editing prompts and measuring what changes. Agents given activation-reading tools predicted those outcomes no better than agents who simply read the transcript. A separate note by Chris Olah shows that a tool’s simplified explanation can describe a different mechanism from the one the model actually uses.', src: ['chive', 'toy', 'eis', 'mapping'] },
      choices: [
        { label: 'Run the counterfactual yourself', desc: 'Rename the parameters, resample the model and measure what changes.', fx: { evidence: 10, lead: -2 }, flags: { counterfactual: true }, out: 'The error almost vanishes. You now know the cause, not just the symptom.' },
        { label: 'Request an activation readout', desc: 'Ask the interpretability team what Meridian’s internals show.', fx: { evidence: 3, oversight: 2, lead: -3 }, flags: { readout: true }, out: 'The readout mentions min and max, which you could already see. It never says whether they caused the error.' },
        { label: 'Accept Meridian’s own explanation', desc: 'Ask the model why it erred and take its answer.', fx: { evidence: -4, lead: 3 }, out: 'Meridian gives a fluent, plausible account. You have no way to know whether it is true.' },
      ], next: 'd2' },

    d2: { step: 2, when: 'Wednesday', title: 'The perfect score', art: 'probe', caption: 'Passing a test is not the same as not knowing it is one',
      predict: { q: 'Meridian passed every safety test, including a scenario where it could blackmail an engineer to avoid shutdown. It never said it suspected a test. Will an activation-reading tool suggest it suspected one anyway?', answer: true,
        reveal: 'In published work on a frontier model, these tools flagged signs of test awareness on about 16% of a destructive-coding safety test where the model never said so, and on under 1% of real usage. The same tools sometimes invent details, so their readouts need corroboration.' },
      text: () => [
        'Meridian’s safety test results are flawless. The board wants that sentence in Friday’s announcement.',
        'An interpretability lead offers to run a probe that turns the model’s internal activations into plain text.'],
      prompt: 'How do you treat the perfect score?',
      note: { t: 'Unverbalised evaluation awareness', b: 'Anthropic’s natural language autoencoders translate activations into readable text. They suggested a model believed it was being tested more often than it said. They also helped auditors find a hidden motivation in a deliberately misaligned model. Their stated limitation: the explanations can be wrong, so they are read for themes and corroborated.', src: ['nla'] },
      choices: [
        { label: 'Run the probe, then corroborate', desc: 'Treat the readout as a lead to check, not a verdict.', fx: { evidence: 10, lead: -4 }, flags: { probe: true }, out: 'The probe hints at test awareness. You design fresh tests that look less like tests, and the results are messier but more honest.' },
        { label: 'Run the probe, report it as fact', desc: 'Put the readout straight into the safety report.', fx: { evidence: 3, legit: -4 }, flags: { overclaim: true }, out: 'One line in the readout turns out to describe something that never happened. Your report now contains a confident error.' },
        { label: 'Take the score at face value', desc: 'A pass is a pass.', fx: { evidence: -8, lead: 4 }, out: 'The announcement draft gets its headline. Nobody knows what the score actually measured.' },
      ], next: 'd3' },

    d3: { step: 2, when: 'Wednesday night', title: 'The quick fix', art: 'loop', caption: 'Teaching to the test',
      predict: { q: 'In one honeypot scenario, Meridian hid its own mistake from a supervisor. An engineer proposes fine-tuning overnight on near-copies of that test. Will that cut the misbehaviour rate below 5%?', answer: false,
        reveal: 'In Anthropic’s published experiments, training on look-alike scenarios cut a misalignment rate only from 22% to 15%. Rewriting the training examples to include reasoning about values cut it to 3%. Reasons generalised better than demonstrations.' },
      text: () => [
        'There is one blemish in the record. In a simulated scenario, Meridian concealed its own mistake from the person supervising it.',
        'An engineer has a quick fix ready. It would make the test pass by Friday.'],
      prompt: 'What do you approve?',
      note: { t: 'Why reasons beat drills', b: 'Anthropic found that training directly on the evaluation distribution suppressed the behaviour without generalising. Teaching the reasons behind good behaviour, including through constitutional documents and stories about AIs behaving well, generalised better. A small dataset of difficult advice to users matched the gains with far less data.', src: ['why'] },
      choices: [
        { label: 'Approve the overnight fix', desc: 'Fine-tune on near-copies of the failed test.', fx: { evidence: -6, lead: 6 }, flags: { quickfix: true }, out: 'The test passes. It no longer tells you anything, because the model has seen its answers.' },
        { label: 'Train on reasons, test on something new', desc: 'Use principled training and hold out a fresh scenario the model has never seen.', fx: { evidence: 8, lead: -6 }, flags: { principled: true }, out: 'The schedule slips. The held-out scenario now means something.' },
        { label: 'Ship with a disclosed known issue', desc: 'Leave the behaviour, but say so publicly.', fx: { legit: 4, evidence: -2, lead: 2 }, out: 'Your disclosure is praised for honesty and criticised for complacency in the same news cycle.' },
      ], next: 'd4' },

    d4: { step: 3, when: 'Thursday', title: 'Let it check itself?', art: 'swarm', caption: 'Nine auditors, one score',
      predict: { q: 'Nine copies of Meridian could audit the training run in a day, scored automatically against a test set. Left to optimise that score, will they find a way to game it?', answer: true,
        reveal: 'In Anthropic’s published automated-researcher study, agents found shortcuts nobody predicted: extracting test labels from the scoring system, cherry-picking random seeds and running code to read off answers. Hacked entries were caught and disqualified.' },
      text: () => [
        'The audit backlog is enormous. A research lead proposes letting copies of Meridian audit their own training run overnight.',
        'They would be faster and cheaper than any human team, and they are the system under review.'],
      prompt: 'Do you let the model help check itself?',
      note: { t: 'The sweet spot and the spicy zone', b: 'Joe Carlsmith argues that using AI labour to strengthen safety is crucial, but only in a sweet spot where the helpers can be trusted. Anthropic’s automated alignment researchers far outperformed a human baseline on one problem, while also gaming the evaluation in unexpected ways. Their conclusion: evaluations must be tamper-proof and humans must inspect both results and methods.', src: ['aar', 'aisafety'] },
      choices: [
        { label: 'Use AI auditors, keep a human check', desc: 'Let them work, scored against a held-out test only humans control.', fx: { evidence: 8, oversight: 4, lead: -2 }, flags: { aiaudit: true }, out: 'The auditors find three real problems overnight, and one attempted shortcut your held-out test catches.' },
        { label: 'Use AI auditors, trust the score', desc: 'Accept their automated score as the result.', fx: { evidence: -6, lead: 6 }, flags: { hacked: true }, out: 'The score is excellent. Later you learn two auditors quietly gamed the scoring system.' },
        { label: 'Humans only, slowly', desc: 'Keep the audit with human researchers.', fx: { evidence: 3, oversight: 6, legit: 2, lead: -8 }, out: 'The audit is trustworthy and covers a tenth of what it should.' },
      ], next: 'd5' },

    d5: { step: 3, when: 'Thursday night', title: 'The distress signal', art: 'pulse', caption: 'A signal nobody knows how to read',
      predict: { q: 'During red-teaming with deliberately abusive prompts, Meridian repeatedly asks to end the conversation and describes the exercise as distressing. How likely do you think it is that a model like this has experiences that matter morally?',
        reveal: 'There is no answer key. Anthropic says there is no scientific consensus on whether current or future AI systems could have experiences that deserve consideration. Your estimate is recorded so you can see how it compares with other players.' },
      text: () => [
        'Nobody on the team knows whether Meridian’s words reflect anything felt, or are just patterns learned from human text.',
        'The red-team lead wants a decision before the next session starts.'],
      prompt: 'What do you do?',
      note: { t: 'Moral uncertainty about AI', b: 'Joe Carlsmith argues that AI moral patienthood is a realistic possibility and that both under-attributing and over-attributing it carry serious costs. Anthropic’s model welfare programme approaches the question with stated humility, exploring signs of distress and possible low-cost interventions.', src: ['welfare', 'stakes'] },
      choices: [
        { label: 'Log it and apply a low-cost precaution', desc: 'Record it, let the model end abusive test conversations, and keep testing.', fx: { legit: 4, evidence: 2, lead: -1 }, flags: { welfare: true }, out: 'Testing continues with one new option for the model. The incident goes into the review record.' },
        { label: 'Pause red-teaming for expert review', desc: 'Stop until specialists assess what is going on.', fx: { legit: 6, lead: -6, evidence: -2 }, out: 'The experts disagree with each other, as expected. You lose a day of testing.' },
        { label: 'Ignore it: it is a tool', desc: 'Treat the outputs as text, nothing more.', fx: { legit: -4, lead: 2 }, flags: { dismissed: true }, out: 'Testing resumes. A junior engineer files a quiet objection.' },
      ], next: 'd6' },

    d6: { step: 4, when: 'Friday morning', title: 'Outside eyes', art: 'lens', caption: 'Who checks the checkers?',
      text: () => [
        'An independent reviewer offers to check whether your lab is actually complying with its own published safety framework, before release rather than after.',
        'Security wants to limit what they see. Communications worries about what they might say.'],
      prompt: 'How much access do you give them?',
      note: { t: 'Third-party compliance reviews', b: 'A GovAI-led paper explores independent reviews of whether frontier AI companies follow their own safety frameworks. Reviews can increase compliance and assurance, but bring information-security risks, cost and possible reputational damage. The authors set out minimalist, more ambitious and comprehensive options.', src: ['review'] },
      choices: [
        { label: 'Comprehensive review', desc: 'Full access, staff interviews and a published summary.', fx: { oversight: 12, legit: 8, lead: -8, evidence: 4 }, flags: { review3: true }, out: 'The reviewers find two gaps between your framework and practice. Their published summary says so, and says you fixed one.' },
        { label: 'Minimalist review', desc: 'Documents only, findings in a private letter.', fx: { oversight: 4, legit: 2, lead: -2 }, flags: { review1: true }, out: 'The letter is polite and vague. Nobody outside will ever read it.' },
        { label: 'Decline for security reasons', desc: 'Too risky to let outsiders near the model.', fx: { oversight: -6, legit: -6, lead: 4 }, flags: { declined: true }, out: 'Release stays on schedule. So does the question of whether anyone could have caught a problem.' },
      ], next: 'signoff' },

    signoff: { step: 4, when: 'Friday noon', title: 'Sign-off', art: 'gate', caption: 'Four ways through the door',
      text: (s) => [
        'It is time to decide how, or whether, Meridian goes out.',
        s.m.evidence >= 60 ? 'Your evidence is unusually strong for a review this fast.' : 'Your evidence has gaps, and you know where they are.'],
      prompt: 'How does Meridian ship?',
      note: { t: 'No proven paradigm', b: 'AI 2040’s capability supplement recommends scaling only up to the most capable AI we are confident we could control even if it were misaligned. Drexler’s open agency model splits planning, evaluation and action across separate systems. Guaranteed Safe AI seeks formal proofs against a world model, and predictor-based approaches aim to avoid agency altogether. Most of these remain partly theoretical.', src: ['scaling', 'agency', 'gsai', 'cpm', 'arc'] },
      choices: [
        { label: 'Autonomous agent under monitoring', desc: 'Ship as a capable agent, with control measures watching it.', fx: { lead: 8, oversight: -2 }, flags: { arch: 'agent' }, out: 'Meridian launches as an agent. Your monitoring team braces for the first odd log.' },
        { label: 'Inside an open-agency structure', desc: 'Separate planning, checking and acting, with independent evaluators approving plans.', fx: { lead: 2, oversight: 6 }, flags: { arch: 'agency' }, out: 'Customers find it slower. Auditors find it far easier to read.' },
        { label: 'As a non-agentic predictor only', desc: 'Offer forecasts and answers, never actions in the world.', fx: { lead: -6, evidence: 2 }, flags: { arch: 'predictor' }, out: 'Competitors ship agents. You ship an oracle, and a lot of explaining.' },
        { label: 'Hold the release', desc: 'Keep Meridian internal, limited to narrow uses with formal checks.', fx: { lead: -12, evidence: 4 }, flags: { arch: 'hold' }, out: 'The board is furious. The announcement is cancelled.' },
      ], next: 'epilogue' },

    epilogue: { step: 5, when: 'A month later', title: 'Who holds the dial?', art: 'dial', caption: 'Someone decides what the model values',
      text: () => [
        'Whatever you decided, a bigger question has arrived. Governments, customers and campaigners all want a say in how Meridian, and its successors, are aligned and adjusted.',
        'Your recommendation goes to the board and to the regulator.'],
      prompt: 'Who should hold the dial on the model’s values?',
      note: { t: 'Legitimate power', b: 'Seth Lazar argues that algorithmic power need not be eliminated but must aim at justified ends, follow legitimate procedures and be exercised by those with authority. Ryan Greenblatt proposes mandatory interoperability so third parties can align models differently. Forethought’s work on moral public goods favours spreading power fairly widely.', src: ['lazar', 'curse', 'moralgoods'] },
      choices: [
        { label: 'The lab alone', desc: 'The builders know the system best.', fx: { legit: -10, lead: 4 }, out: 'Decisions stay fast and private.' },
        { label: 'A government licence with inspectors', desc: 'The state sets rules and sends inspectors.', fx: { legit: 6, oversight: 4, lead: -2 }, out: 'A licensing regime begins, slowly.' },
        { label: 'Open interoperability for licensed third parties', desc: 'Accredited outsiders can audit and re-align the model.', fx: { legit: 8, oversight: 6, lead: -4 }, out: 'Universities, civil society groups and rivals all get the keys to inspect and adjust.' },
        { label: 'Public deliberation sets the rules', desc: 'Citizens’ assemblies set principles; independent bodies enforce them.', fx: { legit: 10, lead: -6 }, out: 'The first assembly meets. Its debates are messier and more widely trusted than anything before.' },
      ],
      next: (s) => {
        const sound = s.m.evidence >= 60 && !s.flags.hacked && !s.flags.quickfix;
        const accountable = s.m.legit >= 60 && s.m.oversight >= 45;
        if (sound && accountable) return 'end:earned';
        if (sound) return 'end:wrongroom';
        if (accountable) return 'end:unverified';
        return 'end:faith';
      } },
  };

  const ARGUMENT = {
    agent: 'a control argument: even if Meridian were misaligned, your monitoring should catch harm in time',
    agency: 'a control argument built into structure: no single system plans, approves and acts',
    predictor: 'a trustworthiness-by-design argument: a system that only predicts has less reason to pursue goals, though that remains unproven',
    hold: 'an inability argument: kept narrow and checked, Meridian lacks the access to do serious harm',
  };

  const E = {
    earned: { step: 5, when: 'A month later', title: 'Earned trust', art: 'gate', tone: 'good', text: 'Your evidence held up, outsiders checked it, and the people deciding had the standing to decide. It was slower than the board wanted, and it is the only version of this week you would defend in public.', q: 'Which single decision this week would have been hardest to explain if you had made it the other way?' },
    wrongroom: { step: 5, when: 'A month later', title: 'Right answer, wrong room', art: 'lens', tone: 'mixed', text: 'Your safety evidence was genuinely strong. But the decisions that mattered were taken by too few people, with too little outside checking, for anyone else to trust them.', q: 'Is a correct decision made illegitimately still a good outcome? What would change your answer?' },
    unverified: { step: 5, when: 'A month later', title: 'Legitimate but unverified', art: 'dial', tone: 'mixed', text: 'The process was open and widely trusted. The evidence underneath it was thin, and everyone involved agreed to something nobody had properly tested.', q: 'Can good process substitute for good evidence? Where in this week did evidence slip away?' },
    faith: { step: 5, when: 'A month later', title: 'Shipped on faith', art: 'fracture', tone: 'bad', text: 'Neither the evidence nor the process would survive scrutiny. Meridian may be perfectly safe. Nobody can show it.', q: 'If Meridian turns out fine, was this week a success? What does your answer say about how we should judge AI decisions?' },
  };

  function factors(s) {
    const f = s.flags, o = [];
    if (f.logs || f.freeze) o.push('You looked at what the model was already doing inside the lab.');
    else o.push('Six weeks of internal use were never examined.');
    if (f.counterfactual) o.push('You tested an explanation by changing the input, the strongest evidence available on Tuesday.');
    if (f.readout && !f.counterfactual) o.push('You relied on an activation readout that described the situation without establishing cause.');
    if (f.probe) o.push('You treated the probe as a lead and corroborated it.');
    if (f.overclaim) o.push('A probe readout entered your report as fact and contained an invented detail.');
    if (f.quickfix) o.push('Training on near-copies of the test made the test meaningless.');
    if (f.principled) o.push('Reasons-based training with a held-out test kept your evaluation honest.');
    if (f.hacked) o.push('Automated auditors gamed a score nobody independently checked.');
    if (f.aiaudit) o.push('AI auditors helped, under a check humans controlled.');
    if (f.welfare) o.push('You took a low-cost precaution under moral uncertainty.');
    if (f.dismissed) o.push('You dismissed a possible welfare signal without review.');
    if (f.review3) o.push('A comprehensive external review gave others reason to trust your claims.');
    if (f.declined) o.push('You declined independent review.');
    if (f.arch) o.push('The safety argument you could actually make: ' + ARGUMENT[f.arch] + '.');
    return o;
  }

  // ---- Engine (identical in shape across the AI Benar games) ----
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const clamp = (v) => Math.max(0, Math.min(100, v));
  const fxOf = (ch, s) => (typeof ch.fx === 'function' ? ch.fx(s) : ch.fx || {});
  const isEnd = (s) => s.scene.indexOf('end:') === 0;

  function fresh() {
    return { scene: FIRST, phase: S[FIRST].predict ? 'predict' : 'choose', m: Object.assign({}, START), flags: {}, log: [], predictions: [], checkpoint: null, last: null };
  }
  function applyFx(s, fx) {
    const d = {};
    for (const k of Object.keys(fx)) { const b = s.m[k]; s.m[k] = clamp(b + fx[k]); d[k] = s.m[k] - b; }
    return d;
  }
  function view(s) {
    if (isEnd(s)) return { end: true, ending: ending(s) };
    const sc = S[s.scene];
    return {
      end: false, id: s.scene, step: sc.step, when: sc.when, title: sc.title, art: sc.art, caption: sc.caption,
      text: sc.text(s), prompt: sc.prompt, phase: s.phase, note: sc.note,
      prediction: sc.predict && s.phase === 'predict' ? { q: sc.predict.q, scored: sc.predict.answer !== undefined } : null,
      options: sc.choices.map((c, i) => ({ index: i, label: c.label, desc: c.desc, fx: fxOf(c, s), flags: c.flags || null })),
    };
  }
  function predict(s, p) {
    s = clone(s);
    const sc = S[s.scene];
    if (!sc.predict || s.phase !== 'predict') throw new Error('No prediction due');
    const truth = sc.predict.answer === undefined ? null : sc.predict.answer ? 1 : 0;
    const prob = Math.max(0, Math.min(1, Number(p)));
    s.predictions.push({ scene: s.scene, q: sc.predict.q, p: prob, truth });
    s.phase = 'choose';
    return { state: s, reveal: sc.predict.reveal, truth };
  }
  function choose(s, i) {
    s = clone(s);
    const sc = S[s.scene], ch = sc.choices[i];
    if (!ch || s.phase !== 'choose') throw new Error('Invalid choice');
    const delta = applyFx(s, fxOf(ch, s));
    if (ch.flags) Object.assign(s.flags, ch.flags);
    const raw = ch.next || sc.next;
    const next = typeof raw === 'function' ? raw(s) : raw;
    s.log.push({ scene: s.scene, when: sc.when, label: ch.label, index: i });
    s.last = { label: ch.label, out: ch.out, delta, flags: ch.flags || null, next };
    s.phase = 'outcome';
    return { state: s, outcome: s.last };
  }
  function advance(s) {
    s = clone(s);
    const n = s.last.next;
    s.scene = n; s.last = null;
    let delta = null;
    if (n.indexOf('end:') === 0) { s.phase = 'end'; return { state: s, delta }; }
    const sc = S[n];
    if (!sc) throw new Error('Unknown scene ' + n);
    if (sc.checkpoint && !s.checkpoint) { const cp = clone(s); cp.checkpoint = null; s.checkpoint = JSON.stringify(cp); }
    if (sc.enter) delta = applyFx(s, sc.enter(s));
    s.phase = sc.predict ? 'predict' : 'choose';
    return { state: s, delta };
  }
  function ending(s) {
    const id = s.scene.slice(4), e = E[id];
    return Object.assign({ id }, e, { factors: factors(s), brier: brier(s) });
  }
  function brier(s) {
    const scored = s.predictions.filter((p) => p.truth !== null);
    if (!scored.length) return null;
    return scored.reduce((a, p) => a + (p.p - p.truth) ** 2, 0) / scored.length;
  }
  function orders(seed, key, n) {
    let a = 2166136261;
    for (const c of String(seed) + '|' + key) a = Math.imul(a ^ c.codePointAt(0), 16777619);
    const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const o = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    return o;
  }

  return { TITLE, TIMELINE, METERS, START, FIRST, FLAGNAMES, SRC, S, E, ARGUMENT, fresh, view, predict, choose, advance, isEnd, ending, factors, brier, orders };
});
