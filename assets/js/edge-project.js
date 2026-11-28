/* The report table supplies the measurements for the interactive comparison. */
(() => {
  const root = document.getElementById('llm-compression');
  if (!root) return;
  const select = root.querySelector('#edge-config');
  const rows = [...root.querySelectorAll('.edge-table tbody tr')];
  const benchmarks = rows.map(row => [...row.cells].slice(1).map(cell => Number(cell.textContent)));
  if (benchmarks.length !== select.options.length + 1 ||
      benchmarks.some(row => row.length !== 4 || row.some(value => !Number.isFinite(value) || value <= 0))) return;

  const [basePerplexity, baseSpeed, baseMemory, baseSize] = benchmarks[0];
  const write = (id, text) => { root.querySelector(id).textContent = text; };
  const pair = (baseline, selected, decimals, unit = '') =>
    baseline.toFixed(decimals) + ' \u2192 ' + selected.toFixed(decimals) + unit;

  function compare() {
    const index = Number(select.value);
    const [perplexity, speed, memory, size] = benchmarks[index];
    const relativeSize = size / baseSize;
    write('#edge-base-size', baseSize.toFixed(2) + ' GB');
    write('#edge-selected-name', select.selectedOptions[0].textContent.split(' (')[0]);
    write('#edge-selected-size', size.toFixed(2) + ' GB');
    root.querySelector('#edge-selected-bar').style.width = (relativeSize * 100) + '%';
    write('#edge-takeaway', Math.round((1 - relativeSize) * 100) + '% less storage than FP16.');
    write('#edge-memory', pair(baseMemory, memory, 2, ' GB'));
    write('#edge-speed', pair(baseSpeed, speed, 1, ' tok/s'));
    write('#edge-ppl', pair(basePerplexity, perplexity, 2));
    rows.forEach((row, position) => row.classList.toggle('is-selected', position === index));
  }

  compare();
  select.addEventListener('change', compare);
  select.closest('label').hidden = false;
})();
