/* Local walkthrough of the handbook pipeline, using illustrative writing samples. */
(() => {
  'use strict';

  const demo = document.getElementById('twin-demo');
  if (!demo) return;

  const lab = demo.querySelector('.twin-lab');
  const stages = Array.from(demo.querySelectorAll('[data-twin-stage]'));
  const brief = demo.querySelector('#twin-brief');
  const run = demo.querySelector('#twin-run');
  const next = demo.querySelector('#twin-next');
  const label = demo.querySelector('#twin-artifact-label');
  const title = demo.querySelector('#twin-artifact-title');
  const copy = demo.querySelector('#twin-artifact-copy');
  const body = demo.querySelector('#twin-artifact-body');

  const examples = {
    edge: {
      prompt: 'Draft a LinkedIn post on why local inference matters when connectivity is unreliable.',
      sources: [
        ['Article · Offline AI notes', 'Once the weights are on the device, a local model can answer without a network request.'],
        ['Post · Measuring small models', 'Compare peak memory, response time, and quality on representative tasks.']
      ],
      draft: 'A slow connection can decide whether an AI tool works at all. Running the model locally removes one dependency, but it adds a question: what can the device actually handle? Start by measuring memory, response time, and quality on the tasks people need.'
    },
    eval: {
      prompt: 'Draft a LinkedIn post about catching regressions after changing an LLM prompt.',
      sources: [
        ['Article · Evaluation notes', 'Replay the same representative cases after a model, prompt, or retrieval change.'],
        ['Post · Reading failure cases', 'Review the individual failures behind an aggregate score before shipping.']
      ],
      draft: 'A prompt change can make one answer better and quietly break another. Replay the same cases before and after the change, then read the failures. An average score can tell you that something moved. The individual cases tell you what to fix.'
    }
  };

  // Chapter 7, p. 286, average GPT-4o-mini judge scores on a 1–3 scale.
  const results = [
    { name: 'Llama 3.1 Instruct', style: '1.86', accuracy: '2.62' },
    { name: 'TwinLlama SFT', style: '2.04', accuracy: '2.45' },
    { name: 'TwinLlama DPO', style: '2.12', accuracy: '2.46' }
  ];

  const views = [
    {
      label: 'Example corpus', title: 'Start with the author’s writing',
      copy: 'Collect and categorize the author’s articles, posts, and code in MongoDB.',
      records: example => example.sources
    },
    {
      label: 'Qdrant feature store', title: 'Prepare two versions of the corpus',
      copy: 'A batch job cleans the source documents. Training and retrieval use different snapshots.',
      records: example => [
        ['Cleaned text → training', example.sources[0][1]],
        ['Chunk + embedding → retrieval', example.sources[1][1]]
      ]
    },
    {
      label: 'Hugging Face model registry', title: 'Teach Llama 3.1 8B the writing task',
      copy: 'Supervised fine-tuning uses instruction–response examples. DPO then learns from preferred and rejected responses.',
      records: example => [
        ['Example training instruction', example.prompt],
        ['Checkpoints', 'TwinLlama SFT and TwinLlama DPO']
      ]
    },
    {
      label: 'Reported results · Ch. 7, p. 286', title: 'Evaluate style and accuracy separately',
      copy: 'The authors judged answers to 334 held-out prompts with GPT-4o-mini. The scores below use a 1–3 scale.'
    },
    {
      label: 'Illustrative RAG request', title: 'Retrieve evidence, then draft',
      copy: 'FastAPI sends the brief and reranked Qdrant context to TwinLlama on SageMaker.',
      records: example => [
        ['Writing brief', example.prompt],
        ['Sample retrieved context', example.sources.map(source => source[1]).join(' ')],
        ['Prewritten example draft', example.draft]
      ]
    },
    {
      label: 'Example Opik trace', title: 'Inspect what shaped the draft',
      copy: 'The trace links the original request, retrieved context, prompt, and output. Timing and token counts help diagnose changes.',
      records: example => [
        ['Request', example.prompt],
        ['Retrieved sources', example.sources.map(source => source[0]).join(' · ')],
        ['Run metadata', 'Model ID, prompt and completion tokens, and duration per step']
      ]
    }
  ];

  let current = 0;
  let timer = null;

  function create(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function renderResults() {
    const table = create('table', '', 'twin-score');
    table.setAttribute('aria-label', 'Average scores reported in Chapter 7');
    const header = table.createTHead().insertRow();
    for (const name of ['Model', 'Style', 'Accuracy']) {
      const heading = create('th', name);
      heading.scope = 'col';
      header.append(heading);
    }
    const rows = table.createTBody();
    for (const result of results) {
      const row = rows.insertRow();
      const heading = create('th', result.name);
      heading.scope = 'row';
      row.append(heading, create('td', result.style, result.style === '2.12' ? 'twin-best' : ''),
        create('td', result.accuracy, result.accuracy === '2.62' ? 'twin-best' : ''));
    }
    return table;
  }

  function renderRecords(records) {
    const list = create('dl', '', 'twin-records');
    for (const [heading, text] of records) {
      const entry = create('div');
      entry.append(create('dt', heading), create('dd', text));
      list.append(entry);
    }
    return list;
  }

  function selectStage(index) {
    current = index;
    const view = views[index];
    stages.forEach((button, position) => button.setAttribute('aria-pressed', String(position === current)));
    label.textContent = view.label;
    title.textContent = view.title;
    copy.textContent = view.copy;
    body.replaceChildren(view.records ? renderRecords(view.records(examples[brief.value])) : renderResults());
    next.disabled = current === views.length - 1;
  }

  function pause() {
    window.clearInterval(timer);
    timer = null;
    lab.removeAttribute('data-playing');
    run.textContent = current === views.length - 1 ? 'Replay walkthrough' : 'Run walkthrough';
  }

  function advance() {
    selectStage(current + 1);
    if (current === views.length - 1) pause();
  }

  run.addEventListener('click', () => {
    if (timer !== null) {
      pause();
      return;
    }
    if (current === views.length - 1) selectStage(0);
    lab.setAttribute('data-playing', '');
    run.textContent = 'Pause walkthrough';
    timer = window.setInterval(advance, 4200);
  });

  next.addEventListener('click', () => {
    pause();
    advance();
  });

  brief.addEventListener('change', () => {
    pause();
    selectStage(current);
  });

  stages.forEach((button, index) => {
    button.addEventListener('click', () => {
      selectStage(index);
      pause();
    });
    button.addEventListener('keydown', event => {
      const routes = { ArrowRight: [1, 2, 2, 3, 3, 4], ArrowLeft: [0, 0, 1, 4, 5, 5],
        ArrowUp: [0, 1, 2, 2, 1, 0], ArrowDown: [5, 4, 3, 3, 4, 5] };
      const route = routes[event.key];
      if (!route) return;
      event.preventDefault();
      stages[route[index]].focus();
      stages[route[index]].click();
    });
    button.disabled = false;
  });

  demo.addEventListener('toggle', () => { if (!demo.open) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  brief.disabled = false;
  run.disabled = false;
  selectStage(0);
})();
