// kartaraya.id - demo aplikasi tamu. Data disimpan di browser pengunjung.
const CATALOG = 'catalog.html'; // ganti setelah katalog online
const guestMode = new URLSearchParams(location.search).get('mode') === 'guest';
const KEY = 'kartaraya-v4-' + (guestMode ? 'guest-' : 'demo-') + (new URLSearchParams(location.search).get('theme') || '01');

// [no, nama, latar, teks, aksen, teks tombol, font judul, font isi, cocok untuk, kelompok]
const SIGNATURE = {"01": ["Ivory Letters", "The Grand Arch", "CLASSIC WEDDING", "A timeless beginning"], "14": ["Velvet Vows", "Velvet Royale", "VELVET ROYALE", "Sealed with love"], "07": ["Blue Reverie", "Maison Bleue", "MAISON BLEUE", "A day in blue"], "04": ["The Wedding Journal", "The Editorial", "THE WEDDING JOURNAL", "The special edition"], "03": ["Garden Verse", "Secret Garden", "THE SECRET GARDEN", "Love in bloom"], "13": ["Warisan Rasa", "Hulondalo Royale", "WARISAN RASA", "Kenangan dalam tradisi"], "11": ["Afterglow 35", "The Film Roll", "AFTERGLOW / 35", "Every frame matters"], "10": ["Midnight Promise", "Noir Privé", "NOIR PRIVÉ", "An evening to remember"]};
const P = [
  ['01','The Grand Arch','#F6F1E8','#302723','#B99A78','#302723','Cormorant Garamond','DM Sans','Wedding, akad, intimate wedding','Timeless'],
  ['02','Romantic Blush','#FBF3F1','#553D46','#C98591','#2E1F25','Cormorant Garamond','Manrope','Engagement, bridal shower','Timeless'],
  ['03','Secret Garden','#F3F3EB','#34463C','#91A58C','#1F2B24','DM Serif Display','DM Sans','Garden wedding, outdoor','Timeless'],
  ['04','The Editorial','#F7F7F4','#242424','#A7A7A1','#242424','Playfair Display','Manrope','Modern wedding, corporate, wisuda','Timeless'],
  ['05','Terracotta Earth','#F5EDE3','#49352C','#B87355','#FFFFFF','DM Serif Display','Lato','Rustic wedding, acara keluarga','Hangat'],
  ['06','Lavender Romance','#F5F1F8','#443B50','#AA99C1','#2B2433','Cormorant Garamond','Manrope','Sweet seventeen, bridal shower','Timeless'],
  ['07','Maison Bleue','#F1F5F7','#263B4A','#7899AC','#14222C','Playfair Display','Inter','Corporate, wisuda, gala','Timeless'],
  ['08','Butter Cream','#FFF8E8','#493D2D','#D9AD53','#33291C','Fraunces','Nunito Sans','Birthday, baby shower, family day','Hangat'],
  ['09','Playful Pop','#FFF5E9','#29283B','#E87561','#1C1B29','Fraunces','Nunito Sans','Reuni, birthday, graduation','Hangat'],
  ['10','Noir Privé','#1A1715','#F3EDE2','#C9A66B','#1A1715','Cormorant Garamond','Plus Jakarta Sans','Evening wedding, gala dinner','Malam'],
  ['11','The Film Roll','#161618','#EFECE6','#E07A38','#161618','Space Grotesk','IBM Plex Mono','After-party, gigs, disposable POV','Malam'],
  ['12','Midnight Emerald','#14241E','#F2EFE9','#C5A86E','#14241E','Playfair Display','DM Sans','Garden reception malam, formal','Malam'],
  ['13','Hulondalo Royale','#F4ECE0','#3B281B','#8F5E38','#FFFFFF','Cormorant Garamond','Plus Jakarta Sans','Akad adat, siraman, midodareni','Nusantara'],
  ['14','Velvet Royale','#2D1117','#F7ECE6','#D4AE6A','#2D1117','Playfair Display','DM Sans','Adat Minang, Palembang, Batak, Melayu','Nusantara'],
  ['15','Indigo Tenun','#F5F6F8','#1B355B','#3B6291','#FFFFFF','DM Serif Display','Inter','Lamaran wastra, wisuda, gathering','Nusantara'],
  ['16','Eid Sanctuary','#F4F5EE','#1F3B2C','#7C602B','#FFFFFF','Lora','Plus Jakarta Sans','Lebaran, halal bihalal, pengajian','Nusantara'],
  ['17','Festive Holiday','#FAF5EE','#1E3A2F','#9E2A2B','#FFFFFF','Fraunces','DM Sans','Natal, dinner keluarga, tukar kado','Nusantara'],
  ['18','Lunar Lacquer','#FBF5EC','#3D1712','#B23228','#FFFFFF','Playfair Display','DM Sans','Imlek, sangjit, ulang tahun orang tua','Nusantara']
];
const LAYOUTS = { romantic: 'Romantic Soft', editorial: 'Editorial Warm', playful: 'Playful Bold', minimal: 'Clean Minimal', nusantara: 'Nusantara' };
const FILTERS = ['Asli', 'Hangat', 'Analog', 'Hitam putih', 'Soft Glow'];
const QUICK = ['Selamat berbahagia!', 'Semoga langgeng.', 'Senang bisa hadir!'];
const SAMPLES = [
  { n: 'Contoh: Rani', t: 'Selamat menempuh hidup baru!' },
  { n: 'Contoh: Dito', t: 'Bahagia selalu, kalian berdua.' }
];

const $ = id => document.getElementById(id);
const fresh = () => ({ name: '', photos: [], reveal: false, event: 'Ayu & Bima', palette: P.some(p => p[0] === new URLSearchParams(location.search).get('theme')) ? new URLSearchParams(location.search).get('theme') : '01', layout: 'romantic', max: 5, view: 'cam' });
let S = fresh(), raw = null, filter = 'Asli', qrSvg = '';

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { $('camMsg').textContent = 'Penyimpanan penuh. Foto baru hilang jika halaman ditutup.'; }
}
const mine = () => S.photos.filter(p => p.n === S.name).length;
function button(text, onClick) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = text; b.onclick = onClick; return b;
}

/* ---------- Foto ---------- */
const looks = {'Asli':'none','Hangat':'sepia(.24) saturate(1.18) brightness(1.04)','Analog':'sepia(.32) contrast(.86) saturate(.8)','Hitam putih':'grayscale(1)','Soft Glow':'brightness(1.1) contrast(.88) saturate(.9)'};
let mirror = false;
function liveLook(){const v=$('drop').querySelector('video'); if(v){v.style.filter=looks[filter];v.style.transform=mirror?'scaleX(-1)':'none';} $('mirror').setAttribute('aria-pressed',String(mirror));$('mirror').textContent='Mirror: '+(mirror?'ON':'OFF');}
function render(img,f){const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,k=Math.min(1,1600/Math.max(w,h));const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');x.filter=looks[f]||'none';x.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.88);}
function preview() {
  const d = $('drop'); d.textContent = '';
  const el = document.createElement(raw ? 'img' : 'p');
  if (raw) { el.src = render(raw, filter); el.alt = 'Pratinjau fotomu'; }
  else el.textContent = 'Buka kamera atau pilih foto dari galeri';
  d.append(el);
}

/* ---------- Galeri ---------- */
function card(p, i, moderate) {
  const f = document.createElement('figure');
  f.className = 'card' + (p.off ? ' off' : '');
  const m = document.createElement(p.src ? 'img' : 'div');
  if (p.src) { m.src = p.src; m.alt = 'Foto dari ' + p.n; } else m.className = 'ph';
  const c = document.createElement('figcaption'), b = document.createElement('b');
  b.textContent = p.n;
  c.append(b, document.createElement('br'), S.reveal && !moderate ? 'Terbuka besok pagi' : p.t);
  if (moderate) c.append(document.createElement('br'),
    button(p.off ? 'Tampilkan' : 'Sembunyikan', () => { p.off = !p.off; save(); draw(); }),
    button('Hapus', () => { S.photos.splice(i, 1); save(); draw(); }));
  f.append(m, c); return f;
}
function countdown() {
  const n = $('revealNote'); n.hidden = !S.reveal; if (!S.reveal) return;
  const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(7, 0, 0, 0);
  const m = Math.floor((t - Date.now()) / 60000);
  n.textContent = 'Foto terbuka dalam ' + Math.floor(m / 60) + ' jam ' + (m % 60) + ' menit (simulasi, besok 07.00).';
}
setInterval(countdown, 30000);

/* ---------- Tema dan QR ---------- */
const loaded = new Set();
function font(name) {
  if (loaded.has(name)) return; loaded.add(name);
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=' + name.replace(/ /g, '+') + '&display=swap';
  document.head.append(l);
}
function theme() {
  const p = P.find(x => x[0] === S.palette) || P[0], a = $('app');
  const sig = SIGNATURE[p[0]] || ['Kartaraya','Classic','THE CELEBRATION','A moment to remember'];
  document.querySelectorAll('.signature-name').forEach(el=>el.textContent=sig[1]);
  document.querySelector('.cover-title').textContent=sig[2];
  document.querySelector('.coverline').textContent=sig[3];
  document.querySelector('.intro-theme').textContent=sig[0]+' / '+sig[1];
  font(p[6]); font(p[7]);
  [['--bg', p[2]], ['--tx', p[3]], ['--ac', p[4]], ['--on', p[5]], ['--hf', `'${p[6]}', serif`], ['--bf', `'${p[7]}', sans-serif`]]
    .forEach(([k, v]) => a.style.setProperty(k, v));
  a.style.setProperty('--portrait', `url(photos/${['01','The Grand Arch','07','04','03','13','11','10'].includes(p[0]) ? p[0] : '01'}.webp)`); document.body.dataset.palette=p[0]; a.dataset.layout = S.layout; a.dataset.palette = p[0]; document.querySelector('.initials').textContent = S.event.split('&').map(s => s.trim().charAt(0)).join(' & ');
}
function guestURL(){const u=new URL('index.html',location.href);u.searchParams.set('mode','guest');u.searchParams.set('theme',S.palette);u.searchParams.set('event',S.event);return u.href;}
function drawQR() {
  if (!window.qrcode) { $('qr').textContent = 'QR gagal dimuat'; return; }
  try {
    const q = qrcode(0, 'M');
    q.addData(unescape(encodeURIComponent($('link').value.trim() || 'https://instagram.com/kartaraya.id')));
    q.make();
    qrSvg = q.createSvgTag({ cellSize: 8, margin: 32, scalable: true });
    $('qr').innerHTML = qrSvg; $('hostMsg').textContent = '';
  } catch (e) { $('hostMsg').textContent = 'Tautan terlalu panjang.'; }
}

/* ---------- Tampilan ---------- */
function draw() {
  if (guestMode && S.view === "host") S.view = "cam";
  if (S.view !== "cam" || !S.name) stopCamera();
  document.querySelector('[data-go="host"]').hidden = guestMode;
  $("tabs").classList.toggle("guest-tabs", guestMode);
  theme();
  const inside = !!S.name;
  $('join').hidden = inside; $('tabs').hidden = !inside;
  ['cam', 'gallery', 'host'].forEach(v => $(v).hidden = !inside || S.view !== v);
  document.querySelectorAll('[data-go]').forEach(b => b.dataset.go === S.view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  document.querySelectorAll('.evName').forEach(e => e.textContent = S.event);
  $('halo').textContent = 'Halo, ' + S.name;
  if (document.activeElement !== $('evInput')) $('evInput').value = S.event;
  $('palette').value = S.palette; $('layout').value = S.layout; $('max').value = S.max;

  const left = Math.max(0, S.max - mine());
  $('quota').textContent = '';
  for (let i = 0; i < S.max; i++) { const e = document.createElement('i'); if (i >= left) e.className = 'used'; $('quota').append(e); }
  $('sisa').textContent = 'Sisa ' + left + ' dari ' + S.max;
  $('pick').disabled = left < 1;

  const all = S.photos.map((p, i) => [p, i]).reverse();
  const shown = S.photos.filter(p => !p.off);
  $('grid').classList.toggle('locked', S.reveal);
  $('grid').replaceChildren(...all.filter(([p]) => !p.off).map(([p]) => card(p)), ...SAMPLES.map(p => card(p)));
  $('stats').textContent = shown.length + ' foto di perangkat ini, ditambah ' + SAMPLES.length + ' contoh';
  $('modGrid').replaceChildren(...all.map(([p, i]) => card(p, i, true)));
  if (!all.length) $('modGrid').textContent = 'Belum ada foto.';
  $('reveal').textContent = S.reveal ? 'Buka foto sekarang' : 'Aktifkan Mode Reveal';
  $('reveal').setAttribute('aria-pressed', S.reveal);
  countdown();
}

/* ---------- Interaksi ---------- */
$('join').onsubmit = e => {
  e.preventDefault();
  const n = $('nama').value.trim();
  if (!n) { $('joinMsg').textContent = 'Isi namamu dulu.'; return; }
  S.name = n; S.view = 'cam'; save(); draw();
};
$('out').onclick = () => { S.name = ''; $('nama').value = ''; save(); draw(); };
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { S.view = b.dataset.go; save(); draw(); });
let stream = null, facing = 'environment', cameraRequest = 0;
function stopCamera(){ cameraRequest++; if(stream) stream.getTracks().forEach(t=>t.stop()); stream=null; if($('drop').querySelector('video')) preview(); }
async function openCamera(){
 stopCamera(); const request = cameraRequest;
 try { const next = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing}},audio:false});
 if(request!==cameraRequest || S.view!=='cam' || !S.name){next.getTracks().forEach(t=>t.stop());return;}
 stream=next; const v=document.createElement('video'); v.autoplay=true;v.playsInline=true;v.muted=true;v.srcObject=stream; $('drop').replaceChildren(v); raw=null; liveLook(); $('camMsg').textContent='Tekan shutter untuk memotret.';
 } catch(e){if(request===cameraRequest) $('camMsg').textContent='Kamera tidak tersedia atau izin ditolak. Gunakan kamera bawaan HP atau upload galeri.';}
}
$('openCamera').onclick=openCamera; $('mirror').onclick=()=>{mirror=!mirror;liveLook();}; $('retake').onclick=openCamera;
$('switchCamera').onclick=()=>{facing=facing==='environment'?'user':'environment';mirror=facing==='user';liveLook();openCamera();};
$('upload').onclick=()=>{stopCamera();$('file').click();};
$('nativePick').onclick=()=>{stopCamera();$('nativeCamera').click();};
$('pick').onclick=()=>{const v=$('drop').querySelector('video');if(!v){openCamera();return;}if(!v.videoWidth)return;const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;const ctx=c.getContext('2d');if(mirror){ctx.translate(c.width,0);ctx.scale(-1,1);}ctx.drawImage(v,0,0);const img=new Image();img.onload=()=>{raw=img;preview();};img.src=c.toDataURL('image/jpeg',.92);stopCamera();};
window.addEventListener('pagehide',stopCamera);

function loadFile(input) {
  const f = input.files[0]; if (!f) return;
  const u = URL.createObjectURL(f), img = new Image();
  img.onload = () => { raw = img; URL.revokeObjectURL(u); preview(); $('camMsg').textContent = ''; };
  img.onerror = () => { URL.revokeObjectURL(u); $('camMsg').textContent = 'Foto tidak bisa dibuka. Pilih JPG atau PNG.'; };
  img.src = u; input.value = '';
}
$('file').onchange=()=>loadFile($('file')); $('nativeCamera').onchange=()=>loadFile($('nativeCamera'));
$('cam').onsubmit = e => {
  e.preventDefault();
  if (mine() >= S.max) { $('camMsg').textContent = 'Kuota fotomu sudah habis.'; return; }
  if (!raw) { $('camMsg').textContent = 'Ambil foto dulu.'; return; }
  S.photos.push({ n: S.name, t: $('ucapan').value.trim() || 'Tanpa ucapan', src: render(raw, filter) });
  raw = null; $('ucapan').value = ''; $('camMsg').textContent = 'Terkirim. Lihat di Galeri.';
  preview(); save(); draw();
};
FILTERS.forEach(k => {
  const b = button(k, () => {
    filter = k; if(stream) liveLook(); else preview();
    [...$('filters').children].forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  b.setAttribute('aria-pressed', k === filter); $('filters').append(b);
});
QUICK.forEach(q => $('quick').append(button(q, () => { $('ucapan').value = q; })));
P.forEach(p => $('palette').add(new Option(p[0] + ' · ' + p[1], p[0])));
Object.entries(LAYOUTS).forEach(([k, v]) => $('layout').add(new Option(v, k)));

$('evInput').oninput = () => { S.event = $('evInput').value; save(); draw(); $('link').value=guestURL(); drawQR(); };
$('palette').onchange = () => { S.palette = $('palette').value; save(); draw(); $('link').value=guestURL(); drawQR(); };
$('layout').onchange = () => { S.layout = $('layout').value; save(); draw(); };
$('max').onchange = () => { S.max = +$('max').value; save(); draw(); };
$('reveal').onclick = () => { S.reveal = !S.reveal; save(); draw(); };
$('reset').onclick = () => { S = fresh(); raw = null; $('nama').value = ''; $('ucapan').value = ''; preview(); save(); draw(); };
$('link').oninput = drawQR;

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$('dl').onclick = () => download(new Blob([qrSvg], { type: 'image/svg+xml' }), 'qr-acara.svg');
$('zip').onclick = async () => {
  const list = S.photos.filter(p => !p.off);
  if (!list.length || !window.JSZip) { $('hostMsg').textContent = list.length ? 'Pembuat ZIP gagal dimuat.' : 'Belum ada foto untuk diunduh.'; return; }
  const z = new JSZip();
  list.forEach((p, i) => z.file('foto-' + (i + 1) + '.jpg', p.src.split(',')[1], { base64: true }));
  z.file('ucapan.txt', list.map((p, i) => (i + 1) + '. ' + p.n + ': ' + p.t).join('\n'));
  download(await z.generateAsync({ type: 'blob' }), 'album-kartaraya.zip');
};
// Pratinjau claude.ai memblokir unduhan
if (window.claude) { $('dl').hidden = true; $('zip').hidden = true; }
$('catalog').href = CATALOG; $('link').value = guestURL();

/* ---------- Mulai ---------- */
function start(data) {
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  if (data && data.photos) Object.assign(S, data);
  if (!Array.isArray(S.photos)) S.photos = [];
  if(guestMode){S.event=new URLSearchParams(location.search).get("event")?.slice(0,40)||S.event;} $("link").value=guestURL(); preview(); draw(); drawQR();
}
window.claude?.hot?.snapshot(() => S);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
