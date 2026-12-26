'use strict';
const el = (id) => document.getElementById(id);
const icon = (name) =>
  `<svg class="ico" aria-hidden="true"><use href="assets/icons.svg#${name}"></use></svg>`;
const badge = (group) => `<span class="badge ${group.color}">${icon(group.icon)}</span>`;
const rich = (text) => text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const groupOf = (id) => groups.find((group) => group.id === id);
const inGroup = (id) => guides.filter((a) => a.group === id);
const categoryLink = (g) => '#kategori-' + g.id;
const statusPage = 'https://status.studypaw.web.id/';
const focusPage = 'https://focus.studypaw.web.id/';
const search = el('search'),
  reader = el('reader'),
  results = el('results');
const textLink = (href, text, arrow = 'arrow-right') =>
  `<a href="${href}" class="text-link">${text} ${icon(arrow)}</a>`;
const articleLink = (a) =>
  `<a href="#${a.id}" class="article-link">${badge(groupOf(a.group))}<div><h3>${a.title}</h3><p>${a.intro}</p></div>${icon('chevron-right')}</a>`;
const category = (g) => `<a class="panel category ${g.color}" href="${categoryLink(g)}">
<div class="heading">${badge(g)}${icon('arrow-up-right')}</div>
<h3>${g.name}</h3><p>${g.description}</p>
<div class="count">${inGroup(g.id).length} artikel ${icon('arrow-right')}</div></a>`;
const question = ([id, q, a, ref]) =>
  `<details id="faq-${id}"><summary>${q}${icon('chevron-down')}</summary><p>${a}<br>${ref === 'status' ? textLink(statusPage, 'Buka status layanan', 'arrow-up-right') : textLink('#' + ref, 'Baca panduan')}</p></details>`;
el('categories').innerHTML = groups.map(category).join('');
el('questions').innerHTML = faq.map(question).join('');
const crumbs = (name, group) =>
  `<div class="crumbs"><a href="#beranda">Panduan</a>${icon('chevron-right')}${group ? `<a href="${categoryLink(group)}">${group.name}</a>${icon('chevron-right')}` : ''}<span>${name}</span></div>`;
function collection(group) {
  const name = group?.name || 'Semua artikel';
  reader.innerHTML =
    crumbs(name) +
    `<div class="collection"><h1>${name}</h1>
        <div class="filters"><a class="${!group ? 'active' : ''}" href="#semua">Semua</a>${groups.map((g) => `<a href="${categoryLink(g)}" class="${group === g ? 'active' : ''}">${g.name}</a>`).join('')}</div>
        <div class="panel list">${(group ? inGroup(group.id) : guides).map(articleLink).join('')}</div></div>`;
  return name;
}
function sideMenu(current) {
  return `<aside class="panel"><h2 class="inline">${icon('book-open')} Daftar panduan</h2>${groups
    .map(
      (
        g,
      ) => `<details ${g.id === current.group ? 'open' : ''}><summary><span class="inline ${g.color}">${icon(g.icon)} ${g.name}</span>${icon('chevron-down')}</summary>
    ${inGroup(g.id)
      .map((a) => `<a href="#${a.id}" ${a === current ? 'aria-current="page"' : ''}>${a.title}</a>`)
      .join('')}</details>`,
    )
    .join('')}</aside>`;
}
function pageLink(a, previous) {
  if (!a) return `<a href="#semua"><small>Telusuri</small><strong>Semua artikel</strong></a>`;
  return `<a href="#${a.id}"><small>${previous ? 'Sebelumnya' : 'Berikutnya'}</small><strong>${a.title}</strong></a>`;
}
function article(a) {
  const group = groupOf(a.group);
  const index = guides.indexOf(a);
  const url = focusPage + (a.page === 'masuk' ? 'masuk' : '#' + a.page);
  reader.innerHTML =
    crumbs(a.title, group) +
    `<div class="layout">${sideMenu(a)}
    <div class="reading"><article class="panel">
    <div class="heading"><div class="inline section-label ${group.color}">${icon(group.icon)} ${group.name}</div>
    <button type="button" class="inline" id="copy">${icon('link')} <span aria-live="polite">Salin tautan</span></button></div>
    <h1>${a.title}</h1><p class="intro">${a.intro}</p>
    <h2>${a.heading || 'Langkah-langkah'}</h2><ol>${a.steps.map((s) => `<li>${rich(s)}</li>`).join('')}</ol>
    <div class="tip">${icon('lightbulb')}<div><h3>Tips dari Mochi</h3><p>${rich(a.tip)}</p></div></div>
    <a class="btn primary" href="${url}" target="_blank" rel="noopener">Buka StudyPaw ${icon('arrow-up-right')}</a>
    </article><div class="pager">${pageLink(guides[index - 1], true)}${pageLink(guides[index + 1], false)}</div></div></div>`;
  el('copy').onclick = async (e) => {
    const text = e.currentTarget.querySelector('span');
    try {
      await navigator.clipboard.writeText(location.href);
      text.textContent = 'Tautan disalin';
      setTimeout(() => (text.textContent = 'Salin tautan'), 1800);
    } catch {
      window.prompt('Salin tautan artikel ini', location.href);
    }
  };
  return a.title;
}
function routing() {
  const key = location.hash.slice(1);
  if (key === 'main') {
    el('main').focus();
    return;
  }
  const a = guides.find((item) => item.id === key);
  const g = groups.find((item) => categoryLink(item) === location.hash);
  const reading = !!a || !!g || key === 'semua';
  reader.hidden = !reading;
  el('hero').classList.toggle('compact', reading);
  el('home').hidden = reading;
  search.value = '';
  results.hidden = true;
  results.replaceChildren();
  updateInput();
  let name = '';
  if (reading) name = a ? article(a) : collection(g);
  else reader.replaceChildren();
  document.title = (name ? name + ' · ' : '') + 'Panduan StudyPaw';
  if (key === 'faq' || (key.startsWith('faq-') && el(key))) {
    if (key !== 'faq') el(key).open = true;
    el(key).scrollIntoView({ block: 'start' });
  } else if (key || document.activeElement === search) {
    window.scrollTo(0, 0);
    el('main').focus({ preventScroll: true });
  }
}
function updateInput() {
  el('clear').hidden = !search.value;
  document.querySelector('kbd').hidden = !!search.value;
}
const clean = (t) =>
  t
    .toLocaleLowerCase('id')
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
function searchGuides() {
  updateInput();
  const query = clean(search.value);
  const reading = el('hero').classList.contains('compact');
  el('home').hidden = reading || !!query;
  reader.hidden = !reading || !!query;
  results.hidden = !query;
  if (!query) {
    el('announce').textContent = '';
    return;
  }
  const words = query.split(' ');
  const matches = (t) => {
    const haystack = clean(t);
    return words.every((w) => haystack.includes(w));
  };
  const selection = guides
    .filter((a) => matches([a.title, a.intro, groupOf(a.group).name, ...a.steps, a.tip].join(' ')))
    .sort((a, b) => Number(matches(b.title)) - Number(matches(a.title)));
  const questions = faq.filter(([, q, a]) => matches(q + ' ' + a));
  const count = selection.length + questions.length;
  const label = count ? count + ' hasil pencarian' : 'Belum ada hasil';
  el('announce').textContent = label;
  results.innerHTML = `<div class="block"><div class="heading"><h2>${label}</h2><button class="text-link" id="reset">Tutup pencarian ${icon('x')}</button></div>
    ${count ? '' : '<p>Coba kata yang lebih singkat, misalnya “tugas”, “timer”, atau “jurnal”.</p>'}
    ${selection.length ? `<div class="panel list">${selection.map(articleLink).join('')}</div>` : ''}
    ${questions.length ? `<h3 class="faq-title">Pertanyaan yang sering diajukan</h3><div class="panel list">${questions.map(([id, q]) => `<a class="article-link" href="#faq-${id}">${icon('circle-help')} <strong>${q}</strong>${icon('chevron-right')}</a>`).join('')}</div>` : ''}</div>`;
  el('reset').onclick = clearSearch;
}
function clearSearch() {
  search.value = '';
  searchGuides();
  search.focus();
}
search.addEventListener('input', searchGuides);
el('clear').onclick = clearSearch;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.activeElement === search) clearSearch();
  if (
    (e.key === '/' && document.activeElement !== search) ||
    ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')
  ) {
    e.preventDefault();
    search.focus();
    search.select();
    search.scrollIntoView({ block: 'center' });
  }
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.hash === location.hash && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    routing();
  }
});
addEventListener('hashchange', routing);
routing();
