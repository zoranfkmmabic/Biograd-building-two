/* Tema (svijetla je zadana) i oznaka da JavaScript radi. Učitava se u <head> prije prikaza, bez inline skripte (CSP). */
(function () {
  var r = document.documentElement;
  r.classList.add('js');
  try {
    var t = localStorage.getItem('theme');
    if (t === 'dark' || t === 'light') r.setAttribute('data-theme', t);
  } catch (e) { /* privatni način ili blokirana pohrana: ostaje svijetla tema */ }
})();
