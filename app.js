const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tr = (n, digits) => n.toFixed(digits).replace('.', ',');
const say = text => { $('#durum').textContent = text; };
root.classList.add('js');

/* CS2 ayarları: settings.json, settings.gg'den 15 dakikada bir eşitlenir */
let fullTurn = 41.56; // 360° için cm
const TR = {
  'Mouse': 'Fare', 'Video Settings': 'Görüntü', 'Advanced Video': 'Grafik', 'Viewmodel': 'Silah', 'Tuş atamaları': 'Tuşlar',
  'Mouse Sensitivity': 'Hassasiyet', 'Zoom Sensitivity Multiplier': 'Dürbün hassasiyeti', 'Polling rate': 'Yoklama hızı', 'Windows Sensitivity': 'Windows hassasiyeti',
  'Brightness': 'Parlaklık', 'Scaling mode': 'Ölçekleme', 'Aspect Ratio': 'En boy oranı', 'Resolution': 'Çözünürlük', 'Display Mode': 'Ekran modu', 'Refresh Rate': 'Yenileme hızı',
  'Boost Player Contrast': 'Oyuncu kontrastını artır', 'V-Sync': 'Dikey eşitleme', 'Multisampling Anti-Aliasing Mode': 'Kenar yumuşatma', 'Global Shadow Quality': 'Gölge kalitesi',
  'Model / Texture Detail': 'Model ve doku ayrıntısı', 'Texture Filtering Mode': 'Doku filtreleme', 'Shader Detail': 'Gölgelendirici ayrıntısı', 'Particle Detail': 'Parçacık ayrıntısı',
  'Ambient Occlusion': 'Ortam perdelemesi', 'High Dynamic Range': 'HDR', 'Contrast': 'Kontrast', 'Gamma': 'Gama', 'Digital Vibrance': 'Dijital canlılık',
  'Stretched': 'Genişletilmiş', 'Fullscreen': 'Tam ekran', 'Enabled': 'Açık', 'Disabled': 'Kapalı', 'High': 'Yüksek', 'Low': 'Düşük', 'Quality': 'Kalite', 'Disabled (Highest Quality)': 'Kapalı',
  'Move Forward': 'İleri', 'Move Backward': 'Geri', 'Move Left (strafe)': 'Sola', 'Move Right (strafe)': 'Sağa', 'Walk': 'Yavaş yürü', 'Duck': 'Çömel', 'Jump': 'Zıpla', 'Use': 'Kullan',
  'Fire': 'Ateş', 'Secondary Fire': 'İkincil ateş', 'Reload': 'Şarjör değiştir', 'Last Weapon Used': 'Son silah', 'Drop Weapon': 'Silahı bırak', 'Inspect Weapon': 'Silahı incele',
  'Switch Viewmodel Left/Right Hand': 'El değiştir', 'Buy Menu': 'Satın alma', 'Autobuy': 'Otomatik al', 'Rebuy': 'Yeniden al', 'Primary Weapon': 'Birincil silah', 'Secondary Weapon': 'Tabanca',
  'Melee Weapons': 'Bıçak', 'Cycle Grenades': 'Bombalar arası geç', 'Explosives & Traps': 'C4', 'HE Grenade': 'El bombası', 'Flashbang': 'Flaş', 'Smoke Grenade': 'Sis', 'Decoy Grenade': 'Yanıltma',
  'Molotov Cocktail / Incendiary Grenade': 'Molotof', 'Graffiti Menu': 'Grafiti', 'Scoreboard': 'Skor tablosu', 'Show Team Equipment': 'Takım ekipmanı', 'Toggle Radar Zoom': 'Radar yakınlığı',
  'Choose Team': 'Takım seç', 'Toggle Console': 'Konsol', 'Player Ping': 'İşaretle', 'Radio Message': 'Telsiz', 'Team Message': 'Takıma yaz', 'Chat Message': 'Herkese yaz', 'Use Microphone': 'Mikrofon'
};
const KEYS = { 'space mwheelup mwheeldown': 'boşluk, tekerlek', mouse1: 'sol tık', mouse2: 'sağ tık', mouse3: 'orta tık', downarrow: 'aşağı ok' };
let settings, active = 'Mouse';
const tabs = $('#ayarSekme'), rows = $('#ayarlar');

function showGroup(name) {
  active = name;
  const isKeys = name === 'Tuş atamaları';
  rows.classList.toggle('two', isKeys);
  rows.replaceChildren(...settings.groups.find(([g]) => g === name)[1].map(([key, value], n) => {
    const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = TR[key] ?? key;
    if (key.includes('_') || key.startsWith('safezone')) dt.className = 'cmd';
    dd.textContent = isKeys ? KEYS[value] ?? value : TR[value] ?? (/^-?\d+\.\d+$/.test(value) && !dt.className ? value.replace('.', ',') : value);
    row.style.setProperty('--n', n);
    row.append(dt, dd);
    return row;
  }));
  for (const tab of tabs.children) {
    const on = tab.dataset.group === name;
    tab.setAttribute('aria-selected', on);
    tab.tabIndex = on ? 0 : -1;
    if (on) rows.setAttribute('aria-labelledby', tab.id);
  }
}
function renderSettings(data) {
  if (JSON.stringify(data) === JSON.stringify(settings)) return;
  settings = data;
  const mouse = new Map(data.groups.find(([g]) => g === 'Mouse')[1]);
  const cm = 360 * 2.54 / (Number(mouse.get('eDPI')) * Number(mouse.get('m_yaw')));
  if (Number.isFinite(cm) && cm > 0) fullTurn = cm;
  $('#turCm').textContent = tr(fullTurn, 2) + ' cm';
  root.style.setProperty('--cm', fullTurn > 12 ? fullTurn / 10 : fullTurn); // uzun cetvelde büyük çizgi 10 cm
  for (const dd of $$('#rakamlar dd')) dd.textContent = mouse.get(dd.dataset.key).replace('.', ',');
  for (const b of $$('.copy')) $('code', b).textContent = data[b.dataset.copy];
  tabs.replaceChildren(...data.groups.map(([group], n) => {
    const tab = document.createElement('button');
    Object.assign(tab, { id: 'sekme' + n, textContent: TR[group] ?? group, onclick: () => showGroup(group) });
    tab.dataset.group = group;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', 'ayarlar');
    return tab;
  }));
  showGroup(data.groups.some(([g]) => g === active) ? active : 'Mouse');
}
tabs.addEventListener('keydown', e => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const list = [...tabs.children], next = list.at((list.indexOf(document.activeElement) + step) % list.length);
  next.focus(); next.click();
});
async function load(url) {
  const r = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('Ayarlar HTTP ' + r.status);
  renderSettings(await r.json());
}
// Botun commit'leri GitHub Pages'i yeniden kurmaz; en güncel hâli depodan oku
const refresh = () => load('https://raw.githubusercontent.com/EtliBiftek/About/main/settings.json').catch(() => {
  if (!settings) $('dt', rows).textContent = 'Ayarlar şu an açılmıyor, settings.gg profilimden bakabilirsin';
});
load('settings.json').catch(() => {}).finally(() => {
  if (!location.hostname.endsWith('github.io')) return;
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 900000);
});

/* Kopyalama */
async function copy(text) {
  try { await navigator.clipboard.writeText(text); say('Kopyalandı'); return true; } catch { return false; }
}
for (const b of $$('.copy')) b.onclick = async () => {
  const label = $('span', b), icon = $('use', b), old = label.dataset.old ??= label.textContent;
  const ok = await copy($('code', b).textContent);
  label.textContent = ok ? 'Kopyalandı' : 'Kopyalanamadı';
  b.classList.toggle('ok', ok);
  if (ok) icon.setAttribute('href', '#i-check-circle');
  clearTimeout(b.timer);
  b.timer = setTimeout(() => { label.textContent = old; b.classList.remove('ok'); icon.setAttribute('href', '#i-copy'); }, 1600);
};
$('#eposta').onclick = async e => {
  e.preventDefault();
  const label = $('#eposta span');
  if (!await copy('official.pifo@gmail.com')) { location.href = $('#eposta').href; return; }
  label.textContent = 'Kopyalandı';
  setTimeout(() => { label.textContent = 'E-posta'; }, 1600);
};

/* Anakart: seçilen parçanın takıldığı yer aydınlanır */
const board = $('#kart'), figure = $('.part'), items = $$('#parcalar li');
let picked = 0, hands = false, swap;
function pick(n) {
  picked = n;
  const slot = items[n].dataset.slot;
  items.forEach((li, i) => li.classList.toggle('on', i === n));
  board.dataset.on = slot;
  clearTimeout(swap);
  if (slot === 'board') return;
  figure.classList.add('swap');
  swap = setTimeout(() => {
    $('img', figure).src = `img/${slot.replace(/\d/, '')}.webp`;
    figure.classList.remove('swap');
  }, 220);
}
items.forEach((li, n) => {
  li.onpointerenter = () => { hands = true; pick(n); };
  li.onfocusin = () => { hands = true; pick(n); };
});
pick(0);
let boardSeen = false;
new IntersectionObserver(([e]) => { boardSeen = e.isIntersecting; }, { threshold: .4 }).observe(board);
if (!calm) setInterval(() => { if (boardSeen && !hands && !document.hidden) pick((picked + 1) % items.length); }, 2600);

/* Belgeler */
const dialog = $('dialog');
for (const b of $$('[data-belge]')) b.onclick = () => {
  for (const a of $$('article', dialog)) a.hidden = a.id !== b.dataset.belge;
  $('#belgeBaslik').textContent = $('#' + b.dataset.belge).dataset.baslik;
  dialog.showModal();
  dialog.scrollTop = 0;
};
$('#kapat').onclick = () => dialog.close();
dialog.onclick = e => {
  const r = dialog.getBoundingClientRect();
  if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
};

/* Girişler ve camdaki ışık */
const seen = new IntersectionObserver(list => {
  list.filter(e => e.isIntersecting).forEach((e, n) => {
    e.target.style.setProperty('--n', Math.min(n, 5));
    e.target.classList.add('in');
    seen.unobserve(e.target);
  });
}, { rootMargin: '0px 0px -8% 0px' });
$$('[data-reveal]').forEach(el => seen.observe(el));
addEventListener('pointermove', e => {
  const g = e.target.closest?.('.glass');
  if (!g) return;
  const r = g.getBoundingClientRect();
  g.style.setProperty('--mx', e.clientX - r.left + 'px');
  g.style.setProperty('--my', e.clientY - r.top + 'px');
}, { passive: true });

/* Tur: kaydırma konumu bakış açısına çevrilir */
const stops = $$('[data-aci]').map(el => ({ el, angle: Number(el.dataset.aci), y: 0 }));
const nav = $$('.links a'), ruler = $('.ruler');
const ease = t => t * t * (3 - 2 * t);
const clamp = x => Math.min(1, Math.max(0, x));
function measure() {
  const max = root.scrollHeight - innerHeight;
  for (const s of stops) s.y = Math.min(max, s.el.getBoundingClientRect().top + scrollY);
}
function look() {
  let i = stops.findLastIndex(s => scrollY >= s.y - 1);
  if (i < 0) i = 0;
  const a = stops[i], b = stops[i + 1];
  const t = b ? clamp((scrollY - a.y) / Math.max(1, b.y - a.y)) : 0;
  const near = b && scrollY > b.y - innerHeight * .5 ? i + 1 : i;
  nav.forEach(l => l.hash === '#' + stops[near].el.id ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
  // İçerik üste gelince salon kararır
  const into = ease(clamp((scrollY - a.y) / innerHeight / .7 - .15)), out = b ? ease(clamp(1 - (b.y - scrollY) / innerHeight / .7)) : 0;
  return { angle: b ? a.angle + (b.angle - a.angle) * (t * .55 + ease(t) * .45) : a.angle, near: stops[near].angle, dim: 1 - .76 * into * (1 - out) };
}
function drawRuler(angle) {
  const p = clamp(angle / 360);
  ruler.style.setProperty('--p', p);
  ruler.classList.toggle('end', p > .9);
  $('#cetvel').textContent = tr(p * fullTurn, 2) + ' cm';
}
new ResizeObserver(measure).observe(document.body);
measure();

/* Sahne */
const canvas = $('#arena');
let scene;
try {
  scene = (await import('./scene.js')).createScene(canvas);
} catch (error) {
  console.warn('3B sahne açılamadı:', error);
  root.classList.add('no-gl');
}

let yaw = look().angle, dim = 1, sway = 0, lift = 0, px = 0, py = 0;
let trying = false, tryAngle = 0, tryX = 0;
const state = { power: 1, lit: 1, yaw, dim, sway: 0, lift: 0, frozen: calm };

if (calm || !scene) {
  const still = () => {
    const now = look();
    drawRuler(now.near);
    scene?.frame(0, { ...state, yaw: now.near, dim: now.dim });
  };
  addEventListener('scroll', still, { passive: true });
  addEventListener('resize', () => { scene?.resize(); measure(); still(); });
  still();
} else {
  addEventListener('resize', () => { scene.resize(); measure(); });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
  }, { passive: true });
  const start = performance.now();
  let last = start, slow = 0;
  const tick = now => {
    const dt = Math.min(.05, (now - last) / 1000), t = (now - start) / 1000, k = 1 - Math.exp(-dt * 6);
    // Yavaş ekran kartında çözünürlüğü kademeli düşür
    slow = now - last > 24 && now - last < 200 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45) { slow = 0; scene.lighter(); }
    last = now;
    const to = look();
    yaw += (to.angle - yaw) * k;
    dim += ((trying ? 1 : to.dim) - dim) * k;
    sway += ((trying ? 0 : -px * 3) - sway) * k * .5;
    lift += ((trying ? 0 : py * .012) - lift) * k * .5;
    if (!trying && tryAngle) { tryAngle -= tryAngle * k; if (Math.abs(tryAngle) < .01) tryAngle = 0; }
    scene.frame(dt, { power: ease(clamp(t / 2.4)), lit: clamp((t - .9) / 1.3), yaw: yaw + tryAngle, dim, sway, lift, frozen: false });
    drawRuler(yaw);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* Hassasiyet denemesi: aynı santim, ziyaretçinin DPI'ında aynı açı */
$('#dene').onclick = async () => {
  try {
    await canvas.requestPointerLock({ unadjustedMovement: true });
  } catch {
    try { await canvas.requestPointerLock(); } catch {
      const label = $('#dene span');
      say(label.textContent = 'Tarayıcın izin vermedi');
      setTimeout(() => { label.textContent = 'Benim hassasiyetimle dön'; }, 2000);
    }
  }
};
document.addEventListener('pointerlockchange', () => {
  trying = document.pointerLockElement === canvas;
  root.classList.toggle('trying', trying);
  $('main').inert = trying;
  if (trying) { tryX = 0; tryAngle = 0; showTrial(); } else tryAngle %= 360;
});
document.addEventListener('mousemove', e => {
  if (!trying) return;
  const cm = e.movementX * 2.54 / Number($('input[name=dpi]:checked').value);
  tryX += cm;
  tryAngle -= cm / fullTurn * 360;
  showTrial();
});
function showTrial() {
  $('#denemeAci').textContent = Math.round(Math.abs(tryX) / fullTurn * 360) + '°';
  $('#denemeCm').textContent = tr(Math.abs(tryX), 2) + ' cm';
}
