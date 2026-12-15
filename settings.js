const panel = document.getElementById('cs2Panel');
const local = new URL('settings.json', document.currentScript.src);
const latest = 'https://raw.githubusercontent.com/EtliBiftek/About/main/settings.json';
panel.innerHTML = `
  <h2>CS2 ayarlarım</h2>
  <a class="source" href="https://settings.gg/user/1529450159/cs2" target="_blank" rel="noopener">Pifo · settings.gg ↗</a>
  <div class="snippet">
    <h3>Crosshair</h3>
    <code></code>
    <button type="button">Kodu kopyala</button>
  </div>
  <div class="snippet">
    <h3>Başlatma seçenekleri</h3>
    <code></code>
    <button type="button">Seçenekleri kopyala</button>
  </div>
  <div id="groups">Ayarlar yükleniyor…</div>
`;
const groups = panel.querySelector('#groups');
let snapshot;

function renderSettings(data) {
  const serialized = JSON.stringify(data);
  if (snapshot === serialized) return;
  const expanded = new Set([...groups.querySelectorAll('details[open] summary')].map(node => node.textContent));
  const fragment = document.createDocumentFragment();
  for (const [title, rows] of data.groups) {
    const details = document.createElement('details');
    details.open = snapshot ? expanded.has(title) : title === 'Mouse';
    const summary = document.createElement('summary');
    summary.textContent = title;
    const list = document.createElement('dl');
    for (const [key, value] of rows) {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = key;
      description.textContent = value;
      row.append(term, description);
      list.append(row);
    }
    details.append(summary, list);
    fragment.append(details);
  }
  const [crosshair, launch] = panel.querySelectorAll('code');
  crosshair.textContent = data.crosshair;
  launch.textContent = data.launch;
  groups.replaceChildren(fragment);
  snapshot = serialized;
}

async function loadSettings(url) {
  const response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Settings HTTP ' + response.status);
  return response.json();
}

// Scheduled bot commits do not trigger a GitHub Pages rebuild.
async function refreshSettings() {
  try {
    renderSettings(await loadSettings(latest));
  } catch {
    if (!snapshot) groups.textContent = 'Ayarlara yukarıdaki settings.gg bağlantısından ulaşabilirsin.';
  }
}

loadSettings(local).then(renderSettings).catch(() => {}).finally(refreshSettings);
setInterval(() => { if (!document.hidden) refreshSettings(); }, 900000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshSettings(); });

for (const button of panel.querySelectorAll('.snippet button')) {
  const label = button.textContent;
  button.addEventListener('click', async () => {
    const value = button.previousElementSibling.textContent;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      button.textContent = 'Kopyalandı';
    } catch {
      button.textContent = 'Kopyalanamadı';
    }
    setTimeout(() => { button.textContent = label; }, 1600);
  });
}
