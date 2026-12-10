(async function () {
  'use strict';
  const Store = self.HebrewUIStore;
  const $ = (id) => document.getElementById(id);
  const sites = await Store.getSites();
  let settings = await Store.getSettings();

  /* ---- sites ---- */
  function renderSites() {
    const box = $('sites');
    box.textContent = '';
    sites.forEach((site) => {
      const row = document.createElement('div');
      row.className = 'site row';
      const text = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = site.name + ' ';
      const host = document.createElement('span');
      host.className = 'ltr muted small';
      host.textContent = site.hosts.join(', ');
      text.append(title, host);
      if (site.note) {
        const note = document.createElement('div');
        note.className = 'small note';
        note.textContent = site.note;
        text.appendChild(note);
      }
      const label = document.createElement('label');
      label.className = 'switch';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Store.isSiteOn(settings, site);
      input.setAttribute('aria-label', 'עברית ב-' + site.name);
      input.addEventListener('change', async () => {
        await Store.setSite(site.id, input.checked);
        settings = await Store.getSettings();
      });
      label.append(input, document.createElement('span'));
      row.append(text, label);
      box.appendChild(row);
    });
  }

  /* ---- display ---- */
  document.querySelectorAll('input[name="rtl"]').forEach((radio) => {
    radio.checked = radio.value === settings.rtl;
    radio.addEventListener('change', () => Store.saveSettings({ rtl: radio.value }));
  });
  $('font').checked = settings.font;
  $('font').addEventListener('change', (e) => Store.saveSettings({ font: e.target.checked }));
  $('logMissing').checked = settings.logMissing;
  $('logMissing').addEventListener('change', (e) => Store.saveSettings({ logMissing: e.target.checked }));

  /* ---- missing translations ---- */
  const select = $('siteSelect');
  sites.forEach((s) => select.add(new Option(s.name, s.id)));
  const flash = (msg) => { $('status').textContent = msg; setTimeout(() => { $('status').textContent = ''; }, 2500); };

  async function data() {
    const id = select.value;
    const [missing, user] = await Promise.all([Store.getMap('missing:' + id), Store.getMap('user:' + id)]);
    const keys = Array.from(new Set(Object.keys(missing).concat(Object.keys(user))))
      .sort((a, b) => (missing[b] || 0) - (missing[a] || 0) || a.localeCompare(b));
    return { id, missing, user, keys };
  }

  async function renderRows() {
    const { id, missing, user, keys } = await data();
    const tbody = $('rows');
    tbody.textContent = '';
    $('empty').hidden = keys.length > 0;
    keys.forEach((en) => {
      const tr = document.createElement('tr');
      const tdEn = document.createElement('td');
      tdEn.className = 'en';
      tdEn.textContent = en;
      const tdHe = document.createElement('td');
      const input = document.createElement('input');
      input.type = 'text';
      input.dir = 'auto';
      input.value = user[en] || '';
      input.setAttribute('aria-label', 'תרגום עבור: ' + en);
      input.addEventListener('change', async () => {
        const map = await Store.getMap('user:' + id);
        if (input.value.trim()) map[en] = input.value.trim(); else delete map[en];
        await chrome.storage.local.set({ ['user:' + id]: map });
        flash('נשמר');
      });
      tdHe.appendChild(input);
      const tdN = document.createElement('td');
      tdN.className = 'muted small';
      tdN.textContent = missing[en] || '';
      tr.append(tdEn, tdHe, tdN);
      tbody.appendChild(tr);
    });
  }

  $('copyJson').addEventListener('click', async () => {
    const { user, keys } = await data();
    const lines = keys.map((k) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(user[k] || ''));
    await navigator.clipboard.writeText('{\n' + lines.join(',\n') + '\n}\n');
    flash('הועתק');
  });
  $('copyText').addEventListener('click', async () => {
    const { keys } = await data();
    await navigator.clipboard.writeText(keys.join('\n') + '\n');
    flash('הועתק');
  });
  $('clearMissing').addEventListener('click', async () => {
    if (!confirm('לנקות את רשימת התרגומים החסרים לאתר הזה? התרגומים שכתבת יישארו.')) return;
    await chrome.storage.local.set({ ['missing:' + select.value]: {} });
    renderRows();
  });
  select.addEventListener('change', renderRows);

  renderSites();
  renderRows();
})();
