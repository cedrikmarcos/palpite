/* Preferência de contraste e rótulos acessíveis do teclado. */
(function (root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const labels = ['', 'ausente ou repetida em excesso', 'em outra posição', 'na posição certa'];
  function updateContrast() {
    const enabled = document.documentElement.classList.contains('high-contrast');
    $('contrast').setAttribute('aria-pressed', String(enabled));
    try { localStorage.setItem('palpite-contrast', enabled ? '1' : '0'); } catch {}
  }
  function init() {
    try {
      document.documentElement.classList.toggle('high-contrast', localStorage.getItem('palpite-contrast') === '1');
    } catch {}
    $('contrast').setAttribute('aria-pressed', String(document.documentElement.classList.contains('high-contrast')));
    $('contrast').onclick = () => {
      document.documentElement.classList.toggle('high-contrast');
      updateContrast();
    };
  }
  function labelKey(key, mark) {
    const letter = key.textContent.trim();
    key.setAttribute('aria-label', letter + (labels[mark] ? ': ' + labels[mark] : ''));
  }
  root.PalpiteAccessibility = {init, labelKey};
})(window);
