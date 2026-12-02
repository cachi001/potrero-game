// Potrero 5 — nombre de marca para las vistas HTML del sistema de diseño y las maquetas.
// Para renombrar: cambiá BRAND_NAME acá y todas las vistas se actualizan.
(function () {
  var BRAND_NAME = 'Potrero 5';
  window.P5_BRAND_NAME = BRAND_NAME;
  function apply() {
    var nodes = document.querySelectorAll('[data-brand-name]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = BRAND_NAME;
    if (document.title.indexOf('{brand}') !== -1) {
      document.title = document.title.replace('{brand}', BRAND_NAME);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
})();
