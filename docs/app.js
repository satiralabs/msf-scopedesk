/* ScopeDesk, GitHub Pages edition. Plans and documents, never executes modules. Catalogue date 16 Nov 2026. */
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

/* GitHub Pages edition: catalogue index plus lazy detail shards, all in the browser. */
let MODULES = [];
const shardCache = {};
function computeStats() {
  const byType = {}; let check = 0; const cves = new Set();
  MODULES.forEach(m => { byType[m.type] = (byType[m.type] || 0) + 1; if (m.check) check++; (m.cves || []).forEach(c => cves.add(c)); });
  return { total: MODULES.length, distinctCves: cves.size, withCheck: check, exploits: byType.exploit || 0, auxiliary: byType.auxiliary || 0 };
}
function search() {
  const q = $('#q').value.trim().toLowerCase(), type = $('#type').value, service = $('#service').value.toLowerCase();
  const platform = $('#platform').value.toLowerCase(), year = $('#year').value ? Number($('#year').value) : null;
  const minRank = $('#minRank').value ? Number($('#minRank').value) : null, checkOnly = $('#checkOnly').checked, sort = $('#sort').value;
  let out = MODULES.filter(m => {
    if (type && m.type !== type) return false;
    if (platform && String(m.platform || '').toLowerCase().indexOf(platform) === -1) return false;
    if (year !== null && m.year !== year) return false;
    if (checkOnly && !m.check) return false;
    if (minRank !== null && m.rank < minRank) return false;
    if (service && !(m.services || []).some(s => s.toLowerCase().indexOf(service) !== -1)) return false;
    if (q) {
      const hay = [m.fullname, m.name, m.type, m.description, m.platform || '', (m.services || []).join(' '),
        (m.cves || []).map(c => 'cve-' + c).join(' '), (m.authors || []).join(' ')].join(' ').toLowerCase();
      if (!q.split(/\s+/).every(t => hay.indexOf(t) !== -1)) return false;
    }
    return true;
  });
  const sorters = {
    rank: (a, b) => b.rank - a.rank || a.fullname.localeCompare(b.fullname),
    newest: (a, b) => String(b.disclosureDate || '').localeCompare(String(a.disclosureDate || '')),
    name: (a, b) => a.fullname.localeCompare(b.fullname),
    updated: (a, b) => String(b.modTime || '').localeCompare(String(a.modTime || ''))
  };
  out.sort(sorters[sort] || sorters.rank);
  const total = out.length;
  renderResults(out.slice((page - 1) * 25, page * 25), total);
}
async function detail(id, opener) {
  const m = MODULES.find(x => x.id === Number(id));
  if (!m) return;
  currentDetailId = m.id;
  fillDrawer(m, 'Loading full module detail...');
  openDrawer(opener);
  const bucket = Math.floor(m.id / 500) * 500;
  try {
    if (!shardCache[bucket]) {
      const r = await fetch('data/detail/' + bucket + '.json');
      if (!r.ok) throw new Error('detail shard ' + r.status);
      shardCache[bucket] = await r.json();
    }
    const full = shardCache[bucket][String(m.id)];
    if (currentDetailId === m.id && full) fillDrawer(Object.assign({}, m, full), '');
    else if (currentDetailId === m.id) fillDrawer(m, 'Full detail is unavailable for this module. The summary above is from the catalogue index dated 16 Nov 2026.');
  } catch (e) {
    if (currentDetailId === m.id) fillDrawer(m, 'Full detail could not be loaded. The summary above is from the catalogue index dated 16 Nov 2026, and adding to the plan still works.');
  }
}
function buildPlan() {
  const errors = [];
  if (!$('#authorized').checked) errors.push('Authorisation must be confirmed: only plan engagements on systems you own or have written permission to test.');
  const hosts = $('#hosts').value.split(/[\n,]+/).map(h => h.trim()).filter(Boolean);
  if (!hosts.length) errors.push('At least one in-scope host is required.');
  hosts.forEach(h => { if (!/^[a-zA-Z0-9._\-/:]+$/.test(h) || h.length > 253) errors.push('Invalid host entry: ' + h); });
  const chosen = plan.map(p => MODULES.find(m => m.id === p.id)).filter(Boolean);
  if (!chosen.length) errors.push('Select at least one module for the plan.');
  if (errors.length) { showPlanErrors(errors); return; }
  const runnable = chosen.filter(m => m.type === 'auxiliary' || (m.type === 'exploit' && m.check));
  const reviewOnly = chosen.filter(m => runnable.indexOf(m) === -1);
  const client = $('#client').value.trim() || 'Unnamed engagement';
  const rcLines = ['# ScopeDesk engagement resource script', '# Client: ' + client + '  Generated: ' + new Date().toISOString(),
    '# Catalogue date: 16 Nov 2026',
    '# Scope (authorised hosts only): ' + hosts.join(', '),
    '# Run in YOUR msfconsole on YOUR authorised lab:  msfconsole -r scopedesk.rc',
    'setg RHOSTS ' + hosts.join(' '), 'spool scopedesk-' + Date.now() + '.log'];
  runnable.forEach(m => {
    rcLines.push('', '# ' + m.fullname + ' - ' + m.name + ((m.cves || []).length ? ' [' + m.cves.map(c => 'CVE-' + c).join(', ') + ']' : ''),
      'use ' + m.fullname, m.type === 'exploit' ? 'check' : 'run', 'back');
  });
  rcLines.push('', 'spool off', 'exit');
  const reportLines = ['# Engagement Plan - ' + client, '',
    'Generated by ScopeDesk on ' + new Date().toISOString().slice(0, 10) + ' from rapid7/metasploit-framework module metadata. Catalogue date 16 Nov 2026.', '',
    '## Authorisation', 'Operator confirmed: I own these systems or have written authorisation to test them.', '',
    '## In-scope hosts'].concat(hosts.map(h => '- ' + h)).concat(['',
    '## Selected checks (' + chosen.length + ')'],
    chosen.map(m => '- **' + m.fullname + '** (' + m.type + ', rank ' + m.rankName + (m.check ? ', has check()' : '') + ')' +
      ((m.cves || []).length ? ' - ' + m.cves.map(c => 'CVE-' + c).join(', ') : '') + '\n  ' + m.name),
    ['', '## Report-only modules (' + reviewOnly.length + ')'],
    reviewOnly.length ? reviewOnly.map(m => '- ' + m.fullname + ' (report-only, left out of scopedesk.rc)') : ['- None'],
    ['', '## Execution rule',
     'Auxiliary modules run as-is against in-scope hosts. Exploit modules are included as `check` only, never `run`; any exploitation step requires a separate, explicit go-ahead recorded in the engagement notes.',
     'Run scopedesk.rc only in your own msfconsole, only against systems you own or have written authorisation to test.', '',
     '## Notes', $('#notes').value.trim() || 'None recorded.']);
  showPlan(rcLines.join('\n'), reportLines.join('\n'), reviewOnly.map(m => m.fullname));
}
renderPlan();
fetch('data/modules.json')
  .then(r => { if (!r.ok) throw new Error('catalogue ' + r.status); return r.json(); })
  .then(d => {
    MODULES = d;
    renderStats(computeStats());
    fillYears(Array.from(new Set(MODULES.map(m => m.year).filter(Boolean))).sort((a, b) => b - a));
    setReady(); search(); renderPlan();
  })
  .catch(() => setLoadError());
