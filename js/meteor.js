/* Meteor jatuh mengenai kotak lalu meletus kecil. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const buat = (cls, x, y) => { const e = document.createElement('i'); e.className = cls; e.style.left = x + 'px'; e.style.top = y + 'px'; e.setAttribute('aria-hidden', 'true'); document.body.appendChild(e); return e; };
  function letus(x, y) {
    for (let n = 0; n < 10; n++) {
      const p = buat('percik', x, y), s = n / 10 * Math.PI * 2, r = 22 + Math.random() * 26;
      p.animate([{transform: 'translate(0,0) scale(1)', opacity: 1}, {transform: 'translate(' + Math.cos(s) * r + 'px,' + Math.sin(s) * r + 'px) scale(.2)', opacity: 0}], {duration: 600, easing: 'ease-out'}).onfinish = () => p.remove();
    }
  }
  function jatuh() {
    const kotak = [...document.querySelectorAll('main .card:not(.total):not(.semangat), .login .card')].filter(c => { const r = c.getBoundingClientRect(); return r.top > 60 && r.top < innerHeight - 40; });
    if (document.hidden || !kotak.length) return;
    const r = kotak[Math.floor(Math.random() * kotak.length)].getBoundingClientRect();
    const x = r.left + 30 + Math.random() * Math.max(1, r.width - 60), y = r.top, m = buat('meteor', x, y);
    m.animate([{transform: 'translate(260px,-260px)', opacity: 0}, {opacity: 1, offset: .2}, {transform: 'translate(0,0)', opacity: 1}], {duration: 900, easing: 'ease-in'}).onfinish = () => { m.remove(); letus(x, y); };
  }
  setInterval(jatuh, 2800);
})();
