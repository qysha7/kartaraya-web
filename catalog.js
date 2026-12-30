// kartaraya.id - katalog. Harga di bawah adalah USULAN; ubah sesuai keputusan Anda.
const PLANS = [
  { key: 'mini', name: 'Mini', price: 199000, note: 'Acara kecil',
    items: ['Sampai 30 tamu', '10 foto per tamu', 'Ucapan dan galeri', '1 koleksi tema', 'Album tersimpan 30 hari'] },
  { key: 'signature', name: 'Signature', price: 499000, note: 'Paling lengkap untuk pernikahan', top: true,
    items: ['Sampai 200 tamu', '15 foto per tamu', 'Mode Reveal dan moderasi', 'Desain kartu QR', 'Album tersimpan 6 bulan'] },
  { key: 'custom', name: 'Custom', price: 1000000, from: true, note: 'Sesuai identitas acara',
    items: ['Jumlah tamu sesuai kebutuhan', 'Voice note dan PIN album', 'Desain mengikuti identitas Anda', 'Mode Reveal dan moderasi', 'Album tersimpan 12 bulan'] }
];
// skip = paket yang sudah termasuk fitur ini
const ADDONS = [
  { name: 'Voice note', price: 100000, skip: ['custom'] },
  { name: 'Perpanjangan arsip 6 bulan', price: 75000 },
  { name: 'e-Book kenangan', price: 150000 },
  { name: 'Custom branding penuh', price: 250000, skip: ['custom'] },
  { name: 'Panel moderasi', price: 50000, skip: ['signature', 'custom'] },
  { name: 'Kartu QR cetak (10 lembar, di luar ongkir)', price: 150000 }
];

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const rp = n => 'Rp' + n.toLocaleString('id-ID');

loadFonts();

Object.entries(THEMES).forEach(([key, t]) => {
  const art = el('article', { className: 'look', id: 'tema-' + key });
  const dl = el('dl');
  [['Cocok', t.fit], ['Filter', t.filters.join(', ')], ['Huruf', t.fonts.join(' + ')]].forEach(([a, b]) => dl.append(el('dt', { textContent: a }), el('dd', { textContent: b })));
  const dots = el('div', { className: 'dots' });
  [0, 4, 2, 1].forEach(i => { const d = el('i', { title: t.colors[i] }); d.style.background = t.colors[i]; dots.append(d); });
  const frame = el('div', { className: 'framed' });
  frame.setAttribute('role', 'img'); frame.setAttribute('aria-label', 'Ilustrasi suasana tema ' + t.name);
  art.append(
    el('div', { className: 'visual' }, frame),
    el('div', { className: 'info' },
      el('p', { className: 'eyebrow', textContent: t.no + ' / 08 · ' + t.tag }),
      el('h3', { textContent: t.name }),
      el('p', { className: 'sub', textContent: t.sub }),
      dots, dl,
      el('p', { className: 'actions' },
        el('a', { className: 'btn', href: 'index.html?theme=' + key, textContent: 'Coba demo' }),
        el('a', { className: 'btn ghost', href: '#pesan', textContent: 'Pilih koleksi ini', onclick: () => { $('oTheme').value = key; } }))));
  applyTheme(art, key);
  $('collections').append(art);
  $('oTheme').add(new Option(t.no + ' · ' + t.name, key));
});

PLANS.forEach(p => {
  $('plans').append(el('div', { className: 'plan' + (p.top ? ' top' : '') },
    el('h3', { textContent: p.name }),
    el('p', { textContent: p.note }),
    el('p', { className: 'price', textContent: (p.from ? 'mulai ' : '') + rp(p.price) }),
    el('ul', {}, ...p.items.map(x => el('li', { textContent: x }))),
    el('a', { className: 'btn', href: '#pesan', textContent: 'Pilih ' + p.name, onclick: () => { $('oPlan').value = p.key; drawAddons(); } })));
  $('oPlan').add(new Option(p.name + ' · ' + (p.from ? 'mulai ' : '') + rp(p.price), p.key));
});
$('oPlan').value = 'signature';

function drawAddons() {
  const plan = $('oPlan').value;
  ADDONS.forEach(a => {
    const off = (a.skip || []).includes(plan);
    a.box.disabled = off; if (off) a.box.checked = false;
    a.tag.textContent = off ? 'sudah termasuk' : '+' + rp(a.price);
  });
  stale();
}
ADDONS.forEach(a => {
  a.box = el('input', { type: 'checkbox', onchange: () => stale() });
  a.tag = el('span');
  $('addons').append(el('li', {}, el('label', {}, a.box, a.name), a.tag));
});

let summary = '';
function stale() {
  if (!summary) return;
  summary = ''; $('text').textContent = 'Pilihan berubah. Buat ringkasan lagi.'; $('total').textContent = '';
  $('send').hidden = true; $('copy').hidden = true; $('orderMsg').textContent = '';
}
$('oPlan').onchange = drawAddons;
['oName', 'oEvent', 'oDate', 'oTheme'].forEach(id => $(id).addEventListener('input', stale));
drawAddons();

$('order').onsubmit = e => {
  e.preventDefault();
  const plan = PLANS.find(p => p.key === $('oPlan').value), picks = ADDONS.filter(a => a.box.checked);
  const total = picks.reduce((s, a) => s + a.price, plan.price);
  summary = ['Halo kartaraya.id, saya ingin memesan.', 'Nama: ' + $('oName').value.trim(), 'Acara: ' + $('oEvent').value.trim(),
    'Tanggal: ' + niceDate($('oDate').value), 'Koleksi: ' + THEMES[$('oTheme').value].name, 'Paket: ' + plan.name,
    'Tambahan: ' + (picks.map(a => a.name).join(', ') || '-')].join('\n');
  const est = (plan.from ? 'Estimasi mulai ' : 'Estimasi ') + rp(total);
  $('text').textContent = summary; $('total').textContent = est;
  const full = summary + '\n' + est;
  const wa = CONFIG.whatsapp.replace(/\D/g, '');
  $('send').href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(full) : CONFIG.instagram;
  $('send').textContent = wa ? 'Kirim via WhatsApp' : 'Buka Instagram';
  $('send').hidden = false; $('copy').hidden = false;
  $('orderMsg').textContent = wa ? '' : 'Salin ringkasan ini, lalu kirim lewat DM Instagram.';
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(summary + '\n' + $('total').textContent); $('orderMsg').textContent = 'Ringkasan disalin.'; }
  catch (e) { $('orderMsg').textContent = 'Tidak bisa menyalin otomatis. Blok teks ringkasan lalu salin.'; }
};
