/* Opções independentes: o contraste é preferência visual, a dificuldade pertence à partida. */
(function (root) {
  'use strict';
  let active;
  let changed;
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
    $('hard').onclick = () => {
      if (!active || $('hard').disabled || active.rows.length) return;
      active.hard = !active.hard;
      $('hard').setAttribute('aria-pressed', String(active.hard));
      if (typeof changed === 'function') changed();
    };
  }
  function sync(game, done, onHardChange) {
    active = game;
    changed = onHardChange;
    if (typeof game.hard !== 'boolean') game.hard = false;
    const button = $('hard');
    button.disabled = !!done || game.rows.length > 0;
    button.setAttribute('aria-pressed', String(game.hard));
    button.title = button.disabled ? 'O modo escolhido fica fixo após o primeiro palpite.' : 'Exigir que todos os próximos palpites respeitem as pistas positivas.';
  }
  function labelKey(key, mark) {
    const letter = key.textContent.trim();
    key.setAttribute('aria-label', letter + (labels[mark] ? ': ' + labels[mark] : ''));
  }
  root.PalpiteAccessibility = {init, sync, labelKey};
})(window);
