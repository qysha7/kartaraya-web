// kartaraya.id - demo. Data disimpan di browser ini saja (bukan server).
const $ = id => document.getElementById(id);
const all = s => [...document.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const isGuest = params.get('mode') === 'guest';
const fromUrl = THEMES[params.get('theme')] ? params.get('theme') : null;
const KEY = 'kartaraya-v6' + (isGuest ? '-guest' : '');

const fresh = () => ({ name: '', couple: CONFIG.couple, date: CONFIG.date, theme: fromUrl || 'ivory', quota: 5, reveal: false, posts: [] });
let S = fresh();
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
if (fromUrl) S.theme = fromUrl;
if (!THEMES[S.theme]) S.theme = 'ivory';
if (isGuest) {
  S.couple = (params.get('event') || S.couple).slice(0, 40);
  S.date = params.get('date') || S.date;
  S.quota = +params.get('quota') || S.quota;
  S.reveal = params.get('reveal') === '1';
}

// Ukuran kamera: lebar / tinggi. 0 = mengisi layar. Tambah atau hapus di sini.
const RATIOS = { '3:4': 3 / 4, '1:1': 1, '9:16': 9 / 16, '4:3': 4 / 3, 'Penuh': 0 };
let ratio = '3:4', flash = false, firing = false;
let view = 'welcome', source = null, shot = '', filter = 'Asli', show = 'all';
let stream = null, facing = 'user', mirror = true, timer = 0, counting = null, request = 0;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch (e) { return false; }
}
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const used = () => S.posts.filter(p => p.name === S.name && p.img).length;

/* ---------- Filter: dihitung per piksel agar hasilnya sama di semua HP ---------- */
const LOOKS = {
  'Asli': {}, 'Hangat': { sepia: .25, sat: 1.15, bri: 1.04 }, 'Analog': { sepia: .3, con: .88, sat: .85 },
  'B&W': { gray: 1, con: 1.05 }, 'Soft': { bri: 1.08, con: .9, sat: .92 }, 'Velvet': { sepia: .15, sat: 1.25, con: 1.08, bri: .96 },
  'Film': { sepia: .28, con: 1.05, sat: .9 }, 'Grain': { sepia: .18, con: 1.08, grain: 26 }, 'Bleue': { sat: .8, bri: 1.04, blue: 14 },
  'Editorial': { gray: 1, con: 1.3 }, 'Garden': { sat: 1.18, bri: 1.03, green: 8 }, 'Adat': { sat: 1.3, con: 1.08, sepia: .12 },
  'Emas': { sepia: .45, sat: 1.25, bri: 1.04 }, 'Noir': { gray: .7, con: 1.2, bri: .88 }, 'Gold': { sepia: .42, con: 1.06 }
};
const cssLook = name => { const f = LOOKS[name]; return `grayscale(${f.gray || 0}) sepia(${f.sepia || 0}) saturate(${f.sat || 1}) contrast(${f.con || 1}) brightness(${f.bri || 1})`; };
function applyPixels(ctx, w, h, name) {
  if (name === 'Asli') return;
  const f = LOOKS[name], img = ctx.getImageData(0, 0, w, h), d = img.data;
  const sep = f.sepia || 0, gray = f.gray || 0, sat = f.sat || 1, con = f.con || 1, bri = f.bri || 1;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const l = .2126 * r + .7152 * g + .0722 * b;
    r += (l - r) * gray; g += (l - g) * gray; b += (l - b) * gray;
    if (sep) {
      const sr = .393 * r + .769 * g + .189 * b, sg = .349 * r + .686 * g + .168 * b, sb = .272 * r + .534 * g + .131 * b;
      r += (sr - r) * sep; g += (sg - g) * sep; b += (sb - b) * sep;
    }
    const m = .2126 * r + .7152 * g + .0722 * b;
    r = m + (r - m) * sat; g = m + (g - m) * sat; b = m + (b - m) * sat;
    r = ((r - 128) * con + 128) * bri; g = ((g - 128) * con + 128) * bri; b = ((b - 128) * con + 128) * bri;
    const n = f.grain ? (Math.random() - .5) * f.grain * 2 : 0;
    d[i] = r + n; d[i + 1] = g + n + (f.green || 0); d[i + 2] = b + n + (f.blue || 0);
  }
  ctx.putImageData(img, 0, 0);
}
function makeShot() {
  const w = source.width, h = source.height, k = Math.min(1, 1200 / Math.max(w, h));
  const c = el('canvas', { width: Math.round(w * k), height: Math.round(h * k) });
  const x = c.getContext('2d');
  x.drawImage(source, 0, 0, c.width, c.height);
  applyPixels(x, c.width, c.height, filter);
  return c.toDataURL('image/jpeg', .82);
}

/* ---------- Kamera ---------- */
function stopCamera() {
  request++; clearInterval(counting); counting = null; $('count').hidden = true; firing = false; $('flashLight').hidden = true;
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; $('video').hidden = true; $('video').srcObject = null; document.querySelector('.hint').hidden = false;
}
async function startCamera() {
  stopCamera(); const mine = request;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 } }, audio: false });
    if (mine !== request || view !== 'camera') { s.getTracks().forEach(t => t.stop()); return; }
    stream = s; $('video').srcObject = s; $('video').hidden = false; document.querySelector('.hint').hidden = true;
    liveLook(); $('camMsg').textContent = '';
    if (flash) flashInfo();
  } catch (e) {
    if (mine === request) $('camMsg').textContent = 'Kamera tidak bisa dibuka. Pakai tombol Upload atau Kamera HP.';
  }
}
function liveLook() {
  $('video').style.filter = cssLook(filter);
  $('video').style.transform = mirror ? 'scaleX(-1)' : 'none';
  $('mirror').setAttribute('aria-pressed', mirror);
  $('mirror').querySelector('span').textContent = 'Mirror ' + (mirror ? 'ON' : 'OFF');
}
// Potong tengah sesuai ukuran yang dipilih
function crop(w, h, r) {
  const cw = r && w / h > r ? Math.round(h * r) : w, ch = r && w / h < r ? Math.round(w / r) : h;
  return [Math.round((w - cw) / 2), Math.round((h - ch) / 2), cw, ch];
}
function drawRatios() {
  $('finder').classList.toggle('full', !RATIOS[ratio]);
  $('finder').style.setProperty('--r', RATIOS[ratio] || 1);
  $('ratios').replaceChildren(...Object.keys(RATIOS).map(name => {
    const b = el('button', { type: 'button', textContent: name, onclick: () => { ratio = name; drawRatios(); } });
    b.setAttribute('aria-pressed', name === ratio); return b;
  }));
}
function capture() {
  const v = $('video'); if (!v.videoWidth) return;
  const box = $('finder');
  const [sx, sy, sw, sh] = crop(v.videoWidth, v.videoHeight, RATIOS[ratio] || box.clientWidth / box.clientHeight);
  const c = el('canvas', { width: sw, height: sh }), x = c.getContext('2d');
  if (mirror) { x.translate(c.width, 0); x.scale(-1, 1); }
  x.drawImage(v, sx, sy, sw, sh, 0, 0, sw, sh);
  source = c; go('preview');
}
// Flash: lampu kamera kalau HP mendukung, selain itu layar menyala putih
const videoTrack = () => stream && stream.getVideoTracks()[0];
const hasTorch = () => { const t = videoTrack(); return !!(t && t.getCapabilities && t.getCapabilities().torch); };
async function torch(on) {
  if (!hasTorch()) return false;
  try { await videoTrack().applyConstraints({ advanced: [{ torch: on }] }); return true; }
  catch (e) { return false; }
}
// Beri tahu jenis flash yang dipakai; lampu berkedip sekali kalau tersambung
async function flashInfo() {
  if (!stream) { $('camMsg').textContent = 'Buka kamera untuk menyambungkan flash.'; return; }
  const mine = request;
  if (await torch(true)) {
    $('camMsg').textContent = 'Lampu HP tersambung, menyala saat memotret.';
    await new Promise(r => setTimeout(r, 350));
    if (mine === request && !firing) await torch(false);
  } else {
    $('camMsg').textContent = facing === 'user'
      ? 'Kamera depan: layar yang menyala. Tekan Balik untuk lampu belakang.'
      : 'Lampu tidak bisa dikontrol di perangkat ini: layar yang menyala.';
  }
}
async function shoot() {
  if (!flash) { capture(); return; }
  const mine = request;
  firing = true;
  const lamp = await torch(true);
  if (mine !== request) return;
  if (!lamp) $('flashLight').hidden = false;
  await new Promise(r => setTimeout(r, 700)); // beri waktu kamera menyesuaikan cahaya
  if (mine !== request) return; // tamu sudah pindah layar
  capture();
}
$('flash').onclick = () => {
  flash = !flash;
  $('flash').setAttribute('aria-pressed', flash);
  $('flash').querySelector('span').textContent = 'Flash ' + (flash ? 'ON' : 'OFF');
  if (flash) flashInfo(); else { torch(false); $('camMsg').textContent = ''; }
};
$('shutter').onclick = () => {
  if (used() >= S.quota) { $('camMsg').textContent = 'Kuota foto Anda sudah habis. Ucapan tetap bisa dikirim.'; return; }
  if (!stream) { startCamera(); return; }
  if (counting || firing) return;
  if (!timer) { shoot(); return; }
  let n = timer; $('count').hidden = false; $('count').textContent = n;
  counting = setInterval(() => {
    n--; $('count').textContent = n;
    if (!n) { clearInterval(counting); counting = null; $('count').hidden = true; shoot(); }
  }, 1000);
};
$('start').onclick = startCamera;
$('mirror').onclick = () => { mirror = !mirror; liveLook(); };
$('switch').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; mirror = facing === 'user'; liveLook(); startCamera(); };
$('timer').onclick = () => { timer = { 0: 3, 3: 5, 5: 10, 10: 0 }[timer]; $('timer').querySelector('span').textContent = timer ? 'Timer ' + timer + 's' : 'Timer OFF'; };
$('upload').onclick = () => $('file').click();
$('native').onclick = () => $('nativeFile').click();
function loadFile(e) {
  const input = e.target, f = input.files[0]; if (!f) return;
  if (used() >= S.quota) { $('camMsg').textContent = 'Kuota foto Anda sudah habis.'; input.value = ''; return; }
  const u = URL.createObjectURL(f), img = new Image();
  img.onload = () => {
    const [sx, sy, sw, sh] = crop(img.width, img.height, RATIOS[ratio]);
    source = el('canvas', { width: sw, height: sh });
    source.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    URL.revokeObjectURL(u); go('preview');
  };
  img.onerror = () => { URL.revokeObjectURL(u); $('camMsg').textContent = 'Foto tidak bisa dibuka. Pilih JPG atau PNG.'; };
  img.src = u; input.value = '';
}
$('file').onchange = loadFile; $('nativeFile').onchange = loadFile;
window.addEventListener('pagehide', stopCamera);

function drawFilters() {
  const list = THEMES[S.theme].filters;
  if (!list.includes(filter)) filter = 'Asli';
  $('filters').replaceChildren(...list.map(name => {
    const i = el('i'); i.style.filter = cssLook(name);
    const b = el('button', { type: 'button', onclick: () => { filter = name; drawFilters(); liveLook(); } }, i, name);
    b.setAttribute('aria-pressed', name === filter); return b;
  }));
}

/* ---------- Galeri ---------- */
const samples = () => [
  { name: 'Contoh: Rani', text: 'Selamat menempuh hidup baru!', img: 'photos/' + THEMES[S.theme].photo + '.webp' },
  { name: 'Contoh: Dito', text: 'Bahagia selalu, kalian berdua.', img: '' }
];
function item(p, moderate) {
  const f = el('figure', { className: 'item' + (p.img ? '' : ' text') + (p.off ? ' off' : '') });
  if (p.img && show !== 'text' || p.img && moderate) f.append(el('img', { src: p.img, alt: 'Foto dari ' + p.name, loading: 'lazy' }));
  const c = el('figcaption', {}, el('b', { textContent: p.name }));
  if (p.text && (show !== 'photo' || moderate)) c.append(el('div', { className: 'words', textContent: p.text }));
  if (moderate) c.append(
    el('button', { type: 'button', textContent: p.off ? 'Tampilkan' : 'Sembunyikan', onclick: () => { p.off = !p.off; save(); render(); } }),
    el('button', { type: 'button', textContent: 'Hapus', onclick: () => { S.posts = S.posts.filter(x => x !== p); save(); render(); } }));
  f.append(c); return f;
}
function drawGallery() {
  const list = [...S.posts].reverse().filter(p => !p.off).concat(samples())
    .filter(p => show === 'photo' ? p.img : show === 'text' ? p.text : true);
  $('grid').replaceChildren(...list.map(p => item(show === 'text' ? { ...p, img: '' } : p)));
  $('grid').classList.toggle('locked', S.reveal);
  $('revealNote').hidden = !S.reveal;
  if (S.reveal) {
    const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(7, 0, 0, 0);
    const m = Math.floor((t - Date.now()) / 60000);
    $('revealNote').textContent = `Album terbuka dalam ${Math.floor(m / 60)} jam ${m % 60} menit (simulasi).`;
  }
}
all('#pills button').forEach(b => b.onclick = () => {
  show = b.dataset.show; all('#pills button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawGallery();
});

/* ---------- Tampilan ---------- */
function go(to) {
  if (to !== 'welcome' && !S.name) to = 'welcome';
  if (to === 'preview') { if (!source) to = 'camera'; else $('shot').src = shot = makeShot(); }
  if (to !== 'camera') stopCamera();
  view = to;
  all('.screen').forEach(s => s.hidden = s.id !== 's-' + to);
  $('s-' + to).scrollTop = 0;
  $('tabs').hidden = !['camera', 'gallery', 'message'].includes(to);
  all('#tabs button').forEach(b => b.dataset.go === to ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  render();
}
function render() {
  const t = THEMES[S.theme];
  applyTheme($('app'), S.theme); applyTheme($('printArea'), S.theme);
  all('.couple').forEach(n => n.textContent = S.couple);
  all('.date').forEach(n => n.textContent = niceDate(S.date));
  all('.theme-sub').forEach(n => n.textContent = t.sub);
  all('.theme-name').forEach(n => n.textContent = t.name);
  all('.coverMono').forEach(n => n.textContent = initials(S.couple));
  $('sideTheme').textContent = t.name + ' · ' + t.sub;
  all('#swatches button').forEach(b => b.setAttribute('aria-pressed', b.dataset.key === S.theme));
  $('left').textContent = 'Sisa ' + Math.max(0, S.quota - used());
  drawFilters(); drawGallery(); drawDash();
}
all('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
$('s-welcome').onsubmit = e => {
  e.preventDefault();
  const n = $('nama').value.trim();
  if (!n) { $('joinMsg').textContent = 'Isi nama Anda dulu.'; return; }
  S.name = n; save(); $('joinMsg').textContent = ''; go('camera');
};
$('ucapan').oninput = () => $('chars').textContent = $('ucapan').value.length;
['Selamat berbahagia!', 'Semoga langgeng.', 'Senang bisa hadir!'].forEach(q =>
  $('quick').append(el('button', { type: 'button', textContent: q, onclick: () => { $('ucapan').value = q; $('ucapan').oninput(); } })));
$('s-message').onsubmit = e => {
  e.preventDefault();
  const text = $('ucapan').value.trim(), img = used() < S.quota ? shot : '';
  if (!text && !img) { $('sendMsg').textContent = 'Tulis ucapan atau ambil foto dulu.'; return; }
  S.posts.push({ name: S.name, text, img });
  if (!save()) { S.posts.pop(); $('sendMsg').textContent = 'Penyimpanan browser penuh. Hapus beberapa foto di dashboard.'; return; }
  shot = ''; source = null; $('ucapan').value = ''; $('chars').textContent = 0; $('sendMsg').textContent = ''; go('thanks');
};

/* ---------- Dashboard ---------- */
function guestURL() {
  const u = new URL('index.html', location.href.split('?')[0]);
  Object.entries({ mode: 'guest', theme: S.theme, event: S.couple, date: S.date, quota: S.quota }).forEach(([k, v]) => u.searchParams.set(k, v));
  if (S.reveal) u.searchParams.set('reveal', '1');
  return u.href;
}
let qrSvg = '';
function drawQR() {
  $('url').value = guestURL();
  if (!window.qrcode) { $('qr').textContent = 'QR butuh koneksi internet.'; return; }
  const q = qrcode(0, 'H');
  q.addData(guestURL()); q.make();
  qrSvg = q.createSvgTag({ cellSize: 6, margin: 12, scalable: true });
  $('qr').innerHTML = qrSvg;
}
function drawDash() {
  if ($('dash').hidden) return;
  $('nGuest').textContent = new Set(S.posts.map(p => p.name)).size;
  $('nPhoto').textContent = S.posts.filter(p => p.img).length;
  $('nText').textContent = S.posts.filter(p => p.text).length;
  if (document.activeElement !== $('couple')) $('couple').value = S.couple;
  $('date').value = S.date; $('theme').value = S.theme; $('quota').value = S.quota; $('reveal').checked = S.reveal;
  document.querySelector('.dash-head').style.backgroundImage = `linear-gradient(90deg,#000c,#0004),url("photos/${THEMES[S.theme].photo}.webp")`;
  const list = [...S.posts].reverse();
  $('modGrid').replaceChildren(...(list.length ? list.map(p => item(p, true)) : [el('p', { textContent: 'Belum ada kiriman. Coba kirim satu dari tampilan tamu.' })]));
  drawQR();
}
function host(on) {
  if (isGuest) return;
  stopCamera(); $('dash').hidden = !on; $('app').hidden = on; $('side').hidden = on;
  if (!on) go(S.name ? 'camera' : 'welcome'); else { render(); scrollTo(0, 0); }
}
$('openHost').onclick = () => host(true);
$('closeHost').onclick = () => host(false);
const setting = (id, key, read) => $(id).addEventListener(id === 'couple' ? 'input' : 'change', () => { S[key] = read($(id)); save(); render(); });
setting('couple', 'couple', n => n.value);
setting('date', 'date', n => n.value);
setting('theme', 'theme', n => n.value);
setting('quota', 'quota', n => +n.value);
setting('reveal', 'reveal', n => n.checked);
all('[data-card]').forEach(b => b.onclick = () => {
  $('card').classList.toggle('land', b.dataset.card === 'land');
  all('[data-card]').forEach(x => x.setAttribute('aria-pressed', x === b));
});
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('url').value); $('hostMsg').textContent = 'Tautan disalin.'; }
  catch (e) { $('url').select(); $('hostMsg').textContent = 'Salin manual dari kolom tautan.'; }
};
$('print').onclick = () => print();
function download(blob, name) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$('svg').onclick = () => { if (qrSvg) download(new Blob([qrSvg], { type: 'image/svg+xml' }), 'qr-acara.svg'); };
$('zip').onclick = async () => {
  const list = S.posts.filter(p => !p.off);
  if (!list.length || !window.JSZip) { $('hostMsg').textContent = list.length ? 'ZIP butuh koneksi internet.' : 'Belum ada kiriman untuk diunduh.'; return; }
  const z = new JSZip();
  list.forEach((p, i) => { if (p.img) z.file(`foto-${i + 1}.jpg`, p.img.split(',')[1], { base64: true }); });
  z.file('ucapan.txt', list.map((p, i) => `${i + 1}. ${p.name}: ${p.text || '(tanpa ucapan)'}`).join('\n'));
  download(await z.generateAsync({ type: 'blob' }), 'album-kartaraya.zip');
  $('hostMsg').textContent = 'Album diunduh.';
};
$('reset').onclick = () => { if (!confirm('Hapus semua foto dan ucapan demo di perangkat ini?')) return; S = fresh(); source = null; shot = ''; save(); render(); };
// Pratinjau claude.ai memblokir unduhan dan cetak
if (window.claude) ['svg', 'zip', 'print'].forEach(id => $(id).hidden = true);

/* ---------- Mulai ---------- */
loadFonts();
Object.entries(THEMES).forEach(([key, t]) => {
  const b = el('button', { type: 'button', title: t.name, onclick: () => { S.theme = key; save(); render(); } });
  b.dataset.key = key; b.setAttribute('aria-label', t.name);
  b.style.background = `linear-gradient(135deg, ${t.colors[0]} 50%, ${t.colors[2]} 50%)`;
  $('swatches').append(b);
  $('theme').add(new Option(t.no + ' · ' + t.name, key));
});
if (isGuest) document.body.classList.add('guest');
$('nama').value = S.name || '';
drawRatios(); liveLook(); go('welcome');
