/* ScopeDesk, self-hosted Node edition. Plans and documents, never executes modules. Catalogue date 16 Nov 2026. */
'use strict';
const $ = s => document.querySelector(s);
let page = 1, totalPages = 1, lastPlan = null, lastOpener = null, currentDetailId = null;
let plan = [];
try { plan = JSON.parse(localStorage.getItem('scopedesk-plan') || '[]'); if (!Array.isArray(plan)) plan = []; } catch (e) { plan = []; }
plan = plan.filter(p => p && typeof p.id === 'number' && typeof p.fullname === 'string');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Number(n || 0).toLocaleString('en-GB');
const inPlan = id => plan.some(p => p.id === Number(id));

function renderStats(s) {
  $('#scopeCount').textContent = fmt(s.total);
  $('#factCount').textContent = fmt(s.total) + ' modules indexed, ' + fmt(s.distinctCves) + ' distinct CVEs, ' + fmt(s.withCheck) + ' with safe check().';
  $('#stats').innerHTML = [
    [s.total, 'modules indexed'], [s.distinctCves, 'distinct CVEs'],
    [s.withCheck, 'with safe check()'], [s.exploits, 'exploits'],
    [s.auxiliary, 'auxiliary and scanners']
  ].map(pair => '<div class="stat"><b>' + fmt(pair[0]) + '</b>' + pair[1] + '</div>').join('');
}
function setReady() {
  ['q', 'type', 'service', 'platform', 'year', 'minRank', 'sort', 'checkOnly', 'searchBtn'].forEach(id => { document.getElementById(id).disabled = false; });
  $('#loadError').hidden = true;
}
function setLoadError() {
  $('#scopeCount').textContent = '?';
  $('#stats').innerHTML = '<p class="muted">Catalogue counts are unavailable because the catalogue did not load.</p>';
  $('#resultCount').textContent = 'The catalogue dated 16 Nov 2026 did not load. No results are shown.';
  $('#results').innerHTML = '';
  $('#loadError').hidden = false;
  $('#prev').disabled = true; $('#next').disabled = true;
  $('#pageInfo').textContent = 'Page 1 of 1';
}
function fillYears(years) {
  $('#year').innerHTML = '<option value="">Any year</option>' + years.map(y => '<option>' + y + '</option>').join('');
}
function metaLine(m) {
  const bits = [m.type, 'rank ' + m.rankName];
  if (m.disclosureDate) bits.push('disclosed ' + m.disclosureDate);
  if (m.rport) bits.push('port ' + m.rport);
  if (m.platform) bits.push(m.platform.split(',').slice(0, 3).map(p => p.trim()).join(', '));
  (m.cves || []).slice(0, 4).forEach(c => bits.push('CVE-' + c));
  if (m.check) bits.push('safe check() available');
  (m.services || []).slice(0, 3).forEach(s => bits.push(s));
  return bits.join(', ');
}
function addButton(m, label) {
  const added = inPlan(m.id);
  return '<button type="button" class="add" data-add="' + m.id + '" data-name="' + esc(m.fullname) + '"' + (added ? ' disabled' : '') + '>' + (added ? 'In plan' : label) + '</button>';
}
function cardHTML(m) {
  return '<article class="card"><h3 class="path">' + esc(m.fullname) + '</h3>' +
    '<p class="mname">' + esc(m.name) + '</p>' +
    '<p class="meta">' + esc(metaLine(m)) + '</p>' +
    '<p class="desc">' + esc(String(m.description || '').slice(0, 240)) + ((m.description || '').length >= 56 ? '...' : '') + '</p>' +
    '<div class="rowbtns"><button type="button" class="details" data-detail="' + m.id + '">Details</button>' + addButton(m, 'Add to plan') + '</div></article>';
}
function renderResults(list, total) {
  totalPages = Math.max(1, Math.ceil(total / 25));
  if (page > totalPages) page = totalPages;
  $('#resultCount').textContent = fmt(total) + (total === 1 ? ' module matches' : ' modules match') + '. Catalogue date 16 Nov 2026.';
  $('#pageInfo').textContent = 'Page ' + page + ' of ' + totalPages;
  $('#prev').disabled = page <= 1;
  $('#next').disabled = page >= totalPages;
  $('#results').innerHTML = list.length ? list.map(cardHTML).join('') :
    '<div class="empty"><h3>No module matches that search.</h3><p>Try a service name such as smb, http or ssh, remove a filter, or clear the search. The catalogue dated 16 Nov 2026 is still loaded.</p><button type="button" class="add" id="clearSearch">Clear search</button></div>';
}
function renderPlan() {
  $('#planCount').textContent = plan.length;
  $('#stickyPlanCount').textContent = plan.length;
  $('#planList').innerHTML = plan.length ? plan.map((m, i) =>
    '<div class="planitem"><span>' + esc(m.fullname) + '</span><button type="button" data-rm="' + i + '" aria-label="Remove ' + esc(m.fullname) + ' from plan">Remove</button></div>').join('') :
    '<p class="none">No modules yet. Add a module from the results and it will sit here until you export.</p>';
  try { localStorage.setItem('scopedesk-plan', JSON.stringify(plan)); } catch (e) { /* storage unavailable, plan still works this visit */ }
  document.querySelectorAll('[data-add]').forEach(b => {
    const added = inPlan(b.dataset.add);
    b.disabled = added;
    b.textContent = added ? 'In plan' : (b.closest('#drawerBody') ? 'Add to engagement plan' : 'Add to plan');
  });
}
function fillDrawer(m, note) {
  const refs = (m.references || []).map(r => r.indexOf('URL-') === 0 ?
    '<a href="' + esc(r.slice(4)) + '" target="_blank" rel="noopener noreferrer">Reference link</a>' : '<span>' + esc(r) + '</span>').join('');
  $('#drawerBody').innerHTML =
    '<h2 id="drawerTitle">' + esc(m.name) + '</h2>' +
    '<p class="path">' + esc(m.fullname) + '</p>' +
    '<p class="drawer-date">Catalogue date 16 Nov 2026</p>' +
    '<p class="meta">' + esc(metaLine(m)) + '</p>' +
    '<p>' + esc(m.description || '') + '</p>' +
    (note ? '<p class="muted" id="detailNote">' + esc(note) + '</p>' : '') +
    '<dl class="spec">' +
    '<dt>Authors</dt><dd>' + esc((m.authors || []).join(', ') || 'Not listed') + '</dd>' +
    '<dt>Platform</dt><dd>' + esc(m.platform || 'Not listed') + '</dd>' +
    '<dt>Arch</dt><dd>' + esc(m.arch || 'Not listed') + '</dd>' +
    '<dt>Stability</dt><dd>' + esc((m.stability || []).join(', ') || 'Not listed') + '</dd>' +
    '<dt>Side effects</dt><dd>' + esc((m.sideEffects || []).join(', ') || 'Not listed') + '</dd></dl>' +
    (refs ? '<h3>References</h3><p class="refrow">' + refs + '</p>' : '') +
    (m.sourceUrl ? '<p class="refrow"><a href="' + esc(m.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Module source on GitHub</a></p>' : '') +
    '<p>' + addButton(m, 'Add to engagement plan') + '</p>';
}
function openDrawer(opener) {
  lastOpener = opener || document.activeElement;
  $('#drawer').hidden = false;
  $('#closeDrawer').focus();
}
function closeDrawer() {
  $('#drawer').hidden = true;
  currentDetailId = null;
  if (lastOpener && document.contains(lastOpener)) lastOpener.focus();
}
function showPlanErrors(errors) {
  $('#planError').textContent = errors.join(' ');
  $('#planOut').hidden = true;
  lastPlan = null;
}
function showPlan(rc, report, reviewOnlyNames) {
  lastPlan = { rc: rc, report: report };
  $('#rcOut').textContent = rc;
  $('#reportOut').textContent = report;
  $('#planOut').hidden = false;
  $('#planError').textContent = reviewOnlyNames.length ?
    'Note: ' + reviewOnlyNames.length + ' module(s) are report-only and were left out of the .rc: ' + reviewOnlyNames.join(', ') : '';
}
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  const det = e.target.closest('[data-detail]');
  const rm = e.target.closest('[data-rm]');
  const dl = e.target.closest('[data-dl]');
  if (add && !add.disabled) {
    if (!inPlan(add.dataset.add)) plan.push({ id: Number(add.dataset.add), fullname: add.dataset.name });
    renderPlan();
  }
  if (det) detail(det.dataset.detail, det);
  if (rm) { plan.splice(Number(rm.dataset.rm), 1); renderPlan(); }
  if (e.target.id === 'clearSearch') {
    ['q', 'type', 'service', 'platform', 'year', 'minRank'].forEach(id => { document.getElementById(id).value = ''; });
    $('#sort').value = 'rank'; $('#checkOnly').checked = false; page = 1; search(); $('#q').focus();
  }
  if (dl && lastPlan) {
    const isRc = dl.dataset.dl === 'rc';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([isRc ? lastPlan.rc : lastPlan.report], { type: 'text/plain' }));
    a.download = isRc ? 'scopedesk.rc' : 'engagement-report.md';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
});
$('#searchForm').addEventListener('submit', e => { e.preventDefault(); page = 1; search(); });
['type', 'service', 'platform', 'year', 'minRank', 'sort', 'checkOnly'].forEach(id => {
  document.getElementById(id).addEventListener('change', () => { page = 1; search(); });
});
$('#prev').addEventListener('click', () => { if (page > 1) { page--; search(); } });
$('#next').addEventListener('click', () => { if (page < totalPages) { page++; search(); } });
$('#closeDrawer').addEventListener('click', closeDrawer);
$('#buildPlan').addEventListener('click', () => buildPlan());
$('#reloadData').addEventListener('click', () => location.reload());
document.addEventListener('keydown', e => {
  if ($('#drawer').hidden) return;
  if (e.key === 'Escape') { closeDrawer(); return; }
  if (e.key !== 'Tab') return;
  const focusables = Array.from($('#drawer').querySelectorAll('a[href],button:not([disabled])')).filter(el => el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0], last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
(function stickyBar() {
  const bar = $('#stickyPlan');
  let planVisible = false;
  function update() { bar.hidden = !(window.scrollY > 500 && !planVisible); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { planVisible = entries[0].isIntersecting; update(); }).observe($('#plan'));
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

/* Self-hosted Node edition: same UI, data and plan building through the API. */
async function loadStats() {
  const r = await fetch('/api/stats');
  if (!r.ok) throw new Error('stats ' + r.status);
  const s = await r.json();
  fillYears(Object.keys(s.byYear || {}).map(Number).sort((a, b) => b - a));
  renderStats({ total: s.total, distinctCves: s.distinctCves, withCheck: s.withCheck,
    exploits: (s.byType || {}).exploit || 0, auxiliary: (s.byType || {}).auxiliary || 0 });
}
async function search() {
  const p = new URLSearchParams({ q: $('#q').value, type: $('#type').value, service: $('#service').value,
    platform: $('#platform').value, year: $('#year').value,
    minRank: $('#minRank').value, check: $('#checkOnly').checked ? '1' : '', sort: $('#sort').value, page: page, limit: 25 });
  try {
    const r = await fetch('/api/modules?' + p);
    if (!r.ok) throw new Error('modules ' + r.status);
    const d = await r.json();
    page = d.page || page;
    renderResults(d.results || [], d.total || 0);
  } catch (e) { setLoadError(); }
}
async function detail(id, opener) {
  currentDetailId = Number(id);
  $('#drawerBody').innerHTML = '<h2 id="drawerTitle">Loading module detail...</h2><p class="drawer-date">Catalogue date 16 Nov 2026</p>';
  openDrawer(opener);
  try {
    const r = await fetch('/api/modules/' + id);
    if (!r.ok) throw new Error('module ' + r.status);
    const m = await r.json();
    if (currentDetailId === Number(id)) fillDrawer(m, '');
  } catch (e) {
    if (currentDetailId === Number(id)) {
      $('#drawerBody').innerHTML = '<h2 id="drawerTitle">Module detail did not load.</h2><p class="drawer-date">Catalogue date 16 Nov 2026</p><p>Close this panel and try Details again. No module data is invented here.</p>';
    }
  }
}
async function buildPlan() {
  const hosts = $('#hosts').value.split(/[\n,]+/).map(h => h.trim()).filter(Boolean);
  try {
    const r = await fetch('/api/plan', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client: $('#client').value, hosts: hosts, authorized: $('#authorized').checked, notes: $('#notes').value, moduleIds: plan.map(p => p.id) }) });
    const d = await r.json();
    if (!r.ok) { showPlanErrors(d.errors && d.errors.length ? d.errors : ['The plan was refused by the server. Check authorisation, hosts and selected modules.']); return; }
    showPlan(d.rc, d.report, d.reviewOnly || []);
  } catch (e) {
    showPlanErrors(['The plan could not be built because the server did not answer. Nothing was exported.']);
  }
}
renderPlan();
loadStats().then(() => { setReady(); return search(); }).then(() => renderPlan()).catch(() => setLoadError());
