/* СпектроЛаб · канбан-доска бэклога · логика (фронт) */
(function () {
  'use strict';

  /* ---------- исходные данные (встроенный снимок — работает без бэкенда) ---------- */
  var SEED = JSON.parse(document.getElementById('board-seed').textContent);

  var PRIO_ORDER = ['Must', 'Should', 'Could', "Won't"];
  var PRIO_BADGE = { "Won't": 'Wont' };
  var STATUS_COLORS = {
    'Готово': '#1e8449',
    'В работе': '#2e75b6',
    'К выполнению': '#27467c',
    'В бэклоге': '#8fa0b5',
    'Отложено': '#c3ccd8'
  };
  var EPIC_COLORS = ['#2e75b6', '#1f3864', '#1e8449', '#ca6f1e', '#7d5ba6', '#b7950b', '#6b7a80', '#c0392b'];

  /* ---------- состояние ---------- */
  var state = {
    mode: 'static',            // 'api' | 'static'
    data: null,                // {meta, columns, sprints, epics, cards}
    filter: { q: '', prios: {}, epic: '' },
    tab: 'board'
  };
  PRIO_ORDER.forEach(function (p) { state.filter.prios[p] = false; });

  var LS_KEY = 'spektrolab_board_overrides_v1';

  /* ---------- утилиты ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtH(h) {
    h = Math.round(h * 10) / 10;
    return (h % 1 === 0 ? String(h) : h.toFixed(1).replace('.', ',')) + ' ч';
  }
  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  }
  function cardsSP(list) { return list.reduce(function (s, c) { return s + c.sp; }, 0); }

  function toast(msg, ok) {
    var t = $('toast');
    t.textContent = msg;
    t.className = 'toast' + (ok ? ' ok' : '');
    t.hidden = false;
    clearTimeout(toast._tm);
    toast._tm = setTimeout(function () { t.hidden = true; }, 3800);
  }

  /* ---------- колонки ---------- */
  function columnOf(card) {
    if (card.status === 'Готово') return 'done';
    if (card.status === 'В работе') return 'doing';
    if (card.status === 'К выполнению') {
      if (card.sprint === 'Спринт 1') return 'sprint1';
      if (card.sprint === 'Спринт 2') return 'sprint2';
      return 'backlog';
    }
    return 'backlog'; // В бэклоге / Отложено (v2/v3)
  }

  /* правила при переносе карточки в колонку */
  var DROP_RULES = {
    backlog: function (c) { return { status: c.deferred ? c.status : 'В бэклоге', sprint: c.sprint }; },
    sprint1: function () { return { status: 'К выполнению', sprint: 'Спринт 1' }; },
    sprint2: function () { return { status: 'К выполнению', sprint: 'Спринт 2' }; },
    doing: function (c) { return { status: 'В работе', sprint: c.sprint }; },
    done: function (c) { return { status: 'Готово', sprint: c.sprint }; }
  };

  /* ---------- загрузка ---------- */
  function applyOverrides(cards) {
    try {
      var ov = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      cards.forEach(function (c) {
        if (ov[c.id]) {
          c.status = ov[c.id].status;
          c.sprint = ov[c.id].sprint || null;
        }
      });
    } catch (e) { /* пусто */ }
  }
  function saveOverride(card) {
    try {
      var ov = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      ov[card.id] = { status: card.status, sprint: card.sprint };
      localStorage.setItem(LS_KEY, JSON.stringify(ov));
    } catch (e) { /* пусто */ }
  }
  function clearOverrides() { localStorage.removeItem(LS_KEY); }

  function detectMode() {
    if (!window.fetch) return Promise.resolve('static');
    var ctl = new AbortController();
    var tm = setTimeout(function () { ctl.abort(); }, 1600);
    return fetch('/api/health', { signal: ctl.signal })
      .then(function (r) { clearTimeout(tm); return r.ok ? 'api' : 'static'; })
      .catch(function () { clearTimeout(tm); return 'static'; });
  }

  function loadData() {
    if (state.mode === 'api') {
      return fetch('/api/board')
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { state.data = d; return d; })
        .catch(function () { state.mode = 'static'; return loadStatic(); });
    }
    return Promise.resolve(loadStatic());
  }
  function loadStatic() {
    var d = JSON.parse(JSON.stringify(SEED));
    applyOverrides(d.cards);
    state.data = d;
    return d;
  }

  /* ---------- сохранение переноса ---------- */
  function persistMove(card) {
    if (state.mode === 'api') {
      return fetch('/api/card/' + card.id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: card.status, sprint: card.sprint })
      })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function () { toast(card.id + ' → ' + card.status + ' · сохранено на сервере', true); })
        .catch(function () {
          saveOverride(card);
          toast(card.id + ' → ' + card.status + ' · сервер недоступен, сохранено в браузере', false);
        });
    }
    saveOverride(card);
    toast(card.id + ' → ' + card.status + ' · сохранено в браузере (бэкенд не запущен)', true);
    return Promise.resolve();
  }

  function resetAll() {
    if (state.mode === 'api') {
      fetch('/api/reset', { method: 'POST' })
        .then(function () { return loadData(); })
        .then(function () { toast('Доска сброшена к плану ДЗ5', true); renderAll(); })
        .catch(function () { toast('Не удалось сбросить на сервере', false); });
    } else {
      clearOverrides();
      loadData().then(function () { toast('Изменения сброшены (localStorage очищен)', true); renderAll(); });
    }
  }

  /* ---------- фильтрация ---------- */
  function filtered(cards) {
    var f = state.filter, q = f.q.trim().toLowerCase();
    var anyPrio = PRIO_ORDER.some(function (p) { return f.prios[p]; });
    return cards.filter(function (c) {
      if (anyPrio && !f.prios[c.priority]) return false;
      if (f.epic && c.epic !== f.epic) return false;
      if (q) {
        var hay = (c.id + ' ' + c.title + ' ' + c.note + ' ' + c.epic_name + ' ' + c.status).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  /* ---------- KPI ---------- */
  function renderKPI() {
    var d = state.data, cards = d.cards, meta = d.meta;
    var done = cards.filter(function (c) { return c.status === 'Готово'; });
    var doing = cards.filter(function (c) { return c.status === 'В работе'; });
    var s1 = cards.filter(function (c) { return c.sprint === 'Спринт 1'; });
    var s2 = cards.filter(function (c) { return c.sprint === 'Спринт 2'; });
    var sp = meta.totals;

    var doingNote = doing.length
      ? esc(doing.map(function (c) { return c.id + ' · ' + c.sprint; }).join('; '))
      : 'свободно';
    var s1sum = cardsSP(s1), s2sum = cardsSP(s2);

    $('kpi').innerHTML =
      tile('Бэклог продукта', sp.cards + plural(sp.cards, ' карточка', ' карточки', ' карточек'),
        sp.sp + ' SP · ' + fmtH(sp.hours), '') +
      tile('Готово', done.length + ' · ' + cardsSP(done) + ' SP', 'в т. ч. ядро v0.3', 'done') +
      tile('В работе', doing.length ? esc(doing[0].id) : '0', doingNote, 'doing') +
      tile('Спринт 1 · 10–16.12', s1sum + ' SP', fmtH(d.sprints[0].planned_hours) + ' · ' + d.sprints[0].load_pct + ' % ёмкости · план 14 SP', 's1') +
      tile('Спринт 2 · 17–23.12', s2sum + ' SP', fmtH(d.sprints[1].planned_hours) + ' · ' + d.sprints[1].load_pct + ' % ёмкости · план 15 SP', 's2');

    function tile(label, value, note, cls) {
      return '<div class="tile ' + (cls || '') + '"><div class="t-label">' + esc(label) + '</div>' +
        '<div class="t-value">' + value + '</div><div class="t-note">' + esc(note) + '</div></div>';
    }
  }

  /* ---------- доска ---------- */
  function renderBoard() {
    var d = state.data;
    var list = filtered(d.cards);
    var byCol = {};
    d.columns.forEach(function (col) { byCol[col.id] = []; });
    list.forEach(function (c) { byCol[columnOf(c)].push(c); });

    /* порядок карточек: в спринтовых колонках — по убыванию SP, затем по ID */
    Object.keys(byCol).forEach(function (k) {
      byCol[k].sort(function (a, b) { return b.sp - a.sp || a.id.localeCompare(b.id); });
    });

    $('board').innerHTML = d.columns.map(function (col) {
      var cards = byCol[col.id];
      var live = cards.length + ' ' + plural(cards.length, 'карт.', 'карт.', 'карт.') +
        ' · ' + cardsSP(cards) + ' SP';
      return '<section class="col" data-col="' + col.id + '">' +
        '<div class="col-head"><div class="c-name"><span>' + esc(col.name) + '</span>' +
        '<span class="c-count">' + live + '</span></div>' +
        '<div class="c-hint">' + esc(col.hint) + '</div></div>' +
        '<div class="col-body">' +
        (cards.length ? cards.map(cardHTML).join('') : '<div class="col-empty">пусто</div>') +
        '</div></section>';
    }).join('');

    bindDnD();
    bindCards();

    function cardHTML(c) {
      var chips = [];
      chips.push('<span class="chip" title="' + esc(c.epic_name) + '">' + esc(c.epic) + '</span>');
      chips.push('<span class="chip">' + fmtH(c.hours) + '</span>');
      if (c.sprint && columnOf(c) !== 'sprint1' && columnOf(c) !== 'sprint2') {
        chips.push('<span class="chip sprint-live">' + esc(c.sprint) + '</span>');
      }
      if (c.deferred) chips.push('<span class="chip defer">отложено · ' + esc(c.deferred) + '</span>');
      if (c.buffer) chips.push('<span class="chip buffer" title="Снимается первой при отставании">буфер</span>');
      c.depends.forEach(function (dep) {
        chips.push('<span class="chip dep" title="Зависимость: ' + esc(dep) + '">→ ' + esc(dep) + '</span>');
      });
      var cls = ['card', 'prio-' + (PRIO_BADGE[c.priority] || c.priority)];
      if (c.status === 'Готово') cls.push('is-done');
      return '<article class="' + cls.join(' ') + '" draggable="true" data-id="' + c.id + '">' +
        '<div class="card-top"><span class="cid">' + esc(c.id) + '</span>' +
        '<span class="badge ' + (PRIO_BADGE[c.priority] || c.priority) + '">' + esc(c.priority) + '</span>' +
        '<span class="sp-chip">' + c.sp + ' SP</span></div>' +
        '<h4>' + esc(c.title) + '</h4>' +
        '<div class="card-meta">' + chips.join('') + '</div>' +
        (c.note ? '<p class="note" title="' + esc(c.note) + '">' + esc(c.note) + '</p>' : '') +
        '</article>';
    }
  }

  /* drag & drop */
  function bindDnD() {
    var dragged = null;
    var cols = document.querySelectorAll('.col');
    Array.prototype.forEach.call(document.querySelectorAll('.card'), function (el) {
      el.addEventListener('dragstart', function (e) {
        dragged = el.dataset.id;
        el.classList.add('dragging');
        try { e.dataTransfer.setData('text/plain', dragged); } catch (err) { /* IE */ }
        e.dataTransfer.effectAllowed = 'move';
      });
      el.addEventListener('dragend', function () { el.classList.remove('dragging'); });
    });
    Array.prototype.forEach.call(cols, function (col) {
      col.addEventListener('dragover', function (e) {
        e.preventDefault();
        e.dataTransfer && (e.dataTransfer.dropEffect = 'move');
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', function () { col.classList.remove('drag-over'); });
      col.addEventListener('drop', function (e) {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (!dragged) return;
        moveCard(dragged, col.dataset.col);
        dragged = null;
      });
    });
  }

  function moveCard(id, colId) {
    var card = state.data.cards.find(function (c) { return c.id === id; });
    if (!card) return;
    if (columnOf(card) === colId) return;
    var rule = DROP_RULES[colId];
    var upd = rule(card);
    card.status = upd.status;
    card.sprint = upd.sprint;
    if (colId !== 'backlog') card.deferred = null;

    persistMove(card).then(function () { renderAll(); });
  }

  /* модальное окно карточки */
  function openModal(id) {
    var c = state.data.cards.find(function (x) { return x.id === id; });
    if (!c) return;
    var m = $('modal');
    var epic = state.data.epics.find(function (e) { return e.id === c.epic; });
    $('modalBody').innerHTML =
      '<div class="m-head"><span class="cid" style="font-size:14px">' + esc(c.id) + '</span>' +
      '<span class="badge ' + (PRIO_BADGE[c.priority] || c.priority) + '">' + esc(c.priority) + '</span>' +
      '<span class="sp-chip">' + c.sp + ' SP · ' + fmtH(c.hours) + '</span>' +
      (c.buffer ? '<span class="chip buffer">буфер</span>' : '') +
      (c.deferred ? '<span class="chip defer">отложено · ' + esc(c.deferred) + '</span>' : '') +
      '</div>' +
      '<h3>' + esc(c.title) + '</h3>' +
      '<div class="card-meta">' +
      '<span class="chip" title="' + esc(epic ? epic.desc : '') + '">' + esc(c.epic) + ' · ' + esc(c.epic_name) + '</span>' +
      '<span class="chip">Статус: ' + esc(c.status) + '</span>' +
      (c.sprint ? '<span class="chip sprint-live">' + esc(c.sprint) + '</span>' : '') +
      '</div>' +
      '<div class="sec">Результат (Definition of Done)</div><p>' + esc(c.dod) + '</p>' +
      (c.note ? '<div class="sec">Заметка</div><p>' + esc(c.note) + '</p>' : '') +
      (c.depends.length ? '<div class="sec">Зависимости</div><p>' +
        c.depends.map(depCard).join(' ') + '</p>' : '');

    function depCard(dep) {
      var dc = state.data.cards.find(function (x) { return x.id === dep; });
      if (!dc) return '<span class="chip dep">' + esc(dep) + '</span>';
      return '<span class="chip dep" title="' + esc(dc.title) + ' · ' + esc(dc.status) + '">' +
        esc(dep) + ' — ' + esc(dc.title.length > 44 ? dc.title.slice(0, 44) + '…' : dc.title) + '</span>';
    }
    m.hidden = false;
  }
  function closeModal() { $('modal').hidden = true; }

  /* ---------- аналитика ---------- */
  function computeAnalytics() {
    var d = state.data, cards = d.cards;
    var moscow = PRIO_ORDER.map(function (p) {
      var list = cards.filter(function (c) { return c.priority === p; });
      return { prio: p, count: list.length, sp: cardsSP(list) };
    });
    var statDefs = [['Готово', ['Готово']], ['В работе', ['В работе']],
      ['К выполнению', ['К выполнению']], ['В бэклоге', ['В бэклоге']],
      ['Отложено', ['Отложено (v2)', 'Отложено (v3)']]];
    var statuses = statDefs.map(function (sd) {
      var list = cards.filter(function (c) { return sd[1].indexOf(c.status) !== -1; });
      return { name: sd[0], count: list.length, sp: cardsSP(list) };
    });
    var sprints = d.sprints.map(function (s) {
      var list = cards.filter(function (c) { return c.sprint === s.id; });
      var sp = cardsSP(list), hours = list.reduce(function (a, c) { return a + c.hours; }, 0);
      return Object.assign({}, s, {
        live_sp: sp, live_hours: hours, live_cards: list.length,
        live_load_pct: Math.round(hours / s.capacity_h * 100)
      });
    });
    var s1 = sprints[0], s2 = sprints[1];
    return {
      totals: d.meta.totals,
      moscow: moscow,
      statuses: statuses,
      sprints: sprints,
      total: {
        sp: s1.live_sp + s2.live_sp,
        hours: s1.live_hours + s2.live_hours,
        load_pct: Math.round((s1.live_hours + s2.live_hours) / (s1.capacity_h + s2.capacity_h) * 100)
      }
    };
  }

  function renderAnalytics() {
    var root = $('analytics');
    if (state.mode === 'api') {
      fetch('/api/analytics').then(function (r) { return r.json(); }).then(function (a) {
        draw(a);
      }).catch(function () { draw(computeAnalytics()); });
    } else {
      draw(computeAnalytics());
    }

    function draw(a) {
      var html = [];
      html.push(sprintChart(a));
      html.push(moscowDonut(a));
      html.push(statusBar(a));
      html.push(hoursBlock(a));
      html.push(planTable(a));
      root.innerHTML = html.join('');
    }
  }

  /* график: загрузка спринтов в SP против предела 13–16 */
  function sprintChart(a) {
    var W = 520, H = 240, padL = 46, padB = 40, padT = 18, padR = 14;
    var maxSP = 18;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var y = function (v) { return padT + plotH - (v / maxSP) * plotH; };
    var bandTop = y(16), bandBot = y(13);
    var bars = [
      { label: 'Спринт 1', v: a.sprints[0].live_sp, h: a.sprints[0].live_hours, pct: a.sprints[0].live_load_pct, sub: '10–16.12' },
      { label: 'Спринт 2', v: a.sprints[1].live_sp, h: a.sprints[1].live_hours, pct: a.sprints[1].live_load_pct, sub: '17–23.12' }
    ];
    var bw = 120, gap = (plotW - bars.length * bw) / (bars.length + 1);
    var svg = ['<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Загрузка спринтов">'];
    /* сетка */
    [0, 4, 8, 12, 16].forEach(function (v) {
      svg.push('<line x1="' + padL + '" y1="' + y(v) + '" x2="' + (W - padR) + '" y2="' + y(v) + '" stroke="#e3e9f2"/>');
      svg.push('<text x="' + (padL - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="#5b6b82">' + v + '</text>');
    });
    /* полоса ёмкости 13–16 SP */
    svg.push('<rect x="' + padL + '" y="' + bandTop + '" width="' + plotW + '" height="' + (bandBot - bandTop) + '" fill="#1e8449" opacity="0.10"/>');
    svg.push('<line x1="' + padL + '" y1="' + bandTop + '" x2="' + (W - padR) + '" y2="' + bandTop + '" stroke="#1e8449" stroke-dasharray="5 4" stroke-width="1.4"/>');
    svg.push('<text x="' + (W - padR - 4) + '" y="' + (bandTop - 5) + '" text-anchor="end" font-size="11" fill="#1e8449" font-weight="700">предел 13–16 SP</text>');
    /* столбцы */
    bars.forEach(function (b, i) {
      var x = padL + gap + i * (bw + gap);
      var over = b.v > 16;
      var color = over ? '#c0392b' : '#2e75b6';
      var bh = padT + plotH - y(b.v);
      svg.push('<rect x="' + x + '" y="' + y(b.v) + '" width="' + bw + '" height="' + bh + '" rx="7" fill="' + color + '" opacity="0.92"/>');
      svg.push('<text x="' + (x + bw / 2) + '" y="' + (y(b.v) - 8) + '" text-anchor="middle" font-size="15" font-weight="800" fill="' + color + '">' + b.v + ' SP</text>');
      svg.push('<text x="' + (x + bw / 2) + '" y="' + (padT + plotH + 16) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1f3864">' + b.label + '</text>');
      svg.push('<text x="' + (x + bw / 2) + '" y="' + (padT + plotH + 31) + '" text-anchor="middle" font-size="11" fill="#5b6b82">' + b.sub + ' · ' + fmtH(b.h) + ' · ' + b.pct + ' %</text>');
    });
    svg.push('<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="#b9c4d4"/>');
    svg.push('</svg>');
    return block('Загрузка спринтов', 'Story points против ёмкости соло-проекта (13–16 SP при 1 SP ≈ 1,5 ч)',
      svg.join(''),
      '<div class="an-note">Итого по двум спринтам: <b>' + a.total.sp + ' SP · ' + fmtH(a.total.hours) + '</b> — ' +
      a.total.load_pct + ' % двухнедельной ёмкости (40 ч). Перегруз закрыт буфером 20 % и помеченными буфер-карточками: при отставании первыми снимаются SPL-05, SPL-18, SPL-19.</div>', true);
  }

  function moscowDonut(a) {
    var total = a.moscow.reduce(function (s, m) { return s + m.count; }, 0) || 1;
    var colors = { 'Must': '#c0392b', 'Should': '#ca6f1e', 'Could': '#e3b93b', "Won't": '#8fa0b5' };
    var R = 62, CX = 92, CY = 92, SW = 30;
    var ang = -Math.PI / 2, segs = [];
    a.moscow.forEach(function (m) {
      var frac = m.count / total;
      var a2 = ang + frac * Math.PI * 2;
      var large = frac > 0.5 ? 1 : 0;
      var x1 = CX + R * Math.cos(ang), y1 = CY + R * Math.sin(ang);
      var x2 = CX + R * Math.cos(a2), y2 = CY + R * Math.sin(a2);
      if (frac >= 0.999) {
        segs.push('<circle cx="' + CX + '" cy="' + CY + '" r="' + R + '" fill="none" stroke="' + colors[m.prio] + '" stroke-width="' + SW + '"/>');
      } else if (frac > 0) {
        segs.push('<path d="M ' + x1 + ' ' + y1 + ' A ' + R + ' ' + R + ' 0 ' + large + ' 1 ' + x2 + ' ' + y2 + '" fill="none" stroke="' + colors[m.prio] + '" stroke-width="' + SW + '"/>');
      }
      ang = a2;
    });
    var svg = '<svg viewBox="0 0 184 184" style="max-width:184px">' + segs.join('') +
      '<text x="92" y="88" text-anchor="middle" font-size="21" font-weight="800" fill="#1f3864">' + total + '</text>' +
      '<text x="92" y="106" text-anchor="middle" font-size="10.5" fill="#5b6b82">карточек</text></svg>';
    var legend = a.moscow.map(function (m) {
      return '<span class="li"><span class="sw" style="background:' + colors[m.prio] + '"></span>' +
        '<b>' + esc(m.prio) + '</b> ' + m.count + ' ' + plural(m.count, 'карточка', 'карточки', 'карточек') +
        ' · ' + m.sp + ' SP</span>';
    }).join('');
    return block('Приоритеты MoSCoW', 'Must — обязательно для MVP, Won\'t — осознанно за v2/v3',
      svg, '<div class="legend">' + legend + '</div>');
  }

  function statusBar(a) {
    var total = a.statuses.reduce(function (s, x) { return s + x.count; }, 0) || 1;
    var W = 520, H = 46, x = 0;
    var segs = a.statuses.map(function (s) {
      var w = s.count / total * W;
      var el = '<rect x="' + x + '" y="4" width="' + Math.max(w - 1.5, 0) + '" height="30" rx="5" fill="' +
        (STATUS_COLORS[s.name] || '#999') + '"/>';
      if (w > 34) {
        el += '<text x="' + (x + w / 2) + '" y="24" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">' + s.count + '</text>';
      }
      x += w;
      return el;
    });
    var legend = a.statuses.map(function (s) {
      return '<span class="li"><span class="sw" style="background:' + (STATUS_COLORS[s.name] || '#999') + '"></span>' +
        '<b>' + esc(s.name) + '</b> ' + s.count + ' · ' + s.sp + ' SP</span>';
    }).join('');
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '">' + segs.join('') + '</svg>';
    return block('Статусы карточек', 'Живое распределение по колонкам доски',
      svg, '<div class="legend">' + legend + '</div>');
  }

  function hoursBlock(a) {
    var rows = a.sprints.map(function (s) {
      var w1 = Math.min(s.live_hours / 24 * 100, 100);
      var cap = s.capacity_h / 24 * 100;
      var avail = s.available_h / 24 * 100;
      var over = s.live_hours > s.available_h;
      return '<div style="margin-bottom:12px">' +
        '<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px">' +
        '<b>' + esc(s.id) + ' · ' + s.dates + '</b><span style="color:' + (over ? '#c0392b' : '#1e8449') + ';font-weight:800">' +
        fmtH(s.live_hours) + ' из ' + s.capacity_h + ' ч (' + s.live_load_pct + ' %)</span></div>' +
        '<div style="position:relative;height:18px;background:#eef2f8;border-radius:6px">' +
        '<div style="position:absolute;left:0;top:0;height:100%;width:' + w1 + '%;background:' +
        (over ? 'linear-gradient(90deg,#2e75b6,#c0392b)' : '#2e75b6') + ';border-radius:6px"></div>' +
        '<div style="position:absolute;left:' + avail + '%;top:-3px;height:24px;width:2px;background:#1e8449" title="Доступно после буфера: ' + s.available_h + ' ч"></div>' +
        '<div style="position:absolute;left:' + cap + '%;top:-3px;height:24px;width:2px;background:#5b6b82" title="Ёмкость: ' + s.capacity_h + ' ч"></div>' +
        '</div></div>';
    }).join('');
    var notes = a.sprints.map(function (s) {
      return '<div class="an-note"><b>' + esc(s.id) + ':</b> <span class="check-warn">' + esc(s.check) + '</span><br>' +
        'Буфер-карточки: ' + esc(s.buffer_cards) + '. Что режем: ' + esc(s.cut) + '</div>';
    }).join('');
    return block('Часы против ёмкости', 'План часов на фоне ёмкости (серая черта) и доступных часов после буфера (зелёная черта)',
      '<div style="padding:4px 2px">' + rows + '</div>', notes, true);
  }

  function planTable(a) {
    var s = a.sprints;
    var t1 = s[0], t2 = s[1];
    var rows = s.map(function (x) {
      return '<tr><td><b>' + esc(x.id) + '</b></td><td>' + esc(x.dates) + '</td>' +
        '<td class="num">' + x.capacity_h + '</td><td class="num">' + x.buffer_h + '</td>' +
        '<td class="num">' + x.available_h + '</td><td class="num">' + x.planned_sp + '</td>' +
        '<td class="num">' + fmtH(x.planned_hours) + '</td><td class="num">' + x.planned_cards + '</td>' +
        '<td class="num" style="color:' + (x.load_pct > 100 ? '#c0392b' : '#1e8449') + ';font-weight:700">' + x.load_pct + ' %</td></tr>';
    }).join('');
    var tot = '<tr class="total"><td>Итого</td><td>10–23.12.2026 (14 дней)</td><td class="num">' +
      (t1.capacity_h + t2.capacity_h) + '</td><td class="num">' + (t1.buffer_h + t2.buffer_h) + '</td>' +
      '<td class="num">' + (t1.available_h + t2.available_h) + '</td><td class="num">' +
      (t1.planned_sp + t2.planned_sp) + '</td><td class="num">' + fmtH(t1.planned_hours + t2.planned_hours) +
      '</td><td class="num">' + (t1.planned_cards + t2.planned_cards) + '</td><td class="num">' +
      Math.round((t1.planned_hours + t2.planned_hours) / (t1.capacity_h + t2.capacity_h) * 100) + ' %</td></tr>';
    return block('План спринтов и ёмкость', 'Проверка оценок задач против доступного времени соло-проекта (план ДЗ5)',
      '<table class="plan"><thead><tr><th>Спринт</th><th>Даты</th><th>Ёмкость, ч</th><th>Буфер, ч</th>' +
      '<th>Доступно, ч</th><th>SP</th><th>Часы</th><th>Карт.</th><th>Загрузка</th></tr></thead>' +
      '<tbody>' + rows + tot + '</tbody></table>',
      '<div class="an-note">' + esc(state.data.meta.protection) + '. ' +
      esc(state.data.meta.sprint_capacity) + '. До защиты берём только Must-карточки спринтов; Should (SPL-18, SPL-19, SPL-20) — резерв, Could — при запасе времени.</div>', true);
  }

  function block(title, sub, body, extra, wide) {
    return '<section class="an-block' + (wide ? ' wide' : '') + '"><h3>' + title + '</h3><p class="an-sub">' + sub + '</p>' + body + extra + '</section>';
  }

  /* ---------- панель фильтров ---------- */
  function renderToolbar() {
    var chips = ['<button class="pchip all" data-p="__all__">Все</button>'];
    PRIO_ORDER.forEach(function (p) {
      chips.push('<button class="pchip" data-p="' + esc(p) + '">' + esc(p) + '</button>');
    });
    $('prioChips').innerHTML = chips.join('');
    var opts = ['<option value="">Все эпики</option>'];
    state.data.epics.forEach(function (e) {
      opts.push('<option value="' + esc(e.id) + '">' + esc(e.id) + ' · ' + esc(e.name) + '</option>');
    });
    $('epicSelect').innerHTML = opts.join('');
    markChips();
  }
  function markChips() {
    var any = PRIO_ORDER.some(function (p) { return state.filter.prios[p]; });
    Array.prototype.forEach.call(document.querySelectorAll('.pchip'), function (b) {
      var p = b.dataset.p;
      b.classList.toggle('on', p === '__all__' ? !any : state.filter.prios[p]);
    });
  }

  function bindToolbar() {
    $('search').addEventListener('input', function () {
      state.filter.q = this.value; renderBoard(); renderKPI();
    });
    $('prioChips').addEventListener('click', function (e) {
      var b = e.target.closest('.pchip');
      if (!b) return;
      var p = b.dataset.p;
      if (p === '__all__') { PRIO_ORDER.forEach(function (x) { state.filter.prios[x] = false; }); }
      else { state.filter.prios[p] = !state.filter.prios[p]; }
      markChips(); renderBoard(); renderKPI();
    });
    $('epicSelect').addEventListener('change', function () {
      state.filter.epic = this.value; renderBoard(); renderKPI();
    });
    $('resetBtn').addEventListener('click', resetAll);
  }

  function bindTabs() {
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.addEventListener('click', function () {
        state.tab = b.dataset.tab;
        Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (x) {
          x.classList.toggle('active', x === b);
        });
        $('view-board').hidden = state.tab !== 'board';
        $('view-analytics').hidden = state.tab !== 'analytics';
        if (state.tab === 'analytics') renderAnalytics();
      });
    });
  }

  function bindModal() {
    $('modal').addEventListener('click', function (e) {
      if (e.target === this || e.target.classList.contains('m-close')) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
    });
  }

  function bindCards() {
    Array.prototype.forEach.call(document.querySelectorAll('.card'), function (el) {
      el.addEventListener('click', function () { openModal(el.dataset.id); });
    });
  }

  function renderModeBadge() {
    var b = $('modeBadge');
    if (state.mode === 'api') {
      b.classList.add('api');
      $('modeText').textContent = 'бэкенд подключён';
      b.title = 'Изменения статусов сохраняются на сервере (FastAPI).';
    } else {
      b.classList.remove('api');
      $('modeText').textContent = 'локальный режим';
      b.title = 'Бэкенд не запущен: данные встроены в страницу, изменения хранятся в этом браузере.';
    }
  }

  function renderAll() {
    renderKPI();
    renderBoard();
    renderToolbar();
    markChips();
    if (state.tab === 'analytics') renderAnalytics();
  }

  /* ---------- старт ---------- */
  detectMode()
    .then(function (m) { state.mode = m; renderModeBadge(); return loadData(); })
    .then(function () {
      renderAll();
      bindToolbar();
      bindTabs();
      bindModal();
    })
    .catch(function (err) {
      document.body.insertAdjacentHTML('afterbegin',
        '<div style="background:#c0392b;color:#fff;padding:10px 20px;font-size:14px">Ошибка загрузки данных доски: ' +
        esc(err && err.message || err) + '</div>');
    });
})();
