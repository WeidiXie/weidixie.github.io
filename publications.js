(() => {
  const form = document.querySelector('#publication-filters');
  const archive = document.querySelector('#publication-archive');
  if (!form || !archive) return;

  const query = form.elements.q;
  const year = form.elements.year;
  const topic = form.elements.topic;
  const status = document.querySelector('#results-status');
  const empty = document.querySelector('#no-results');

  const normalize = (value) => value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

  const years = Array.from(archive.querySelectorAll('.publication-year'), (element) => ({
    element,
    groups: Array.from(element.querySelectorAll('.publication-group'), (group) => ({
      element: group,
      entries: Array.from(group.querySelectorAll('.publication'), (entry) => ({
        element: entry,
        year: entry.dataset.year,
        topic: entry.dataset.topic,
        text: normalize([
          entry.querySelector('.publication-title')?.textContent,
          entry.querySelector('.publication-authors')?.textContent,
          entry.querySelector('.publication-meta')?.textContent,
          entry.dataset.alternateTitle,
          entry.dataset.year,
        ].join(' ')),
      })),
    })),
  }));

  for (const { element } of years) {
    year.add(new Option(element.dataset.year, element.dataset.year));
  }

  function restoreFilters() {
    const params = new URLSearchParams(window.location.search);
    query.value = (params.get('q') ?? '').slice(0, query.maxLength);
    for (const select of [year, topic]) {
      const value = params.get(select.name);
      const available = Array.from(select.options).some((option) => option.value === value);
      select.value = available ? value : '';
    }
  }

  function updateFilters(updateUrl) {
    const terms = normalize(query.value).split(' ').filter(Boolean);
    let total = 0;

    for (const section of years) {
      let yearTotal = 0;
      for (const group of section.groups) {
        let groupTotal = 0;
        for (const entry of group.entries) {
          const matches = (!year.value || entry.year === year.value)
            && (!topic.value || entry.topic === topic.value)
            && terms.every((term) => entry.text.includes(term));
          entry.element.hidden = !matches;
          groupTotal += Number(matches);
        }
        group.element.hidden = groupTotal === 0;
        yearTotal += groupTotal;
      }
      section.element.hidden = yearTotal === 0;
      total += yearTotal;
    }

    status.textContent = `${total} ${total === 1 ? 'publication' : 'publications'}`;
    empty.hidden = total !== 0;
    if (updateUrl && window.location.protocol !== 'file:') {
      const url = new URL(window.location.href);
      for (const control of [query, year, topic]) {
        const value = control.value.trim();
        if (value) url.searchParams.set(control.name, value);
        else url.searchParams.delete(control.name);
      }
      if (url.href !== window.location.href) window.history.replaceState(null, '', url);
    }
  }

  restoreFilters();
  form.hidden = false;
  updateFilters(false);

  query.addEventListener('input', () => updateFilters(true));
  for (const select of [year, topic]) {
    select.addEventListener('change', () => updateFilters(true));
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    updateFilters(true);
  });
  form.addEventListener('reset', () => requestAnimationFrame(() => updateFilters(true)));
  window.addEventListener('popstate', () => {
    restoreFilters();
    updateFilters(false);
  });
})();
