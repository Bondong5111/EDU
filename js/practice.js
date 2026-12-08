'use strict';
/* =========================================================
 * 연습 습관: 이번 달 목표 하나 · 그날 점수와 한 줄 메모 · 월말 녹음/영상과 지난달 비교
 *   - 습관에 practice: true 를 켜면 연습 습관이 됩니다 (나 → 목표 · 습관)
 *   - 그날 기록   state.pnotes['YYYY-MM-DD|습관id']  = {score: 1~5, memo}
 *   - 그달 기록   state.pmonths['YYYY-MM|습관id']    = {focus, link, review}
 * 점수나 메모를 남기면 그날 습관 체크도 같이 됩니다.
 * ========================================================= */
const ymOf = (date) => date.slice(0, 7);
const thisYm = () => ymOf(todayStr());
const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const ymLabel = (ym) => { const [y, m] = ym.split('-').map(Number); return `${y}년 ${m}월`; };
const lastDayOf = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const isUrl = (s) => /^https?:\/\/\S+$/i.test(String(s || '').trim());

const practiceHabits = () => state.habits.filter((h) => h.practice);
const pNote = (date, hid) => state.pnotes[date + '|' + hid] || null;
const pMonth = (ym, hid) => state.pmonths[ym + '|' + hid] || {};

function setPNote(date, hid, field, value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || date > todayStr()) return;
  const k = date + '|' + hid, n = { ...(state.pnotes[k] || {}) };
  if (value == null || value === '') delete n[field]; else n[field] = value;
  if (Object.keys(n).length) state.pnotes[k] = n; else delete state.pnotes[k];
  if (Object.keys(n).length && !isChecked(date, hid)) toggleHabit(date, hid); // 점수·메모를 남긴 날은 한 날
  save();
}
function setPMonth(ym, hid, field, value) {
  if (!/^\d{4}-\d{2}$/.test(ym || '')) return;
  const k = ym + '|' + hid, m = { ...(state.pmonths[k] || {}) };
  if (value == null || value === '') delete m[field]; else m[field] = value;
  if (Object.keys(m).length) state.pmonths[k] = m; else delete state.pmonths[k];
  save();
}
// 습관을 지울 때 그 습관의 연습 기록도 함께 정리
function dropPracticeOf(hid) {
  for (const table of [state.pnotes, state.pmonths]) for (const k of Object.keys(table)) if (k.slice(k.indexOf('|') + 1) === hid) delete table[k];
}

// 그 달 1일부터 (이번 달이면 오늘까지, 지난달이면 말일까지)
function monthDates(ym) {
  const out = [], today = todayStr();
  for (let d = 1; d <= lastDayOf(ym); d++) { const s = `${ym}-${pad(d)}`; if (s > today) break; out.push(s); }
  return out;
}
function monthStats(h, ym) {
  const days = monthDates(ym);
  const done = days.filter((d) => isChecked(d, h.id)).length;
  const scores = days.map((d) => pNote(d, h.id)?.score).filter((v) => v != null);
  const want = Math.max(1, Math.round((days.length * (h.target || 7)) / 7));
  return { days: days.length, done, want, rate: days.length ? Math.min(100, (done / want) * 100) : null, avg: mean(scores), scored: scores.length };
}
const hasMonth = (h, ym) => { const m = pMonth(ym, h.id); return !!(m.focus || m.link || m.review) || monthStats(h, ym).done > 0; };

/* ---------- 조각 ---------- */
const scoreButtons = (sel) => `<span class="pscore-label">목표 점수</span>` + [1, 2, 3, 4, 5].map((n) =>
  `<button type="button" class="pscore ${sel === n ? 'on' : ''}" data-score="${n}" aria-pressed="${sel === n}" aria-label="${n}점">${n}</button>`).join('');
const dots = (n) => n == null ? '<span class="muted">점수 없음</span>' : `<span class="pdots" aria-label="${n}점">${'●'.repeat(n)}<i>${'●'.repeat(5 - n)}</i></span>`;
const habitLabel = (h) => `${esc(h.icon || '')} ${esc(h.name)}`.trim();

/* ---------- 홈: 연습 카드 ---------- */
function renderPracticeHome() {
  const box = $('#home-practice');
  if (!box) return;
  const hs = practiceHabits();
  box.hidden = !hs.length;
  if (!hs.length) { box.innerHTML = ''; return; }
  if (box.contains(document.activeElement) && document.activeElement.matches('input, textarea')) return; // 입력 중이면 그대로
  const today = todayStr(), ym = thisYm(), left = lastDayOf(ym) - +today.slice(8);
  let nudge = '';
  if (left <= 2) nudge = `<div class="notice">🎙️ ${left === 0 ? '오늘이 이번 달 마지막 날이에요' : `이번 달이 ${left}일 남았어요`}. ‘월별 보기’에서 녹음·영상을 남기고 지난달과 비교해 보세요.</div>`;
  else if (+today.slice(8) <= 3 && hs.some((h) => !pMonth(ym, h.id).focus)) nudge = '<div class="notice">새 달이에요. 습관마다 이번 달 목표를 <strong>하나만</strong> 정해 보세요.</div>';
  box.innerHTML = `<div class="card-head"><h2>연습</h2><span class="muted">${ymLabel(ym)}</span></div>${nudge}` + hs.map((h) => {
    const st = monthStats(h, ym), n = pNote(today, h.id) || {}, m = pMonth(ym, h.id), on = isChecked(today, h.id);
    return `<div class="prac" data-hid="${esc(h.id)}" data-date="${today}" data-ym="${ym}">
      <div class="prac-head"><strong class="grow">${habitLabel(h)}</strong>
        <span class="sub">이번 달 ${st.done}일${st.avg != null ? ` · 평균 ${st.avg.toFixed(1)}점` : ''}</span></div>
      <label class="prac-focus">이번 달 목표<input class="pm-focus" maxlength="60" value="${esc(m.focus || '')}" placeholder="하나만 정해요 (예: 고음에서 목 안 조이기)" /></label>
      <div class="prac-today">
        <button type="button" class="hchip ${on ? 'on' : ''}" data-hid="${esc(h.id)}" data-date="${today}" aria-pressed="${on}">오늘 했어요</button>
        <div class="pscore-row" role="group" aria-label="이번 달 목표를 얼마나 지켰나요">${scoreButtons(n.score)}</div>
      </div>
      <input class="pn-memo" maxlength="120" value="${esc(n.memo || '')}" placeholder="한 줄 메모 (선택) · 오늘 느낀 점" aria-label="한 줄 메모" />
      <button type="button" class="link prac-more" data-psheet="${esc(h.id)}">월별 보기 ${ico('right')}</button>
    </div>`;
  }).join('');
}

/* ---------- 빠른 기록 창 · 기록 탭 하루 카드 ---------- */
function practiceSheetRows(date) {
  const hs = practiceHabits();
  if (!hs.length) return '';
  return `<div class="field-label">연습 <span class="muted">점수를 누르면 습관도 체크돼요</span></div>` + hs.map((h) => {
    const n = pNote(date, h.id) || {};
    return `<div class="prac compact" data-hid="${esc(h.id)}" data-date="${date}">
      <div class="prac-today"><strong class="grow">${habitLabel(h)}</strong><div class="pscore-row">${scoreButtons(n.score)}</div></div>
      <input class="pn-memo" maxlength="120" value="${esc(n.memo || '')}" placeholder="한 줄 메모 (선택)" aria-label="${esc(h.name)} 메모" />
    </div>`;
  }).join('');
}
function renderPracticeInSheet(date, force) {
  const box = $('#ck-practice');
  if (!box) return;
  if (!force && box.contains(document.activeElement)) return;
  box.innerHTML = practiceSheetRows(date);
  box.hidden = !box.innerHTML;
}
function practiceDayHtml(date) {
  const rows = state.habits.filter((h) => pNote(date, h.id)).map((h) => {
    const n = pNote(date, h.id);
    return `<li><span class="grow"><strong>${habitLabel(h)}</strong>${n.memo ? `<div class="sub">${esc(n.memo)}</div>` : ''}</span>${n.score != null ? dots(n.score) : ''}</li>`;
  });
  return rows.length ? `<div class="journal"><small>연습</small><ul class="list tight">${rows.join('')}</ul></div>` : '';
}

/* ---------- 월별 보기 ---------- */
const pui = { hid: null, ym: null };
function openPracticeSheet(hid) {
  pui.hid = hid; pui.ym = thisYm();
  $('#psheet').hidden = false;
  document.body.classList.add('sheet-open');
  $('#ps-saved').textContent = '';
  renderPracticeSheet(true);
}
function closePracticeSheet() {
  if ($('#psheet').hidden) return;
  if ($('#psheet').contains(document.activeElement)) document.activeElement.blur(); // 입력 중이던 값 저장
  $('#psheet').hidden = true;
  if ($('#sheet').hidden) document.body.classList.remove('sheet-open');
  render();
}
function renderPracticeSheet(force = false) {
  const h = state.habits.find((x) => x.id === pui.hid);
  if (!h) { $('#psheet').hidden = true; document.body.classList.remove('sheet-open'); return; }
  const body = $('#psheet-body');
  if (!force && body.contains(document.activeElement) && document.activeElement.matches('input, textarea')) return;
  const ym = pui.ym, prev = addMonths(ym, -1), cur = ym === thisYm();
  const st = monthStats(h, ym), ps = monthStats(h, prev), m = pMonth(ym, h.id), pm = pMonth(prev, h.id);
  const tile = (label, value, sub = '') => `<div class="stat"><div class="label">${label}</div><div class="value">${value}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
  const delta = (d, unit, digits = 0) => (Math.abs(d) < (digits ? 0.05 : 0.5) ? '비슷' : `<span class="${d > 0 ? 'pos' : 'neg'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(digits)}${unit}</span>`);
  const prevHas = hasMonth(h, prev);
  const cmpRate = prevHas && ps.rate != null && st.rate != null ? delta(st.rate - ps.rate, '%p') : '–';
  const cmpScore = prevHas && ps.avg != null && st.avg != null ? `점수 ${delta(st.avg - ps.avg, '점', 1)}` : '';

  const days = monthDates(ym).filter((d) => isChecked(d, h.id) || pNote(d, h.id)).reverse();
  const dayRows = days.map((d) => {
    const n = pNote(d, h.id) || {}, dt = parseYmd(d);
    return `<li><span class="ps-date">${dt.getMonth() + 1}.${dt.getDate()}<small>${WEEK[dt.getDay()]}</small></span>
      ${n.score != null ? dots(n.score) : '<span class="pdots none">체크만</span>'}
      <span class="grow sub">${esc(n.memo || '')}</span></li>`;
  }).join('');

  const linkView = (v) => (isUrl(v) ? `<a class="btn ghost small" href="${esc(v.trim())}" target="_blank" rel="noopener">${ico('ext')}열기</a>` : '');
  $('#psheet-title').textContent = `${h.icon ? h.icon + ' ' : ''}${h.name}`;
  body.innerHTML = `
    <div class="ps-nav">
      <button type="button" class="icon-btn" data-pm-step="-1" aria-label="이전 달">${ico('left')}</button>
      <h3>${ymLabel(ym)}</h3>
      <button type="button" class="icon-btn" data-pm-step="1" aria-label="다음 달" ${cur ? 'disabled' : ''}>${ico('right')}</button>
    </div>
    <div data-hid="${esc(h.id)}" data-ym="${ym}" class="ps-month">
      <label>${ymLabel(ym)} 목표<input class="pm-focus" maxlength="60" value="${esc(m.focus || '')}" placeholder="이번 달 고칠 것 하나" /></label>
      <div class="stats compact">
        ${tile('실천', `${st.done}일`, `목표 ${st.want}일${st.rate != null ? ` · ${Math.round(st.rate)}%` : ''}`)}
        ${tile('평균 점수', st.avg != null ? st.avg.toFixed(1) + '점' : '–', st.scored ? `${st.scored}일 기록` : '점수를 남기면 계산돼요')}
        ${tile('지난달 대비', cmpRate, prevHas ? (cmpScore || '실천률 기준') : '지난달 기록 없음')}
      </div>
      <div class="field-label">날짜별 기록</div>
      <ul class="list tight ps-days">${dayRows || emptyLi(cur ? '아직 이번 달 기록이 없어요. 홈의 연습 카드에서 체크해 보세요' : '이 달은 기록이 없어요')}</ul>
      <div class="field-label">월말 기록 <span class="muted">같은 곡·같은 동작으로 한 달에 한 번</span></div>
      <label>녹음·영상 위치<span class="link-row"><input class="pm-link" maxlength="300" value="${esc(m.link || '')}" placeholder="링크(https://…) 또는 ‘카톡 나와의 채팅 12/31’" />${linkView(m.link)}</span></label>
      <label>한 줄 회고<textarea class="pm-review" rows="2" maxlength="300" placeholder="무엇이 늘었고, 다음 달엔 무엇을 고칠까요?">${esc(m.review || '')}</textarea></label>
    </div>
    <div class="ps-compare">
      <h3>지난달 · ${ymLabel(prev)}</h3>
      ${prevHas ? `<dl>
        <dt>목표</dt><dd>${pm.focus ? esc(pm.focus) : '<span class="muted">없음</span>'}</dd>
        <dt>실천</dt><dd>${ps.done}일 / 목표 ${ps.want}일${ps.avg != null ? ` · 평균 ${ps.avg.toFixed(1)}점` : ''}</dd>
        <dt>녹음·영상</dt><dd>${pm.link ? (isUrl(pm.link) ? `<a href="${esc(pm.link.trim())}" target="_blank" rel="noopener">열기 ${ico('ext')}</a>` : esc(pm.link)) : '<span class="muted">없음</span>'}</dd>
        <dt>회고</dt><dd>${pm.review ? esc(pm.review) : '<span class="muted">없음</span>'}</dd>
      </dl>` : '<p class="muted">지난달 기록이 없어요. 이번 달이 첫 기준점이 돼요.</p>'}
    </div>`;
}

/* ---------- 나 → 목표 · 습관: 연습 켜고 끄기 ---------- */
function practiceToggle(h) {
  return `<button type="button" class="hb-practice ${h.practice ? 'on' : ''}" aria-pressed="${!!h.practice}" title="연습 습관: 점수·메모·월별 기록">연습</button>`;
}

/* ---------- 이벤트 ---------- */
const markPSaved = () => { if (!$('#psheet').hidden) $('#ps-saved').textContent = '저장됨'; if (!$('#sheet').hidden) $('#ck-saved').textContent = '저장됨'; };

document.addEventListener('click', (ev) => {
  const t = ev.target;
  let el;
  if ((el = t.closest('[data-close-psheet]'))) return closePracticeSheet();
  if ((el = t.closest('[data-psheet]'))) return openPracticeSheet(el.dataset.psheet);
  if ((el = t.closest('[data-pm-step]'))) {
    const next = addMonths(pui.ym, +el.dataset.pmStep);
    if (next <= thisYm()) { pui.ym = next; renderPracticeSheet(true); }
    return;
  }
  if ((el = t.closest('.pscore'))) {
    const row = el.closest('[data-hid][data-date]'), n = +el.dataset.score;
    const was = pNote(row.dataset.date, row.dataset.hid)?.score;
    setPNote(row.dataset.date, row.dataset.hid, 'score', was === n ? null : n);
    markPSaved();
    if (!$('#sheet').hidden) renderPracticeInSheet(row.dataset.date, true);
    return render();
  }
  if ((el = t.closest('.hb-practice'))) {
    const h = state.habits.find((x) => x.id === el.closest('li[data-hid]').dataset.hid);
    if (!h) return;
    if (h.practice) delete h.practice; else h.practice = true;
    save();
    toast(h.practice ? `‘${h.name}’을 연습 습관으로 바꿨어요. 홈에 연습 카드가 생겨요` : `‘${h.name}’ 연습 기록을 껐어요 (기록은 남아 있어요)`);
    return render();
  }
});

document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.classList.contains('pn-memo')) {
    const row = t.closest('[data-hid][data-date]');
    setPNote(row.dataset.date, row.dataset.hid, 'memo', t.value.trim());
    markPSaved();
    if ($('#sheet').hidden && $('#psheet').hidden) toast('메모를 남겼어요');
    t.blur();
    return render();
  }
  const box = t.closest('[data-hid][data-ym]');
  if (!box) return;
  const field = t.classList.contains('pm-focus') ? 'focus' : t.classList.contains('pm-link') ? 'link' : t.classList.contains('pm-review') ? 'review' : null;
  if (!field) return;
  setPMonth(box.dataset.ym, box.dataset.hid, field, t.value.trim());
  markPSaved();
  if ($('#psheet').hidden) toast(field === 'focus' ? '이번 달 목표를 정했어요' : '저장했어요');
  if (field === 'link') { t.blur(); renderPracticeSheet(true); }
});
// 엔터로 메모·목표 저장
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !$('#psheet').hidden) { ev.stopImmediatePropagation(); closePracticeSheet(); return; }
  if (ev.key === 'Enter' && ev.target.matches('.pn-memo, .pm-focus, .pm-link')) { ev.preventDefault(); ev.target.blur(); }
}, true);
