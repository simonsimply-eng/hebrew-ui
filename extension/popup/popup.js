(async function () {
  'use strict';
  const Store = self.HebrewUIStore;
  const $ = (id) => document.getElementById(id);
  const sites = await Store.getSites();
  let settings = await Store.getSettings();

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let host = '';
  try { host = new URL(tab.url).hostname; } catch (e) { /* no access to this tab's address */ }
  if (location.hash.length > 1) host = location.hash.slice(1); // popup.html#claude.ai – used by the tests
  const current = sites.find((s) => s.hosts.some((h) => host === h || host.endsWith('.' + h)));

  function stateText(on) { return on ? 'עברית פועלת' : 'עברית כבויה'; }

  function renderHere() {
    if (!current) { $('notHere').hidden = false; return; }
    const on = Store.isSiteOn(settings, current);
    $('here').hidden = false;
    $('hereName').textContent = current.name;
    $('hereState').textContent = stateText(on);
    $('hereState').className = 'state' + (on ? ' on' : '');
    $('hereToggle').checked = on;
  }

  function renderList() {
    const ul = $('sites');
    ul.textContent = '';
    sites.forEach((site) => {
      const li = document.createElement('li');
      li.className = 'row';
      const name = document.createElement('span');
      name.textContent = site.name + ' ';
      const hostEl = document.createElement('span');
      hostEl.className = 'ltr muted small';
      hostEl.textContent = site.hosts[0];
      name.appendChild(hostEl);
      const label = document.createElement('label');
      label.className = 'switch';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Store.isSiteOn(settings, site);
      input.setAttribute('aria-label', 'עברית ב-' + site.name);
      input.addEventListener('change', () => toggle(site, input.checked));
      label.append(input, document.createElement('span'));
      li.append(name, label);
      ul.appendChild(li);
    });
  }

  async function toggle(site, on) {
    await Store.setSite(site.id, on);
    settings = await Store.getSettings();
    renderHere(); renderList();
  }

  async function renderMissing() {
    if (!current) return;
    const map = await Store.getMap('missing:' + current.id);
    const keys = Object.keys(map);
    if (!keys.length) return;
    $('missing').hidden = false;
    $('missingCount').textContent = keys.length + ' מחרוזות בלי תרגום';
    $('copyMissing').onclick = async () => {
      const lines = keys.sort((a, b) => map[b] - map[a]).map((k) => '  ' + JSON.stringify(k) + ': ""');
      await navigator.clipboard.writeText('{\n' + lines.join(',\n') + '\n}\n');
      $('copied').textContent = 'הועתק. אפשר להדביק ב-issue או בקובץ המילון.';
    };
    $('openMissing').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html#missing') });
  }

  $('hereToggle').addEventListener('change', (e) => toggle(current, e.target.checked));
  $('openOptions').addEventListener('click', (e) => { e.preventDefault(); chrome.runtime.openOptionsPage(); });
  renderHere(); renderList(); renderMissing();
})();
