/* Sinkronisasi data antar perangkat lewat Supabase. */
const SB_URL = 'https://xjpyylnknaynampxxbqi.supabase.co/rest/v1/';
const SB_KEY = 'sb_publishable_RPvejGfg0E1wp_HDAgZSxA_IdfDjkBs'; // kunci publik, aman ada di kode
const KODE = 'fm_kode', BASE = 'fm_base';
const idBaru = () => Date.now() * 100 + Math.floor(Math.random() * 100);
const baca = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const baris = t => ({id: t.id, acc: t.acc, type: t.type, amount: t.amount, date: t.date, note: t.note, img: t.img || ''});
const setelan = () => ({init: DB.init, nama: localStorage.getItem(NK) || '', logo: localStorage.getItem(LK) || ''});
const adaIsi = s => Object.values(s.init || {}).some(Boolean) || s.nama || s.logo;

async function api(path, opt = {}, kode = localStorage.getItem(KODE)) {
  const r = await fetch(SB_URL + path, {...opt, cache: 'no-store', headers: {apikey: SB_KEY, 'x-kode': kode, 'Content-Type': 'application/json', ...opt.headers}});
  if (!r.ok) throw Object.assign(new Error('DB ' + r.status), {salah: r.status === 401 || r.status === 403});
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
/* Sandi benar jika database mau menerima baris pengaturan. */
async function masukDB(kode) {
  await api('fm_pengaturan', {method: 'POST', headers: {Prefer: 'resolution=ignore-duplicates'}, body: JSON.stringify({id: 1})}, kode);
  localStorage.setItem(KODE, kode);
}

/* Kirim perubahan di perangkat ini ke database. BASE = isi database yang terakhir diketahui. */
async function kirim() {
  const base = baca(BASE); if (!base) return;
  const sekarang = Object.fromEntries(DB.tx.map(t => [t.id, JSON.stringify(baris(t))]));
  const ubah = Object.keys(sekarang).filter(id => base.tx[id] !== sekarang[id]);
  const hapus = Object.keys(base.tx).filter(id => !(id in sekarang));
  if (ubah.length) await api('fm_transaksi', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates'}, body: '[' + ubah.map(id => sekarang[id]).join(',') + ']'});
  if (hapus.length) await api('fm_transaksi?id=in.(' + hapus.join(',') + ')', {method: 'DELETE'});
  const st = setelan(), js = JSON.stringify(st);
  if (js !== base.set) { await api('fm_pengaturan?id=eq.1', {method: 'PATCH', body: JSON.stringify({data: st})}); dataSet = st; waktuSet = Date.now(); }
  localStorage.setItem(BASE, JSON.stringify({tx: sekarang, set: js}));
}

const halaman = async q => { const rows = []; for (let off = 0; ; off += 1000) { const r = await api(q + '&order=id&limit=1000&offset=' + off); rows.push(...r); if (r.length < 1000) return rows; } };
let dataSet = null, waktuSet = 0;
async function ambil() {
  const rows = await halaman('fm_transaksi?select=id,acc,type,amount,date,note');
  const img = new Map(DB.tx.map(t => [t.id, t.img || '']));
  const baru = rows.filter(r => !img.has(r.id)).map(r => r.id);
  for (let i = 0; i < baru.length; i += 50) (await api('fm_transaksi?select=id,img&id=in.(' + baru.slice(i, i + 50).join(',') + ')')).forEach(r => img.set(r.id, r.img || ''));
  rows.forEach(r => { r.img = img.get(r.id) || ''; });
  if (!dataSet || Date.now() - waktuSet > 30000) { const p = await api('fm_pengaturan?select=data&id=eq.1'); dataSet = (p[0] && p[0].data) || {}; waktuSet = Date.now(); }
  return {rows, data: dataSet};
}

let antre = Promise.resolve(), gagal = false;
const sibuk = () => !$('#modal').hidden || (document.activeElement.id !== 'bln' && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) || !!($('#amt') && ($('#amt').value || $('#note').value));

function tarik() {
  antre = antre.then(async () => {
    if (!localStorage.getItem(SES) || !localStorage.getItem(KODE)) return;
    if (!baca(BASE)) { // pertama kali di perangkat ini: data lama ikut diunggah
      DB.tx.forEach(t => { t.id = idBaru(); }); save.lokal();
      const awal = await ambil();
      localStorage.setItem(BASE, JSON.stringify({tx: {}, set: JSON.stringify(adaIsi(awal.data) || !adaIsi(setelan()) ? setelan() : {})}));
    }
    await kirim();
    const {rows, data} = await ambil(), lama = JSON.stringify([DB.tx.map(baris), setelan()]);
    const base = baca(BASE);
    if (DB.tx.some(t => base.tx[t.id] !== JSON.stringify(baris(t))) || Object.keys(base.tx).length !== DB.tx.length) return; // ada input baru saat mengambil
    DB.tx = rows.map(baris);
    if (adaIsi(data)) {
      DB.init = data.init || {};
      data.nama ? localStorage.setItem(NK, data.nama) : localStorage.removeItem(NK);
      data.logo ? localStorage.setItem(LK, data.logo) : localStorage.removeItem(LK);
      LOGO = data.logo || LOGO_SRC;
    }
    DB.seq = idBaru(); save.lokal();
    localStorage.setItem(BASE, JSON.stringify({tx: Object.fromEntries(DB.tx.map(t => [t.id, JSON.stringify(baris(t))])), set: JSON.stringify(setelan())}));
    gagal = false;
    if (lama !== JSON.stringify([DB.tx.map(baris), setelan()]) && !sibuk()) render();
  }).catch(e => {
    if (e.salah) { localStorage.removeItem(SES); localStorage.removeItem(KODE); location.hash = '#/login'; return; }
    if (!gagal) toast('Belum tersambung ke database. Data disimpan dulu di perangkat ini.', 1);
    gagal = true;
  });
  return antre;
}

if (localStorage.getItem(KEY) === null) localStorage.removeItem(BASE); // cegah data server terhapus setelah reset perangkat
if (localStorage.getItem(SES) && !localStorage.getItem(KODE)) { localStorage.removeItem(SES); render(); } // wajib masuk ulang sekali
const simpanLokal = save;
save = function () { const ok = simpanLokal(); if (ok) { DB.seq = idBaru(); tarik(); } return ok; };
save.lokal = simpanLokal;
DB.seq = idBaru();
document.addEventListener('change', e => { if (e.target.id === 'lfoto') setTimeout(tarik, 1500); });
document.addEventListener('click', e => { if (e.target.closest('[data-act=lreset],[data-act=saveinit]')) setTimeout(tarik, 300); });
addEventListener('online', tarik);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tarik(); });
let jalan = false; // cek tiap 3 detik, tidak menumpuk saat internet lambat
setInterval(() => { if (!document.hidden && !jalan) { jalan = true; tarik().finally(() => { jalan = false; }); } }, 3000);
tarik();

/* Posisi geser menu bawah tetap diingat, dan menu aktif selalu terlihat. */
let geser = 0, halamanMenu = '';
new MutationObserver(() => {
  const n = document.querySelector('.tabs'), on = n && n.querySelector('a.on');
  if (!n) return;
  n.scrollLeft = geser;
  if (on && halamanMenu !== location.hash) { halamanMenu = location.hash; n.scrollLeft = on.offsetLeft - (n.clientWidth - on.offsetWidth) / 2; geser = n.scrollLeft; }
  n.onscroll = () => { geser = n.scrollLeft; };
}).observe($('#app'), {childList: true});
render();
