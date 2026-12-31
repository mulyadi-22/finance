/* Bebek pengawas: ikut berjalan setiap pindah halaman. */
(() => {
  const PESAN = {
    dashboard: 'Kwek! Aku awasi keuanganmu.',
    bank: 'Rajin menabung, ya!',
    ewallet: 'Jangan boros jajan!',
    tabungan: 'Hebat, tabungannya dijaga!',
    history: 'Ayo cek pengeluaranmu.',
    settings: 'Atur yang rapi, kwek!',
    login: 'Masuk dulu, kwek!'
  };
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'bebek'; el.setAttribute('aria-label', 'Bebek pengawas');
  el.innerHTML = '<span class="balon"></span><span class="badan">&#129414;</span>';
  document.body.appendChild(el);
  const balon = el.querySelector('.balon'); let timer;
  function jalan() {
    const h = location.hash.slice(2).split('/')[0] || 'dashboard';
    balon.textContent = PESAN[h] || PESAN.dashboard;
    el.classList.remove('masuk', 'bicara'); void el.offsetWidth; el.classList.add('masuk', 'bicara');
    clearTimeout(timer); timer = setTimeout(() => el.classList.remove('bicara'), 3500);
  }
  el.addEventListener('click', jalan);
  addEventListener('hashchange', jalan);
  jalan();
})();
