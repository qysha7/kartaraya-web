// kartaraya.id - demo. Semua data disimpan di browser pengunjung (localStorage).
const $ = id => document.getElementById(id);
const KEY = 'kartaraya-demo';
// Di dalam pratinjau claude.ai, unduhan diblokir, jadi tombol unduh disembunyikan.
const PREVIEW = !!window.claude;

const FILTERS = { Asli: 'none', Hangat: 'sepia(.35) saturate(1.2)', Analog: 'sepia(.2) contrast(.9) brightness(1.08)', 'Hitam putih': 'grayscale(1)' };
const QUICK = ['Selamat berbahagia!', 'Semoga langgeng sampai tua.', 'Senang bisa hadir!'];
const SAMPLES = [
  { n: 'Contoh: Rani', t: 'Selamat menempuh hidup baru!' },
  { n: 'Contoh: Dito', t: 'Bahagia selalu, kalian berdua.' }
];
const fresh = () => ({ name: '', photos: [], reveal: false, event: 'Pernikahan Ayu & Bima', skin: 'warm', max: 5 });
let S = fresh();
let raw = null;          // foto yang sedang dipilih
let filter = 'Asli';
let hostMode = false;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { $('camMsg').textContent = 'Penyimpanan browser penuh. Foto hanya tampil sampai halaman ditutup.'; } };
const mine = () => S.photos.filter(p => p.n === S.name).length;

/* ---------- Foto ---------- */
function render(img, f) {
  const k = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, c.width, c.height);
  // Filter dihitung per piksel supaya jalan juga di Safari/iPhone.
  if (f !== 'Asli') {
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      let r = p[i], g = p[i + 1], b = p[i + 2];
      const y = .3 * r + .59 * g + .11 * b;
      if (f === 'Hitam putih') r = g = b = y;
      if (f === 'Hangat') { r = r * 1.08 + 8; g = g * 1.01; b = b * .86; }
      if (f === 'Analog') { r = r * .88 + 28; g = g * .86 + 24; b = b * .8 + 24; }
      p[i] = r; p[i + 1] = g; p[i + 2] = b;
    }
    x.putImageData(d, 0, 0);
  }
  return c.toDataURL('image/jpeg', .72);
}
function preview() {
  const d = $('drop'); d.textContent = '';
  const el = document.createElement(raw ? 'img' : 'p');
  if (raw) { el.src = render(raw, filter); el.alt = 'Pratinjau fotomu'; } else el.textContent = 'Belum ada foto';
  d.append(el);
}

/* ---------- Galeri ---------- */
function button(text, onClick) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = onClick; return b;
}
function card(p, i) {
  const f = document.createElement('figure'); f.className = 'card' + (p.off ? ' hiddenByHost' : '');
  const m = document.createElement(p.src ? 'img' : 'div');
  if (p.src) { m.src = p.src; m.alt = 'Foto dari ' + p.n; } else m.className = 'ph';
  const c = document.createElement('figcaption'), b = document.createElement('b');
  b.textContent = p.n;
  c.append(b, document.createElement('br'), S.reveal && !hostMode ? 'Terbuka besok pagi' : p.t);
  if (hostMode && i !== undefined) {
    c.append(document.createElement('br'),
      button(p.off ? 'Tampilkan' : 'Sembunyikan', () => { p.off = !p.off; save(); draw(); }), ' ',
      button('Hapus', () => { S.photos.splice(i, 1); save(); draw(); }));
  }
  f.append(m, c); return f;
}

/* ---------- Kartu QR ---------- */
let qrSvg = '';
function drawQR() {
  const box = $('qr');
  if (!window.qrcode) { box.textContent = 'QR gagal dimuat'; return; }
  try {
    const q = qrcode(0, 'M');
    q.addData(unescape(encodeURIComponent($('link').value.trim() || 'https://instagram.com/kartaraya.id')));
    q.make();
    qrSvg = q.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
    box.innerHTML = qrSvg; $('qrMsg').textContent = '';
  } catch (e) { $('qrMsg').textContent = 'Tautan terlalu panjang. Pakai tautan yang lebih pendek.'; }
}

/* ---------- Penghitung paket (harga perkiraan) ---------- */
const rp = n => 'Rp' + n.toLocaleString('id-ID');
function calc() {
  const guests = +$('guests').value || 0, cards = Math.max(0, +$('cards').value || 0);
  const reveal = $('cReveal').checked, voice = $('cVoice').checked, book = $('cBook').checked;
  let name = 'Mini', price = 199000, rows = [];
  if (guests > 200) { name = 'Custom'; price = 1000000; }
  else if (guests > 30 || reveal) { name = 'Signature'; price = 499000; }
  if (voice && name !== 'Custom') rows.push(['Voice note', 100000]);
  if (book) rows.push(['e-Book ucapan', 150000]);
  if (cards) rows.push([cards + ' kartu QR', cards * 15000]);
  const total = rows.reduce((a, r) => a + r[1], price);
  $('result').innerHTML = '<p>Rekomendasi</p><h2>' + name + '</h2>' +
    '<p>' + (name === 'Custom' ? 'Mulai ' : '') + rp(price) + '</p>' +
    rows.map(r => '<p>+ ' + r[0] + ': ' + rp(r[1]) + '</p>').join('') +
    '<h3 style="margin-top:18px">Perkiraan ' + (name === 'Custom' ? 'mulai ' : '') + rp(total) + '</h3>' +
    '<p style="margin-top:8px;font-size:15px">Belum termasuk ongkir. Konfirmasi lewat DM @kartaraya.id.</p>';
}

/* ---------- Tampilan ---------- */
function draw() {
  $('join').hidden = !!S.name; $('cam').hidden = !S.name;
  $('halo').textContent = 'Halo, ' + S.name;
  document.querySelectorAll('.evName').forEach(e => e.textContent = S.event);
  document.querySelectorAll('[data-skin]').forEach(e => e.dataset.skin = S.skin);
  $('skin').value = S.skin; $('max').value = S.max;
  if (document.activeElement !== $('evInput')) $('evInput').value = S.event;

  const left = Math.max(0, S.max - mine());
  $('quota').innerHTML = '';
  for (let i = 0; i < S.max; i++) { const e = document.createElement('i'); if (i >= left) e.className = 'used'; $('quota').append(e); }
  $('sisa').textContent = 'Sisa jepretan: ' + left + ' dari ' + S.max;
  $('pick').disabled = left < 1;

  $('host').hidden = !hostMode;
  $('tabHost').setAttribute('aria-pressed', hostMode); $('tabGuest').setAttribute('aria-pressed', !hostMode);
  const g = $('grid'); g.textContent = ''; g.classList.toggle('locked', S.reveal && !hostMode);
  S.photos.map((p, i) => [p, i]).reverse().filter(([p]) => hostMode || !p.off).forEach(([p, i]) => g.append(card(p, i)));
  SAMPLES.forEach(p => g.append(card(p)));

  const shown = S.photos.filter(p => !p.off);
  $('sFoto').textContent = shown.length;
  $('sTamu').textContent = new Set(shown.map(p => p.n)).size;
  $('sUcap').textContent = shown.filter(p => p.t !== 'Tanpa ucapan').length;

  $('reveal').textContent = S.reveal ? 'Buka foto sekarang' : 'Aktifkan Mode Reveal';
  $('reveal').setAttribute('aria-pressed', S.reveal);
  countdown();
}
function countdown() {
  const n = $('revealNote'); n.hidden = !S.reveal; if (!S.reveal) return;
  const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(7, 0, 0, 0);
  const m = Math.floor((t - Date.now()) / 60000);
  n.textContent = 'Foto terbuka dalam ' + Math.floor(m / 60) + ' jam ' + (m % 60) + ' menit (simulasi, besok 07.00).';
}
setInterval(countdown, 30000);

/* ---------- Interaksi ---------- */
$('join').onsubmit = e => {
  e.preventDefault();
  const n = $('nama').value.trim();
  if (!n) { $('joinMsg').textContent = 'Isi namamu dulu.'; return; }
  S.name = n; save(); draw();
};
$('out').onclick = () => { S.name = ''; $('nama').value = ''; save(); draw(); };
$('pick').onclick = () => $('file').click();
$('file').onchange = () => {
  const f = $('file').files[0]; if (!f) return;
  const u = URL.createObjectURL(f), img = new Image();
  img.onload = () => { raw = img; URL.revokeObjectURL(u); preview(); $('camMsg').textContent = ''; };
  img.onerror = () => { URL.revokeObjectURL(u); $('camMsg').textContent = 'Foto tidak bisa dibuka. Pilih file JPG atau PNG.'; };
  img.src = u; $('file').value = '';
};
$('cam').onsubmit = e => {
  e.preventDefault();
  if (mine() >= S.max) { $('camMsg').textContent = 'Kuota fotomu sudah habis.'; return; }
  if (!raw) { $('camMsg').textContent = 'Pilih foto dulu.'; return; }
  S.photos.push({ n: S.name, t: $('ucapan').value.trim() || 'Tanpa ucapan', src: render(raw, filter) });
  raw = null; $('ucapan').value = ''; $('camMsg').textContent = 'Terkirim. Lihat di galeri.';
  preview(); save(); draw();
};
Object.keys(FILTERS).forEach(k => {
  const b = button(k, () => {
    filter = k; preview();
    [...$('filters').children].forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  b.setAttribute('aria-pressed', k === filter); $('filters').append(b);
});
QUICK.forEach(q => $('quick').append(button(q, () => { $('ucapan').value = q; })));

$('tabGuest').onclick = () => { hostMode = false; draw(); };
$('tabHost').onclick = () => { hostMode = true; draw(); };
$('evInput').oninput = () => { S.event = $('evInput').value; save(); draw(); };
$('skin').onchange = () => { S.skin = $('skin').value; save(); draw(); };
$('max').onchange = () => { S.max = +$('max').value; save(); draw(); };
$('reveal').onclick = () => { S.reveal = !S.reveal; save(); draw(); };
$('reset').onclick = () => { S = fresh(); raw = null; $('nama').value = ''; $('ucapan').value = ''; preview(); save(); draw(); };

$('zip').onclick = async () => {
  const list = S.photos.filter(p => !p.off);
  if (!list.length || !window.JSZip) { $('hostMsg').textContent = list.length ? 'Pembuat ZIP gagal dimuat.' : 'Belum ada foto untuk diunduh.'; return; }
  const z = new JSZip();
  list.forEach((p, i) => z.file('foto-' + (i + 1) + '.jpg', p.src.split(',')[1], { base64: true }));
  z.file('ucapan.txt', list.map((p, i) => (i + 1) + '. ' + p.n + ': ' + p.t).join('\n'));
  download(await z.generateAsync({ type: 'blob' }), 'album-kartaraya.zip');
};
$('dl').onclick = () => download(new Blob([qrSvg], { type: 'image/svg+xml' }), 'qr-acara.svg');
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
if (PREVIEW) {
  $('zip').hidden = true; $('dl').hidden = true;
}

$('link').oninput = drawQR;
['guests', 'cards', 'cReveal', 'cVoice', 'cBook'].forEach(id => $(id).oninput = calc);

/* ---------- Mulai ---------- */
function start(data) {
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  if (data && data.photos) Object.assign(S, data);
  if (!Array.isArray(S.photos)) S.photos = [];
  preview(); draw(); drawQR(); calc();
}
window.claude?.hot?.snapshot(() => S);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
