/* The report table supplies the measurements for the interactive comparison. */
(() => {
  const root = document.getElementById('llm-compression');
  if (!root) return;
  const select = root.querySelector('#edge-config');
  const rows = [...root.querySelectorAll('.edge-table tbody tr')];
  const benchmarks = rows.map(row => [...row.cells].slice(1).map(cell => Number(cell.textContent)));
  if (benchmarks.length !== select.options.length ||
      benchmarks.some(row => row.length !== 4 || row.some(value => !Number.isFinite(value) || value <= 0))) return;

  const [basePerplexity, baseSpeed, baseMemory, baseSize] = benchmarks[0];
  const write = (id, text) => { root.querySelector(id).textContent = text; };
  const pair = (baseline, selected, decimals, unit = '') =>
    baseline.toFixed(decimals) + ' \u2192 ' + selected.toFixed(decimals) + unit;
  const offline = root.querySelector('#edge-offline');
  const questions = [...root.querySelectorAll('[data-topic]')];
  const deviceBudget = 4;
  const answers = {
    hours: 'The sample clinic is open Monday to Friday, 9 am to 4 pm.',
    arrival: 'Check in at the reception desk just inside the main entrance.',
    access: 'Use the courtyard entrance for step-free access to reception.'
  };
  let topic = 'hours';

  function updateGuide() {
    const memory = benchmarks[Number(select.value)][2];
    const fits = memory <= deviceBudget;
    const response = root.querySelector('#edge-clinic-response');
    response.classList.toggle('edge-clinic-unavailable', offline.checked && !fits);
    if (!offline.checked) {
      write('#edge-route', 'Online · Cloud guide');
      write('#edge-answer', answers[topic]);
      write('#edge-context', 'The guide is available over the internet.');
    } else if (fits) {
      write('#edge-route', 'Offline · On-device guide');
      write('#edge-answer', answers[topic]);
      write('#edge-context', 'The model uses ' + memory.toFixed(2) + ' GB of the 4 GB memory budget.');
    } else {
      write('#edge-route', 'Offline · Model unavailable');
      write('#edge-answer', 'The guide can’t answer with this model while offline.');
      write('#edge-context', 'The model needs ' + memory.toFixed(2) + ' GB. Choose a smaller model or restore the connection.');
    }
  }

  function compare() {
    const index = Number(select.value);
    const [perplexity, speed, memory, size] = benchmarks[index];
    const relativeSize = size / baseSize;
    write('#edge-base-size', baseSize.toFixed(2) + ' GB');
    write('#edge-selected-name', select.selectedOptions[0].textContent.split(' (')[0]);
    write('#edge-selected-size', size.toFixed(2) + ' GB');
    root.querySelector('#edge-selected-bar').style.width = (relativeSize * 100) + '%';
    write('#edge-takeaway', index === 0 ? 'FP16 is the reference configuration.' :
      Math.round((1 - relativeSize) * 100) + '% less storage than FP16.');
    write('#edge-memory', pair(baseMemory, memory, 2, ' GB'));
    write('#edge-speed', pair(baseSpeed, speed, 1, ' tok/s'));
    write('#edge-ppl', pair(basePerplexity, perplexity, 2));
    rows.forEach((row, position) => row.classList.toggle('is-selected', position === index));
    updateGuide();
  }

  compare();
  select.addEventListener('change', compare);
  offline.addEventListener('change', updateGuide);
  questions.forEach(button => button.addEventListener('click', () => {
    topic = button.dataset.topic;
    questions.forEach(question => question.setAttribute('aria-pressed', String(question === button)));
    updateGuide();
  }));
  root.querySelector('.edge-clinic').hidden = false;
})();
