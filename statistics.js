/* Palpite: estatísticas por modalidade, sem reconstruir dados que não foram guardados. */
(function (root) {
  'use strict';
  const MODES = ['daily', 'free', 'replay', 'archive'];
  const MODE_NAMES = { daily: 'Do dia', free: 'Livre', replay: 'Repetições', archive: 'Anteriores · primeira partida' };
  const nonnegative = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  // db.results is an append-only completion ledger, in completion order.
  function summarize(db, today, currentStreak) {
    const records = Array.isArray(db?.results) ? db.results : [];
    const valid = records.filter(r => r && MODES.includes(r.mode) && typeof r.won === 'boolean' && Number.isInteger(r.attempts) && r.attempts >= 1 && r.attempts <= 6);
    const byMode = {};
    for (const mode of MODES) {
      const games = valid.filter(r => r.mode === mode);
      const wins = games.filter(r => r.won).length;
      const distribution = Array.from({ length: 6 }, (_, i) => games.filter(r => r.won && r.attempts === i + 1).length);
      // Consecutive completed victories for modes without a daily calendar.
      // Legacy records may establish individual outcomes but not order: they do not contribute to this run.
      const ordered = games.filter(r => !r.legacy);
      let current = 0, best = 0;
      for (const game of ordered) {
        current = game.won ? current + 1 : 0;
        best = Math.max(best, current);
      }
      if (mode === 'daily') {
        // Existing authoritative sequence tracking is retained, including the pre-migration history.
        current = nonnegative(currentStreak);
        best = Math.max(current, nonnegative(db?.best));
      }
      byMode[mode] = { played: games.length, wins, winRate: games.length ? Math.round(100 * wins / games.length) : null, distribution, current, best, legacy: games.length - ordered.length, orderedGames: ordered.length };
    }
    const baseline = db?.legacyTotals || null;
    const oldTotal = baseline ? nonnegative(baseline.total) : 0;
    const oldWins = baseline ? Math.min(oldTotal, nonnegative(baseline.wins)) : 0;
    return { byMode, legacy: { total: oldTotal, wins: oldWins }, known: valid.length, today };
  }
  function render(db, today, currentStreak) {
    const model = summarize(db, today, currentStreak);
    let body = '<div class="palpite-stats">';
    body += '<p>Resultados registrados por modalidade. Partidas em andamento não contam.</p>';
    body += '<style>.palpite-stats section{border-top:1px solid var(--rule);padding:10px 0}.palpite-stats h3{margin:0 0 4px;text-align:left}.palpite-stats .numbers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;text-align:center;font-size:12px}.palpite-stats .numbers strong{display:block;font-size:19px;color:var(--accent)}.palpite-stats .seq{font-size:13px;margin:8px 0}.palpite-stats .dist{display:grid;grid-template-columns:18px 1fr 25px;gap:4px 6px;align-items:center;font-size:12px}.palpite-stats .track{height:9px;background:var(--key);border-radius:4px;overflow:hidden}.palpite-stats .bar{height:100%;background:var(--accent);border-radius:4px}.palpite-stats .note{font-size:12px;color:var(--secondary)}</style>';
    for (const mode of MODES) {
      const stats = model.byMode[mode], max = Math.max(1, ...stats.distribution);
      body += '<section><h3>' + MODE_NAMES[mode] + '</h3><div class="numbers">';
      body += '<span><strong>' + stats.played + '</strong>Concluídas</span><span><strong>' + stats.wins + '</strong>Vitórias</span><span><strong>' + (stats.winRate === null ? '—' : stats.winRate + '%') + '</strong>Aproveitamento</span></div>';
      if (mode === 'daily') {
        body += '<p class="seq">Sequência diária: <strong>' + stats.current + '</strong> · Recorde: <strong>' + stats.best + '</strong></p>';
      } else if (stats.orderedGames) {
        body += '<p class="seq">Sequência registrada: <strong>' + stats.current + '</strong> · Recorde registrado: <strong>' + stats.best + '</strong></p>';
      } else {
        body += '<p class="seq">Sequência registrada: — · Recorde registrado: —</p>';
      }
      body += '<p class="seq">Vitórias por número de tentativas</p><div class="dist" aria-label="Distribuição de vitórias">';
      for (let i = 0; i < 6; i++) {
        const count = stats.distribution[i];
        body += '<span>' + (i + 1) + '</span><div class="track" aria-hidden="true"><div class="bar" style="width:' + (100 * count / max).toFixed(2) + '%"></div></div><span aria-label="' + count + ' vitórias em ' + (i + 1) + ' tentativas">' + count + '</span>';
      }
      body += '</div>';
      if (stats.legacy && mode !== 'daily') body += '<p class="note">Resultados anteriores recuperados contam para vitórias e tentativas, mas não para sequências sem ordem comprovada.</p>';
      body += '</section>';
    }
    if (model.legacy.total) {
      body += '<section><h3>Histórico anterior à atualização</h3><p>' + model.legacy.total + ' concluídas · ' + model.legacy.wins + ' vitórias · ' + Math.round(100 * model.legacy.wins / model.legacy.total) + '% de aproveitamento nos modos diário e livre juntos.</p><p class="note">O formato anterior não registrava a modalidade e as tentativas de todas as partidas. Estes totais originais foram preservados e podem se sobrepor aos resultados recuperados acima; não os some.</p></section>';
    }
    body += '<p class="note">Apenas a sequência diária depende de dias consecutivos. As demais contam vitórias consecutivas em partidas registradas após a atualização. Os dados ficam neste navegador.</p></div>';
    return body;
  }
  root.PalpiteStats = { summarize, render };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PalpiteStats;
})(typeof globalThis !== 'undefined' ? globalThis : this);
