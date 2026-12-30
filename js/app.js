'use strict';
/* Finance Management - frontend only. Data disimpan di localStorage (kunci 'fm_v1').
   Struktur DB: {init:{accId:saldoAwal}, tx:[{id,acc,type:'in'|'out',amount,date,note,img}], seq}
   Siap dimigrasi ke MySQL: tabel accounts(id,name,group,initial_balance) dan transactions(id,account_id,type,amount,date,note,receipt). */
const LOGO_SRC = ''; // TODO: isi dengan path logo Anda, mis. 'img/logo.png'
const KEY = 'fm_v1', SES = 'fm_session', LK = 'fm_logo';
let LOGO = (() => { try { return localStorage.getItem(LK) || ''; } catch (e) { return ''; } })() || LOGO_SRC; // logo tersimpan di perangkat ini
let LG = {mode:'make', im:null, text:'FM', shape:'circle', bg:'#D6B878', fg:'#20242B', font:'Fraunces'};
const ACC = [
  {id:'bsi',n:'BSI',g:'bank'},{id:'aceh',n:'Bank Aceh',g:'bank'},{id:'seabank',n:'SeaBank',g:'bank'},{id:'jago',n:'Bank Jago',g:'bank'},
  {id:'dana',n:'DANA',g:'ewallet'},{id:'gopay',n:'GoPay',g:'ewallet'},{id:'shopeepay',n:'ShopeePay',g:'ewallet'}];
const GN = {bank:'Bank', ewallet:'E-Wallet'};
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId = id => ACC.find(a => a.id === id);
const rp = n => (n < 0 ? '-' : '') + 'Rp' + Math.abs(n).toLocaleString('id-ID');
const dmy = d => d.split('-').reverse().join('/');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const num = v => Number(String(v).replace(/\D/g, '')) || 0;
const fmtIn = el => { const n = num(el.value); el.value = n ? n.toLocaleString('id-ID') : ''; };

let DB = (() => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.tx)) return d; } catch (e) {} return {init:{}, tx:[], seq:0}; })();
function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; } catch (e) { toast('Penyimpanan penuh. Gunakan gambar bukti yang lebih kecil.', 1); return false; } }

const sum = (rows, t) => rows.filter(x => x.type === t).reduce((s, x) => s + x.amount, 0);
function st(id) { const r = DB.tx.filter(t => t.acc === id), i = sum(r, 'in'), o = sum(r, 'out'), b0 = DB.init[id] || 0; return {b0, i, o, bal: b0 + i - o, cnt: r.length}; }
/* Bulan yang ditampilkan: '' berarti bulan berjalan. Saldo tidak direset, hanya uang masuk/keluar yang dihitung per bulan. */
let BLN = '';
const bulan = () => BLN || today().slice(0, 7);
const namaBulan = k => ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'][Number(k.slice(5)) - 1] + ' ' + k.slice(0, 4);
function stBulan(id) {
  const r = DB.tx.filter(t => t.acc === id), m = r.filter(t => t.date.slice(0, 7) === bulan());
  const s = st(id), bal = BLN ? s.b0 + sum(r.filter(t => t.date.slice(0, 7) <= BLN), 'in') - sum(r.filter(t => t.date.slice(0, 7) <= BLN), 'out') : s.bal;
  return {...s, bal, i: sum(m, 'in'), o: sum(m, 'out')};
}
function pilihBulan() {
  const now = today().slice(0, 7);
  const ks = [...new Set([now, ...DB.tx.map(t => t.date.slice(0, 7)).filter(k => k < now)])].sort().reverse();
  return '<div class="card" style="margin-bottom:16px"><label for="bln">Tampilkan bulan</label><select id="bln">' +
    ks.map(k => '<option value="' + k + '"' + (k === bulan() ? ' selected' : '') + '>' + namaBulan(k) + '</option>').join('') + '</select></div>';
}
document.addEventListener('change', e => { if (e.target.id === 'bln') { BLN = e.target.value === today().slice(0, 7) ? '' : e.target.value; render(); } });
function grp(g) { const list = ACC.filter(a => a.g === g).map(a => ({...a, ...stBulan(a.id)})); return {list, bal: list.reduce((s, a) => s + a.bal, 0), i: list.reduce((s, a) => s + a.i, 0), o: list.reduce((s, a) => s + a.o, 0)}; }

/* ---------- UI helpers ---------- */
function toast(msg, bad) { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3500); }
function modal(html) { const m = $('#modal'); m.innerHTML = '<div class="mbox" role="dialog" aria-modal="true">' + html + '</div>'; m.hidden = false; }
const closeM = () => { $('#modal').hidden = true; };
const logo = cls => '<div class="logo' + (LOGO ? ' has' : '') + (cls || '') + '">' + (LOGO ? '<img src="' + esc(LOGO) + '" alt="Logo">' : 'LOGO') + '</div>';
const emptySvg = '<svg viewBox="0 0 90 70" fill="none" stroke="#D6B878" stroke-width="2" aria-hidden="true"><rect x="8" y="30" width="14" height="30" rx="2"/><rect x="30" y="20" width="14" height="40" rx="2"/><rect x="52" y="10" width="14" height="50" rx="2"/><path d="M6 64h70M10 22l22-12 20 6 24-12" stroke-linecap="round"/></svg>';
const icoBank = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>';
const icoWal = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h2"/></svg>';

let busy = false, F = {m:'', d:'', from:'', to:'', type:'all'}, prev = '', cur = location.hash;

/* ---------- layout ---------- */
const NAV = [['dashboard','Dashboard'],['bank','Bank'],['ewallet','E-Wallet'],['history','Riwayat'],['settings','Pengaturan']];
function shell(active, crumb, body) {
  const links = NAV.map(([k, l]) => '<a href="#/' + k + '" class="' + (active === k ? 'on' : '') + '">' + l + '</a>').join('');
  return '<div class="shell"><nav class="side" aria-label="Navigasi utama"><div class="brand">' + logo() + 'Finance Management</div>' + links +
    '<span class="sp"></span><a href="#/logout">Keluar</a></nav><main><header class="mbar">' + logo() + '<span>Finance Management</span></header><div class="crumb">' + crumb + '</div>' + body +
    '<p class="foot">Smart Finance, Better Future.</p></main><nav class="tabs" aria-label="Navigasi">' + links + '<a href="#/logout">Keluar</a></nav></div>';
}
const crumbs = a => ['<a href="#/dashboard">Dashboard</a>'].concat(a).join(' / ');

/* ---------- views ---------- */
function vLogin() {
  return '<div class="login"><div class="card"><h1 style="font-size:26px">FINANCE MANAGEMENT</h1>' + logo() +
    '<form id="lf" novalidate><label for="u">Username</label><input id="u" autocomplete="username"><div class="err" data-e="u"></div>' +
    '<label for="p" style="margin-top:8px">Password</label><div class="pw"><input id="p" type="password" autocomplete="current-password"><button type="button" data-act="pw">Tampilkan</button></div><div class="err" data-e="p"></div>' +
    '<button class="btn b-gold" style="width:100%;margin-top:10px">Masuk</button></form><p class="foot" style="margin-top:20px">Smart Finance, Better Future.</p></div></div>';
}
function vDash() {
  const b = grp('bank'), e = grp('ewallet');
  const last = DB.tx.slice().sort((a, c) => c.date.localeCompare(a.date) || c.id - a.id).slice(0, 5);
  const box = (g, ic, x) => '<div class="card box box-' + g + '"><a href="#/' + g + '" style="display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none;margin-bottom:12px"><span class="gold">' + ic + '</span><h2 style="margin:0">' + GN[g] + '</h2></a>' +
    '<div class="lbl">Saldo</div><div class="big gold">' + rp(x.bal) + '</div>' +
    '<div class="lbl" style="margin-top:12px">Uang masuk</div><div class="big inc">' + rp(x.i) + '</div>' +
    '<div class="lbl" style="margin-top:12px">Uang keluar</div><div class="big exp">' + rp(x.o) + '</div>' +
    '<div style="margin-top:16px">' + chart(g) + '</div></div>';
  return shell('dashboard', 'Dashboard',
    '<div class="hero"><div><h1>FINANCE MANAGEMENT</h1><p class="sub" style="margin-bottom:6px">Kelola keuangan dengan cerdas, bangun masa depan yang lebih terencana.</p><div class="quote">Smart Finance, Better Future.</div></div>' +
    '<svg width="120" height="70" viewBox="0 0 120 70" fill="none" stroke="#D6B878" stroke-width="2.5" stroke-linecap="round" opacity=".55" aria-hidden="true"><path d="M4 62l28-22 22 12 30-34 24 8M92 18h18v16"/></svg></div>' +
    pilihBulan() +
    '<div class="card total" style="margin-bottom:16px;text-align:center"><div class="lbl">Total saldo (Bank + E-Wallet)</div><div class="big">' + rp(b.bal + e.bal) + '</div></div>' +
    '<div class="grid g2" style="margin-bottom:16px">' + box('bank', icoBank, b) + box('ewallet', icoWal, e) + '</div>' +
    '<div class="card"><h3 style="margin-bottom:10px">Transaksi terbaru</h3>' + (last.length ? last.map(t => '<a href="#/history/' + t.acc + '" style="display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--line);color:inherit;text-decoration:none"><span>' + esc(t.note) + '<br><span class="lbl">' + byId(t.acc).n + ' - ' + dmy(t.date) + '</span></span><b class="' + (t.type === 'in' ? 'inc' : 'exp') + '">' + (t.type === 'in' ? '+ ' : '- ') + rp(t.amount) + '</b></a>').join('') : '<div class="empty">' + emptySvg + '<br>Belum ada transaksi.</div>') + '</div>');
}
function chart(g) {
  const m = {}; DB.tx.filter(t => byId(t.acc).g === g).forEach(t => { const k = t.date.slice(0, 7); (m[k] = m[k] || {in:0, out:0})[t.type] += t.amount; });
  const ks = Object.keys(m).sort().slice(-6);
  if (!ks.length) return '<div class="empty">' + emptySvg + '<br>Grafik muncul setelah Anda mencatat transaksi.</div>';
  const mx = Math.max(1, ...ks.flatMap(k => [m[k].in, m[k].out])), w = 600 / ks.length;
  const bars = ks.map((k, i) => { const x = i * w + w / 2, hi = m[k].in / mx * 140, ho = m[k].out / mx * 140;
    return '<rect x="' + (x - 24) + '" y="' + (160 - hi) + '" width="22" height="' + hi + '" rx="4" fill="#55B98A"/><rect x="' + (x + 2) + '" y="' + (160 - ho) + '" width="22" height="' + ho + '" rx="4" fill="#D87878"/><text x="' + x + '" y="184" fill="#A7ADB5" font-size="13" text-anchor="middle">' + k.slice(5) + '/' + k.slice(2, 4) + '</text>'; }).join('');
  return '<svg viewBox="0 0 600 195" width="100%" role="img" aria-label="Grafik uang masuk dan keluar per bulan">' + bars + '</svg><div class="lbl"><span class="inc">&#9632;</span> Masuk &nbsp; <span class="exp">&#9632;</span> Keluar</div>';
}
function vGroup(g) {
  const x = grp(g), word = g === 'bank' ? 'bank' : 'e-wallet';
  const cards = x.list.map(a => '<a class="card acc" href="#/history/' + a.id + '" aria-label="Buka riwayat ' + a.n + '"><h3>' + a.n + '</h3><div class="big">' + rp(a.bal) + '</div><div class="row"><span class="lbl">Masuk</span><span class="inc">' + rp(a.i) + '</span></div><div class="row"><span class="lbl">Keluar</span><span class="exp">' + rp(a.o) + '</span></div><div class="more">Lihat riwayat</div></a>').join('');
  const opts = x.list.map(a => '<option value="' + a.id + '">' + a.n + '</option>').join('');
  return shell(g, crumbs([GN[g]]),
    '<div class="hero"><div><h1>Input Data ' + GN[g] + '</h1><p class="sub" style="margin:0">Klik kartu untuk membuka riwayat transaksi akun.</p></div><a class="btn b-ghost" href="#/history" style="text-decoration:none;display:inline-grid;place-items:center">Riwayat</a></div>' +
    pilihBulan() +
    '<div class="grid ' + (g === 'bank' ? 'g4' : 'g3') + ' acc-grid">' + cards + '</div>' +
    '<div class="grid g3" style="margin:16px 0"><div class="card"><div class="lbl">Saldo ' + GN[g] + '</div><div class="big gold">' + rp(x.bal) + '</div></div>' +
    '<div class="card"><div class="lbl">Uang masuk ' + GN[g] + '</div><div class="big inc">' + rp(x.i) + '</div></div>' +
    '<div class="card"><div class="lbl">Uang keluar ' + GN[g] + '</div><div class="big exp">' + rp(x.o) + '</div></div></div>' +
    '<form id="tf" class="card" novalidate data-g="' + g + '"><div class="grid g2">' +
    '<div><label for="amt">Uang (Rp)</label><input id="amt" inputmode="numeric" placeholder="0" autocomplete="off"><div class="err" data-e="amt"></div></div>' +
    '<div><label for="dt">Tanggal</label><input id="dt" type="date" value="' + today() + '"><div class="err" data-e="dt"></div></div>' +
    '<div><label for="note">Catatan</label><input id="note" maxlength="120" placeholder="mis. Tabungan bulanan"><div class="err" data-e="note"></div></div>' +
    '<div><label>Gambar / bukti (opsional)</label><div class="bukti"><label class="btn b-ghost" for="cam">&#128247; Ambil foto</label><label class="btn b-ghost" for="img">&#128444; Dari galeri</label></div><input class="vh" id="cam" type="file" accept="image/*" capture="environment"><input class="vh" id="img" type="file" accept="image/*"><div class="lbl" id="fname">Belum ada gambar</div><div class="err" data-e="img"></div></div>' +
    '<div><label for="acc">Pilih ' + word + '</label><select id="acc"><option value="">Pilih...</option>' + opts + '</select><div class="err" data-e="acc"></div></div></div>' +
    '<div class="btns"><button type="button" class="btn b-in" data-act="save" data-k="in">Uang Masuk</button><button type="button" class="btn b-out" data-act="save" data-k="out">Uang Keluar</button></div></form>');
}
function vPick() {
  const c = g => '<h3 style="margin:18px 0 10px">' + GN[g] + '</h3><div class="grid ' + (g === 'bank' ? 'g4' : 'g3') + ' acc-grid">' + ACC.filter(a => a.g === g).map(a => '<a class="card acc" href="#/history/' + a.id + '"><h3>' + a.n + '</h3><div class="lbl">Klik untuk membuka</div><div class="big">' + rp(st(a.id).bal) + '</div></a>').join('') + '</div>';
  return shell('history', crumbs(['Riwayat']), '<h1>Riwayat Transaksi</h1><p class="sub">Pilih rekening atau dompet digital.</p>' + c('bank') + c('ewallet'));
}
function filtered(id, dateOnly) {
  return DB.tx.filter(t => t.acc === id && (!F.m || t.date.startsWith(F.m)) && (F.d ? t.date === F.d : (!F.from || t.date >= F.from) && (!F.to || t.date <= F.to)) && (dateOnly || F.type === 'all' || t.type === F.type))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}
function tbl(id) {
  const r = filtered(id);
  if (!r.length) return '<div class="empty">' + emptySvg + '<br>' + (DB.tx.some(t => t.acc === id) ? 'Tidak ada transaksi pada filter ini.' : 'Belum ada transaksi untuk akun ini.') + '</div>';
  return '<table><thead><tr><th>Uang</th><th>Catatan</th><th>Tanggal</th><th>Status</th><th>Bukti</th><th>Aksi</th></tr></thead><tbody>' + r.map(t =>
    '<tr><td><b>' + rp(t.amount) + '</b></td><td>' + esc(t.note) + '</td><td>' + dmy(t.date) + '</td><td><span class="pill ' + (t.type === 'in' ? 'p-in' : 'p-out') + '">' + (t.type === 'in' ? 'Masuk' : 'Keluar') + '</span></td>' +
    '<td>' + (t.img ? '<button class="link" data-act="rcp" data-id="' + t.id + '">Lihat</button>' : '<span class="lbl">Tanpa bukti</span>') + '</td>' +
    '<td><button class="btn b-ghost b-sm" data-act="edit" data-id="' + t.id + '">Ubah</button> <button class="btn b-ghost b-sm" data-act="del" data-id="' + t.id + '">Hapus</button></td></tr>').join('') + '</tbody></table>';
}
function vHist(id) {
  const a = byId(id), s = st(id);
  return shell('history', crumbs(['<a href="#/' + a.g + '">' + GN[a.g] + '</a>', 'Riwayat ' + a.n]),
    '<div class="hero"><h1>RIWAYAT TRANSAKSI ' + a.n.toUpperCase() + '</h1><button class="btn b-ghost" data-act="back">Kembali</button></div>' +
    '<div class="grid g3" style="margin-bottom:16px"><div class="card"><div class="lbl">Saldo ' + a.n + '</div><div class="big gold">' + rp(s.bal) + '</div></div><div class="card"><div class="lbl">Total uang masuk</div><div class="big inc">' + rp(s.i) + '</div></div><div class="card"><div class="lbl">Total uang keluar</div><div class="big exp">' + rp(s.o) + '</div></div></div>' +
    '<div class="hist"><aside class="card"><h3>' + a.n + '</h3><div class="big gold" style="margin-bottom:14px">' + rp(s.bal) + '</div>' +
    '<label for="fm">Bulan</label><select id="fm"><option value="">Semua bulan</option>' + [...new Set([today().slice(0, 7), ...DB.tx.filter(t => t.acc === id).map(t => t.date.slice(0, 7))])].sort().reverse().map(k => '<option value="' + k + '">' + namaBulan(k) + '</option>').join('') + '</select><label for="fd" style="margin-top:10px">Tanggal tertentu</label><input id="fd" type="date"><label for="ff" style="margin-top:10px">Dari tanggal</label><input id="ff" type="date"><label for="ft" style="margin-top:10px">Sampai tanggal</label><input id="ft" type="date">' +
    '<label for="fy" style="margin-top:10px">Jenis</label><select id="fy"><option value="all">Semua</option><option value="in">Uang masuk</option><option value="out">Uang keluar</option></select><div class="err" id="ferr"></div>' +
    '<button class="btn b-gold" style="width:100%;margin-top:8px" data-act="pdf">Unduh PDF</button><button class="btn b-ghost" style="width:100%;margin-top:8px" data-act="reset-f">Reset filter</button></aside>' +
    '<section class="card tw" id="hbody">' + tbl(id) + '</section></div>');
}
function vSet() {
  const rows = ACC.map(a => '<div><label for="i_' + a.id + '">Saldo awal ' + a.n + '</label><input id="i_' + a.id + '" data-init="' + a.id + '" inputmode="numeric" value="' + (DB.init[a.id] ? DB.init[a.id].toLocaleString('id-ID') : '') + '" placeholder="0"></div>').join('');
  return shell('settings', crumbs(['Pengaturan']), '<h1>Pengaturan</h1><p class="sub">Atur logo dan saldo awal. Saldo akhir = saldo awal + total uang masuk - total uang keluar.</p>' + vLogoCard() + '<div class="card" style="margin-top:16px"><div class="grid g3">' + rows + '</div><div class="btns"><button class="btn b-gold" data-act="saveinit">Simpan saldo awal</button><button class="btn b-ghost" data-act="reset">Hapus semua data</button></div></div>');
}

/* ---------- logo: unggah foto / buat logo ---------- */
function vLogoCard() {
  const sw = ['#D6B878', '#F4F2ED', '#55B98A', '#D87878', '#343B45', '#20242B'].map(c => '<button type="button" class="sw" style="background:' + c + '" data-act="lbg" data-c="' + c + '" aria-label="Warna ' + c + '"></button>').join('');
  const m = LG.mode, sel = (v, cur) => v === cur ? ' selected' : '';
  return '<div class="card"><h3 style="margin-bottom:4px">Logo Aplikasi</h3><p class="lbl" style="margin-bottom:16px">Unggah foto atau buat logo sendiri. Logo tampil di menu, halaman masuk, dan laporan PDF.</p>' +
    '<div class="lg"><div class="lg-pv"><canvas id="lcv" class="lcv" width="256" height="256" role="img" aria-label="Pratinjau logo"></canvas><div class="lbl" style="margin-top:8px">Pratinjau</div></div>' +
    '<div><div class="btns" style="margin-bottom:14px"><button type="button" class="btn b-sm ' + (m === 'make' ? 'b-gold' : 'b-ghost') + '" data-act="lmode" data-m="make">Buat logo</button><button type="button" class="btn b-sm ' + (m === 'upload' ? 'b-gold' : 'b-ghost') + '" data-act="lmode" data-m="upload">Masukkan foto</button></div>' +
    '<div id="lp-make"' + (m === 'make' ? '' : ' hidden') + '><div class="grid g2"><div><label for="lt">Teks logo (maks. 3 huruf)</label><input id="lt" data-lg="text" maxlength="3" value="' + esc(LG.text) + '" autocomplete="off"></div>' +
    '<div><label for="lfo">Gaya huruf</label><select id="lfo" data-lg="font"><option value="Fraunces"' + sel('Fraunces', LG.font) + '>Elegan (serif)</option><option value="Manrope"' + sel('Manrope', LG.font) + '>Modern (sans)</option></select></div>' +
    '<div><label for="lb">Warna latar</label><input id="lb" type="color" data-lg="bg" value="' + LG.bg + '" style="padding:3px;height:44px"><div class="sws">' + sw + '</div></div>' +
    '<div><label for="lf2">Warna huruf</label><input id="lf2" type="color" data-lg="fg" value="' + LG.fg + '" style="padding:3px;height:44px"></div></div></div>' +
    '<div id="lp-up"' + (m === 'upload' ? '' : ' hidden') + '><label for="lfile">Pilih foto / gambar logo</label><input id="lfile" type="file" accept="image/*"><div class="err" id="lerr"></div><p class="lbl">Bagian tengah foto akan dipotong persegi. Gambar persegi hasilnya paling pas.</p></div>' +
    '<div style="margin-top:14px"><label for="ls">Bentuk</label><select id="ls" data-lg="shape" style="max-width:240px"><option value="circle"' + sel('circle', LG.shape) + '>Lingkaran</option><option value="round"' + sel('round', LG.shape) + '>Kotak sudut membulat</option><option value="square"' + sel('square', LG.shape) + '>Kotak</option></select></div>' +
    '<div class="btns" style="margin-top:16px"><button type="button" class="btn b-gold" data-act="lsave">Simpan logo</button>' + (LOGO ? '<button type="button" class="btn b-ghost" data-act="lreset">Hapus logo</button>' : '') + '</div></div></div></div>';
}
function drawLogo() {
  const c = $('#lcv'); if (!c) return; const x = c.getContext('2d'), S = 256; x.clearRect(0, 0, S, S); x.save(); x.beginPath();
  if (LG.shape === 'circle') x.arc(S / 2, S / 2, S / 2, 0, 7); else if (LG.shape === 'round' && x.roundRect) x.roundRect(0, 0, S, S, 56); else x.rect(0, 0, S, S);
  x.closePath(); x.clip();
  if (LG.mode === 'upload') {
    if (LG.im) { const m = Math.min(LG.im.width, LG.im.height); x.drawImage(LG.im, (LG.im.width - m) / 2, (LG.im.height - m) / 2, m, m, 0, 0, S, S); }
    else { x.fillStyle = '#343B45'; x.fillRect(0, 0, S, S); x.fillStyle = '#A7ADB5'; x.font = '600 18px Manrope,sans-serif'; x.textAlign = 'center'; x.fillText('Pilih foto dulu', S / 2, S / 2 + 6); }
  } else {
    const t = (LG.text || '').trim().toUpperCase().slice(0, 3), fs = t.length > 2 ? 96 : t.length > 1 ? 120 : 150;
    x.fillStyle = LG.bg; x.fillRect(0, 0, S, S); x.fillStyle = LG.fg; x.font = '700 ' + fs + 'px ' + LG.font + ',serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, S / 2, S / 2 + fs * .04);
  }
  x.restore();
}
function initLogo() { drawLogo(); if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('700 40px Fraunces'), document.fonts.load('700 40px Manrope')]).then(drawLogo).catch(() => {}); }

/* ---------- router ---------- */
function render() {
  const [r, x] = (location.hash || '#/dashboard').slice(2).split('/'), on = !!localStorage.getItem(SES), app = $('#app');
  if (r === 'logout') { localStorage.removeItem(SES); location.hash = '#/login'; return; }
  if (!on && r !== 'login') { location.hash = '#/login'; return; }
  if (on && r === 'login') { location.hash = '#/dashboard'; return; }
  let h;
  if (r === 'login') h = vLogin();
  else if (r === 'bank' || r === 'ewallet') h = vGroup(r);
  else if (r === 'history') h = x && byId(x) ? vHist(x) : vPick();
  else if (r === 'settings') h = vSet();
  else h = vDash();
  app.innerHTML = h; document.title = 'Finance Management'; if (r === 'settings') initLogo();
}
addEventListener('hashchange', () => { prev = cur; cur = location.hash; F = {m:'', d:'', from:'', to:'', type:'all'}; closeM(); render(); scrollTo(0, 0); });

/* ---------- actions ---------- */
const shrink = f => new Promise((ok, no) => {
  if (!/^image\//.test(f.type)) return no(new Error('File harus berupa gambar.'));
  if (f.size > 10e6) return no(new Error('Ukuran gambar maksimal 10 MB.'));
  const u = URL.createObjectURL(f), im = new Image();
  im.onload = () => { const s = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .72)); };
  im.onerror = () => no(new Error('Gambar tidak dapat dibaca.')); im.src = u;
});
function errs(root, o) { root.querySelectorAll('[data-e]').forEach(e => { e.textContent = o[e.dataset.e] || ''; }); return Object.keys(o).length === 0; }

async function submitTx(k) {
  if (busy) return; const f = $('#tf'), g = f.dataset.g, amount = num($('#amt').value), date = $('#dt').value, note = $('#note').value.trim(), acc = $('#acc').value, file = $('#cam').files[0] || $('#img').files[0], o = {};
  if (!amount) o.amt = 'Masukkan jumlah uang lebih dari 0.'; else if (amount > 1e13) o.amt = 'Jumlah terlalu besar.';
  if (!date || isNaN(new Date(date))) o.dt = 'Pilih tanggal transaksi.';
  if (!note) o.note = 'Catatan wajib diisi.';
  const a = byId(acc); if (!a || a.g !== g) o.acc = 'Pilih ' + (g === 'bank' ? 'bank' : 'e-wallet') + '.';
  if (!errs(f, o)) return toast('Periksa kembali data yang belum lengkap.', 1);
  busy = true; f.querySelectorAll('.btn').forEach(b => b.disabled = true);
  try {
    const img = file ? await shrink(file) : '';
    if (DB.tx.some(t => t.acc === acc && t.type === k && t.amount === amount && t.date === date && t.note === note && Date.now() - (t.at || 0) < 4000)) return toast('Transaksi yang sama baru saja disimpan.', 1);
    DB.tx.push({id: ++DB.seq, acc, type: k, amount, date, note, img, at: Date.now()});
    if (!save()) { DB.tx.pop(); DB.seq--; return; }
    toast((k === 'in' ? 'Uang masuk' : 'Uang keluar') + ' ' + rp(amount) + ' tersimpan di ' + a.n + '.'); render();
  } catch (e) { errs(f, {img: e.message}); toast(e.message, 1); }
  finally { busy = false; f.querySelectorAll('.btn').forEach(b => b.disabled = false); }
}

function pdf(id) {
  const a = byId(id), J = window.jspdf;
  if (!J) { toast('Pustaka PDF memerlukan koneksi internet. Membuka dialog cetak.', 1); return print(); }
  const rows = filtered(id).slice().reverse(), ro = filtered(id, true), ps = F.d || F.from, b0 = DB.init[id] || 0;
  const bef = ps ? DB.tx.filter(t => t.acc === id && t.date < ps) : [], start = b0 + sum(bef, 'in') - sum(bef, 'out'), I = sum(ro, 'in'), O = sum(ro, 'out');
  const per = (F.m ? namaBulan(F.m) + ' - ' : '') + (F.d ? dmy(F.d) : (F.from || F.to) ? (F.from ? dmy(F.from) : 'awal') + ' s/d ' + (F.to ? dmy(F.to) : 'sekarang') : F.m ? 'satu bulan' : 'Semua periode');
  const doc = new J.jsPDF({unit:'pt', format:'a4'});
  doc.setFillColor(32, 36, 43); doc.rect(0, 0, 595, 90, 'F'); doc.setTextColor(214, 184, 120); doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text('FINANCE MANAGEMENT', 40, 42);
  doc.setFontSize(11); doc.setTextColor(244, 242, 237); doc.text('Laporan Riwayat Transaksi ' + a.n, 40, 64);
  if (LOGO) { try { doc.addImage(LOGO, /^data:image\/png/.test(LOGO) ? 'PNG' : 'JPEG', 507, 21, 48, 48); } catch (e) {} }
  doc.setTextColor(40); doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
  [['Akun', a.n + ' (' + GN[a.g] + ')'], ['Periode', per], ['Filter jenis', F.type === 'all' ? 'Semua' : F.type === 'in' ? 'Uang masuk' : 'Uang keluar'], ['Saldo awal', rp(start)], ['Total uang masuk', rp(I)], ['Total uang keluar', rp(O)], ['Saldo akhir', rp(start + I - O)]]
    .forEach((p, i) => { doc.text(p[0], 40, 118 + i * 17); doc.text(': ' + p[1], 150, 118 + i * 17); });
  let y = 256; const head = () => { doc.setFillColor(52, 59, 69); doc.rect(40, y - 13, 515, 20, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.text('Tanggal', 46, y); doc.text('Catatan', 120, y); doc.text('Status', 340, y); doc.text('Jumlah', 410, y); doc.text('Bukti', 515, y); doc.setFont('helvetica', 'normal'); doc.setTextColor(40); y += 20; };
  head();
  if (!rows.length) doc.text('Tidak ada transaksi pada periode ini.', 46, y);
  rows.forEach(t => { const ln = doc.splitTextToSize(t.note, 205); if (y + ln.length * 13 > 790) { doc.addPage(); y = 50; head(); }
    doc.text(dmy(t.date), 46, y); doc.text(ln, 120, y); doc.setTextColor(t.type === 'in' ? 40 : 190, t.type === 'in' ? 150 : 70, t.type === 'in' ? 100 : 70); doc.text(t.type === 'in' ? 'Masuk' : 'Keluar', 340, y); doc.text((t.type === 'in' ? '+ ' : '- ') + rp(t.amount), 410, y); doc.setTextColor(40); doc.text(t.img ? 'Lamp. ' + (rows.filter(x => x.img).indexOf(t) + 1) : '-', 505, y);
    y += ln.length * 13 + 5; doc.setDrawColor(225); doc.line(40, y - 11, 555, y - 11); });
  const rc = rows.filter(t => t.img);
  if (rc.length) {
    doc.addPage(); y = 50; doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(40); doc.text('Lampiran Bukti Transaksi', 40, y); y += 24; let col = 0, rowH = 0;
    rc.forEach((t, i) => {
      let w = 245, h = 190; try { const ip = doc.getImageProperties(t.img), r = Math.min(245 / ip.width, 190 / ip.height); w = ip.width * r; h = ip.height * r; } catch (e) {}
      if (y + h + 40 > 790) { doc.addPage(); y = 50; col = 0; rowH = 0; }
      const x = 40 + col * 270;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text('Lampiran ' + (i + 1) + ' - ' + dmy(t.date) + ' - ' + (t.type === 'in' ? 'Masuk ' : 'Keluar ') + rp(t.amount), x, y);
      doc.setFont('helvetica', 'normal'); doc.text(doc.splitTextToSize(t.note, 245).slice(0, 2), x, y + 12);
      try { doc.addImage(t.img, 'JPEG', x, y + 32, w, h); } catch (e) { doc.text('(gambar tidak dapat ditampilkan)', x, y + 46); }
      rowH = Math.max(rowH, h + 52); col++;
      if (col === 2) { col = 0; y += rowH; rowH = 0; }
    });
  }
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8.5); doc.setTextColor(130); doc.text('Dibuat ' + dmy(today()) + ' - Smart Finance, Better Future. - Halaman ' + i + '/' + n, 40, 820); }
  doc.save('riwayat-' + a.id + '-' + today() + '.pdf'); toast('PDF berhasil dibuat.');
}

const acts = {
  lmode: el => { LG.mode = el.dataset.m; render(); },
  lbg: el => { LG.bg = el.dataset.c; $('#lb').value = LG.bg; drawLogo(); },
  lsave: () => {
    if (LG.mode === 'upload' && !LG.im) { $('#lerr').textContent = 'Pilih foto terlebih dahulu.'; return toast('Pilih foto terlebih dahulu.', 1); }
    if (LG.mode === 'make' && !(LG.text || '').trim()) return toast('Isi teks logo terlebih dahulu.', 1);
    drawLogo(); const d = $('#lcv').toDataURL('image/png');
    try { localStorage.setItem(LK, d); } catch (e) { return toast('Penyimpanan penuh. Coba gambar yang lebih kecil.', 1); }
    LOGO = d; toast('Logo tersimpan.'); render();
  },
  lreset: () => { try { localStorage.removeItem(LK); } catch (e) {} LOGO = LOGO_SRC; toast('Logo dihapus.'); render(); },
  save: el => submitTx(el.dataset.k),
  pw: el => { const p = $('#p'), s = p.type === 'password'; p.type = s ? 'text' : 'password'; el.textContent = s ? 'Sembunyikan' : 'Tampilkan'; },
  back: () => { const g = byId(cur.split('/')[2]).g; location.hash = prev && !/login|logout/.test(prev) ? prev : '#/' + g; },
  pdf: () => pdf(cur.split('/')[2]),
  'reset-f': () => { F = {m:'', d:'', from:'', to:'', type:'all'}; render(); },
  close: closeM,
  zoom: el => el.classList.toggle('zoom'),
  rcp: el => { const t = DB.tx.find(x => x.id == el.dataset.id); modal('<h3 style="margin-bottom:6px">Bukti transaksi</h3><p class="lbl" style="margin-bottom:10px">' + esc(t.note) + ' - ' + rp(t.amount) + '. Klik gambar untuk memperbesar.</p><div style="overflow:auto"><img src="' + t.img + '" alt="Bukti transaksi" data-act="zoom"></div><div class="btns" style="margin-top:14px"><button class="btn b-gold" data-act="close">Tutup</button></div>'); },
  del: el => modal('<h3>Hapus transaksi?</h3><p class="lbl" style="margin:8px 0 16px">Saldo dan total akan dihitung ulang. Tindakan ini tidak dapat dibatalkan.</p><div class="btns"><button class="btn b-out" data-act="delok" data-id="' + el.dataset.id + '">Hapus</button><button class="btn b-ghost" data-act="close">Batal</button></div>'),
  delok: el => { DB.tx = DB.tx.filter(t => t.id != el.dataset.id); save(); closeM(); toast('Transaksi dihapus.'); render(); },
  edit: el => { const t = DB.tx.find(x => x.id == el.dataset.id); modal('<h3 style="margin-bottom:12px">Ubah transaksi</h3><div class="grid"><div><label>Uang (Rp)</label><input id="e_a" inputmode="numeric" value="' + t.amount.toLocaleString('id-ID') + '"></div><div><label>Tanggal</label><input id="e_d" type="date" value="' + t.date + '"></div><div><label>Catatan</label><input id="e_n" maxlength="120" value="' + esc(t.note) + '"></div><div><label>Jenis</label><select id="e_t"><option value="in"' + (t.type === 'in' ? ' selected' : '') + '>Uang masuk</option><option value="out"' + (t.type === 'out' ? ' selected' : '') + '>Uang keluar</option></select></div></div><div class="err" id="e_err"></div><div class="btns"><button class="btn b-gold" data-act="editok" data-id="' + t.id + '">Simpan</button><button class="btn b-ghost" data-act="close">Batal</button></div>'); },
  editok: el => { const t = DB.tx.find(x => x.id == el.dataset.id), a = num($('#e_a').value), d = $('#e_d').value, n = $('#e_n').value.trim();
    if (!a || !d || !n) { $('#e_err').textContent = 'Jumlah, tanggal, dan catatan wajib diisi.'; return; }
    const old = {...t}; Object.assign(t, {amount: a, date: d, note: n, type: $('#e_t').value}); if (!save()) { Object.assign(t, old); return; } closeM(); toast('Transaksi diperbarui.'); render(); },
  saveinit: () => { document.querySelectorAll('[data-init]').forEach(i => { DB.init[i.dataset.init] = num(i.value); }); if (save()) toast('Saldo awal tersimpan.'); },
  reset: () => modal('<h3>Hapus semua data?</h3><p class="lbl" style="margin:8px 0 16px">Seluruh transaksi dan saldo awal akan dihapus permanen dari perangkat ini.</p><div class="btns"><button class="btn b-out" data-act="resetok">Hapus semua</button><button class="btn b-ghost" data-act="close">Batal</button></div>'),
  resetok: () => { DB = {init:{}, tx:[], seq:0}; save(); closeM(); toast('Semua data dihapus.'); render(); }
};
document.addEventListener('click', e => {
  if (e.target.id === 'modal') return closeM();
  const el = e.target.closest('[data-act]'); if (el && acts[el.dataset.act]) acts[el.dataset.act](el);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset && t.dataset.lg) { LG[t.dataset.lg] = t.value; drawLogo(); }
  if (t.id === 'amt' || t.id === 'e_a' || t.dataset.init) fmtIn(t);
  if (['fm', 'fd', 'ff', 'ft', 'fy'].includes(t.id)) {
    F = {m: $('#fm').value, d: $('#fd').value, from: $('#ff').value, to: $('#ft').value, type: $('#fy').value};
    $('#ferr').textContent = !F.d && F.from && F.to && F.from > F.to ? 'Tanggal awal tidak boleh setelah tanggal akhir.' : F.d && (F.from || F.to) ? 'Tanggal tertentu dipakai; rentang diabaikan.' : '';
    $('#hbody').innerHTML = tbl(cur.split('/')[2]);
  }
});
document.addEventListener('change', e => {
  if (e.target.id !== 'lfile') return; const f = e.target.files[0], er = $('#lerr'); er.textContent = ''; if (!f) return;
  if (!/^image\//.test(f.type)) { er.textContent = 'File harus berupa gambar.'; return; }
  if (f.size > 10e6) { er.textContent = 'Ukuran gambar maksimal 10 MB.'; return; }
  const u = URL.createObjectURL(f), im = new Image();
  im.onload = () => { LG.im = im; drawLogo(); };
  im.onerror = () => { er.textContent = 'Gambar tidak dapat dibaca.'; URL.revokeObjectURL(u); }; im.src = u;
});
document.addEventListener('change', e => {
  const id = e.target.id; if (id !== 'cam' && id !== 'img') return;
  const f = e.target.files[0]; if (f) $(id === 'cam' ? '#img' : '#cam').value = '';
  const any = $('#cam').files[0] || $('#img').files[0];
  $('#fname').textContent = any ? 'Terpilih: ' + any.name : 'Belum ada gambar';
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'lf') return; e.preventDefault();
  const u = $('#u').value.trim(), p = $('#p').value;
  if (!errs(e.target, {...(u ? {} : {u: 'Username wajib diisi.'}), ...(p ? {} : {p: 'Password wajib diisi.'})})) return;
  /* TODO: ganti dengan autentikasi server (PHP + MySQL). Saat ini sesi hanya bertanda lokal. */
  localStorage.setItem(SES, JSON.stringify({user: u})); location.hash = '#/dashboard'; render();
});
render();

// agar efek sentuh (:active) berjalan di iPhone
document.addEventListener('touchstart', () => {}, {passive: true});
