// kartaraya.id - data bersama untuk demo dan katalog. Ubah di sini, keduanya ikut berubah.
const CONFIG = {
  whatsapp: 'https://wa.me/6285196905763',            // isi nomor WhatsApp, contoh: '6281234567890'
  instagram: 'https://instagram.com/kartaraya.id',
  couple: 'Ayu & Bima',
  date: '2027-06-12'
};

// colors: [latar, teks, aksen, teks di tombol, permukaan]
const THEMES = {
  ivory:   { no:'01', name:'Ivory Letters', sub:'The Grand Arch', tag:'Klasik · arsitektural', photo:'01', frame:'arch',
             colors:['#FAF5EC','#4A2E1B','#8A622E','#FFFFFF','#EFE4D4'], fonts:['Cormorant Garamond','Bodoni Moda'],
             filters:['Asli','Hangat','Analog','B&W','Soft'], fit:'Akad, resepsi, intimate wedding' },
  velvet:  { no:'02', name:'Velvet Vows', sub:'Velvet Royale', tag:'Burgundy · romantis', photo:'14', frame:'royal',
             colors:['#310D17','#F5E9DD','#D2B083','#310D17','#541C2C'], fonts:['Bodoni Moda','Cormorant Garamond'],
             filters:['Asli','Velvet','Hangat','Film','B&W'], fit:'Resepsi malam, gala' },
  blue:    { no:'03', name:'Blue Reverie', sub:'Maison Bleue', tag:'Porselen biru · artistik', photo:'07', frame:'porcelain',
             colors:['#F8F6EF','#233C59','#3F628A','#FFFFFF','#E2EAF2'], fonts:['Cormorant Garamond','Libre Baskerville'],
             filters:['Asli','Bleue','Soft','Film','B&W'], fit:'Lamaran, wisuda, corporate' },
  journal: { no:'04', name:'The Wedding Journal', sub:'The Editorial', tag:'Monokrom · majalah', photo:'04', frame:'journal',
             colors:['#FAF8F2','#141414','#141414','#FFFFFF','#E8E5DE'], fonts:['Bodoni Moda','DM Sans'],
             filters:['Asli','B&W','Editorial','Film','Soft'], fit:'Modern wedding, fashion event' },
  garden:  { no:'05', name:'Garden Verse', sub:'Secret Garden', tag:'Botanikal · organik', photo:'03', frame:'garden',
             colors:['#F8F4E9','#304536','#4F6A3F','#FFFFFF','#E8E6D4'], fonts:['Playfair Display','Lora'],
             filters:['Asli','Garden','Hangat','Film','Soft'], fit:'Garden party, outdoor wedding' },
  heritage:{ no:'06', name:'Warisan Rasa', sub:'Hulondalo Royale', tag:'Adat · kemewahan', photo:'13', frame:'royal',
             colors:['#4D0B1D','#F8F4EA','#DDB84A','#4D0B1D','#6B1730'], fonts:['Playfair Display','Cormorant Garamond'],
             filters:['Asli','Adat','Emas','Hangat','B&W'], fit:'Pernikahan adat, syukuran keluarga' },
  film:    { no:'07', name:'Afterglow 35', sub:'The Film Roll', tag:'Analog · nostalgia', photo:'11', frame:'film',
             colors:['#F6EEE0','#3A2A1E','#96522F','#FFFFFF','#E9DAC4'], fonts:['Playfair Display','Cormorant Garamond'],
             filters:['Asli','Film','Grain','Hangat','B&W'], fit:'After-party, reuni, ulang tahun' },
  noir:    { no:'08', name:'Midnight Promise', sub:'Noir Privé', tag:'Hitam · champagne', photo:'10', frame:'noir',
             colors:['#0E0D0C','#F8F4E9','#D8C6A1','#141210','#201D1A'], fonts:['Playfair Display','Cormorant Garamond'],
             filters:['Asli','Noir','Gold','Soft','B&W'], fit:'Pernikahan malam, private dinner' }
};

function loadFonts() {
  const names = new Set(['Jost']);
  Object.values(THEMES).forEach(t => t.fonts.forEach(f => names.add(f)));
  names.forEach(n => {
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + n.replace(/ /g, '+') + ':ital,wght@0,400;0,500;1,400&display=swap';
    l.onerror = () => { l.href = 'https://fonts.googleapis.com/css2?family=' + n.replace(/ /g, '+') + '&display=swap'; l.onerror = null; };
    document.head.append(l);
  });
}
function applyTheme(el, key) {
  const t = THEMES[key], v = ['--bg', '--tx', '--ac', '--on', '--sf'];
  v.forEach((n, i) => el.style.setProperty(n, t.colors[i]));
  el.style.setProperty('--hf', `'${t.fonts[0]}', Georgia, serif`);
  el.style.setProperty('--hf2', `'${t.fonts[1]}', Georgia, serif`);
  el.style.setProperty('--photo', `url("photos/${t.photo}.webp")`);
  el.dataset.frame = t.frame;
}
const initials = s => s.split('&').map(x => x.trim().charAt(0).toUpperCase()).filter(Boolean).join(' | ') || 'K';
const niceDate = iso => { const [y, m, d] = String(iso).split('-'); return d ? `${d} · ${m} · ${y}` : ''; };
