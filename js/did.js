'use strict';

/* ═════════════════ 오늘 한 것 (운동 · 공부 · 직접 더한 것) ═════════════════
 * 운동 · 공부 탭을 없애고 오늘 화면의 한 줄로 바꿨다 (7-20). 시간 · 양 · 기준은 묻지 않는다:
 * 단어 10개도, 스쿼트 10번도 누르면 '했어요'. 기준을 채워야 적던 칸은 "성에 안 차면" 비어 버렸고,
 * 짬짬이 한 공부는 담을 자리가 없었다. 못 한 날은 어디에도 세지 않고, 한 날만 센다 (연속 기록 · 0/7 없음).
 * state.didItems = [{ id, label, off }]   기본 운동(ex) · 공부(study) + 직접 더한 것. 지운 항목은 off로 남겨 지난 기록의 이름을 지킨다
 * state.did      = { 'YYYY-MM-DD': [id, ...] }   그 날 한 것
 * 예전 운동 · 공부 탭 기록(state.workouts · studies)은 처음 열 때 '한 날'로 옮긴다 (core.js normalize). 기록 자체는 백업에 그대로. */

const DID_MAX = 6; // 기본 항목(DID_DEFAULT)은 core.js에
const didItems = () => state.didItems.filter((x) => !x.off);
const didLabel = (id) => (state.didItems.find((x) => x.id === id) || {}).label || '';
const didOf = (k) => (Array.isArray(state.did[k]) ? state.did[k] : []);
/* from–to 사이에 그 항목을 한 날 수 */
function didDays(id, from, to) {
  let n = 0;
  for (const k in state.did) if (k >= from && k <= to && didOf(k).includes(id)) n++;
  return n;
}
let didEdit = false; // 항목 고치기 상태

/* ───────── 주기 관리 (7-29): 며칠마다 한 번 하는 것 (예: 하이푸 초음파 2주마다) ─────────
 * 정해진 날짜에 반복하는 일정이 아니라 '마지막으로 한 날 + n일'이 다음 차례다 — 늦게 하면 다음 차례도 그만큼 뒤로.
 * 오늘 한 것 카드 안의 한 줄: 차례가 오기 전엔 '12/12 · 12일 뒤'(흐리게), 차례가 되면 '할 때예요'(강조), 누르면 그 날 했어요.
 * 지난 차례를 넘겨도 며칠 지났는지는 세지 않는다. 지난 날을 열면 그 날 한 것으로 체크 · 지우기.
 * every가 0이면 간격 없이 '할 때마다 체크'만 한다 (고주파기 · LDM기기, 7-30) — 차례 · 강조 없이 지난번에 한 날만 보여 준다.
 * state.cycles = [{ id, label, every: 일(0 = 할 때마다), log: ['YYYY-MM-DD' …] (한 날), off? }] */
const CYC_MAX = 6;
const cycItems = () => state.cycles.filter((x) => !x.off);
const cycLast = (c, upto = '9999') => c.log.filter((d) => d <= upto).slice(-1)[0] || null;
const cycNext = (c) => (c.every && cycLast(c) ? addDays(cycLast(c), c.every) : null);

function cycleRow(k) {
  const items = cycItems();
  if (!items.length) return '';
  return `<div class="med-row cyc-row"><span class="med-label">관리</span>
    ${items.map((c) => {
      const done = c.log.includes(k);
      const next = cycNext(c);
      const last = cycLast(c, addDays(k, -1));
      let sub = '';
      // 아래 한 줄은 짧게 (세 개가 한 줄에 들어가게): '다음 12/12' · '할 때예요' · '지난 11/30'
      if (!c.every) sub = !done && last ? `지난 ${ml(last)}` : ''; // 할 때마다: 지난번에 한 날만
      else if (k === today) {
        if (done) sub = `다음 ${ml(addDays(k, c.every))}`;
        else if (!next || next <= today) sub = '할 때예요';
        else sub = `다음 ${ml(next)}`;
      }
      const now = !!c.every && k === today && !done && (!next || next <= today);
      return `<button type="button" class="med-btn cyc-btn${now ? ' now' : ''}" data-cyc="${c.id}" aria-pressed="${done}">
        ${esc(c.label)}${done ? ' ✓' : ''}${sub ? `<small>${sub}</small>` : ''}</button>`;
    }).join('')}</div>`;
}

function renderDid() {
  const k = ui.date;
  const el = $('did');
  el.hidden = k > today;
  if (k > today) return;
  if (didEdit) {
    const rows = [...didItems(), { id: '', label: '' }].slice(0, DID_MAX);
    el.innerHTML = `<div class="did-head"><span class="did-title">오늘 한 것 · 항목</span><span class="spacer"></span>
        <button type="button" class="dy-cp-btn" data-did-edit="cancel">취소</button><button type="button" class="dy-cp-btn strong" data-did-edit="save">저장</button></div>
      ${rows.map((x, i) => `<input class="dy-cp-in" data-did-in="${x.id}" data-i="${i}" type="text" maxlength="10" enterkeyhint="done" aria-label="항목 ${i + 1}"
        placeholder="${x.id ? '' : '새 항목 (예: 산책)'}" value="${esc(x.label)}">`).join('')}
      <p class="did-sub">며칠마다 한 번 하는 관리</p>
      ${[...cycItems(), { id: '', label: '', every: 0 }].slice(0, CYC_MAX).map((c, i) => `<div class="cyc-edit">
        <input class="dy-cp-in" data-cyc-in="${c.id}" data-i="${i}" type="text" maxlength="12" enterkeyhint="done" aria-label="관리 ${i + 1} 이름"
          placeholder="${c.id ? '' : '새 관리 (짧게, 예: 하이푸)'}" value="${esc(c.label)}">
        <input class="dy-cp-in cyc-every" data-cyc-every="${c.id}" type="number" inputmode="numeric" min="0" max="365" placeholder="–" value="${c.every || ''}" aria-label="관리 ${i + 1} 며칠마다 (비우면 할 때마다)"><span>일마다</span></div>`).join('')}
      <p class="did-hint">이름을 지우면 그 항목이 빠져요. 지난 기록은 남아요. 관리는 마지막으로 한 날부터 날을 세고, 며칠마다를 비우면 할 때마다 체크만 해요.</p>`;
    return;
  }
  const sel = didOf(k);
  const ws = weekStart(k);
  const week = didItems().map((x) => [x.label, didDays(x.id, ws, addDays(ws, 6))]).filter(([, n]) => n);
  el.innerHTML = `<div class="did-head"><span class="did-title">${k === today ? '오늘' : `${ml(k)}에`} 한 것</span>
      <span class="did-week">${week.length ? `${k >= weekStart(today) ? '이번 주' : '그 주'} ${week.map(([l, n]) => `${esc(l)} ${n}일`).join(' · ')}` : ''}</span>
      <button type="button" class="did-edit" data-did-edit="open" aria-label="항목 고치기">고치기</button></div>
    <div class="chips did-chips" role="group" aria-label="${k === today ? '오늘' : ml(k)} 한 것">${didItems().map((x) => `<button type="button" data-did="${x.id}" aria-pressed="${sel.includes(x.id)}">${esc(x.label)}</button>`).join('')}</div>
    ${medRow(k)}
    ${cycleRow(k)}
    ${week.length ? '' : '<p class="did-hint">5분도, 단어 10개도 누르면 \'했어요\'예요.</p>'}`;
}

$('did').addEventListener('click', (e) => {
  const k = ui.date;
  // 주기 관리: 그 날 했어요 / 지우기
  const cb = e.target.closest('[data-cyc]');
  if (cb) {
    const c = state.cycles.find((x) => x.id === cb.dataset.cyc);
    if (!c) return;
    const on = !c.log.includes(k);
    c.log = on ? [...c.log, k].sort() : c.log.filter((d) => d !== k);
    save();
    if (on) { if (navigator.vibrate) navigator.vibrate(8); toast(c.every ? `${c.label} 했어요 · 다음 차례 ${md(addDays(cycLast(c), c.every))}` : `${c.label} 했어요`); }
    renderDid();
    return;
  }
  // 명상 1분: 오늘은 타이머, 지난 날은 했어요/지우기 (js/med.js)
  const mb = e.target.closest('[data-med]');
  if (mb) {
    if (k === today) openMed(mb.dataset.med);
    else { markMed(k, mb.dataset.med, !medOf(k).includes(mb.dataset.med)); renderDid(); }
    return;
  }
  const b = e.target.closest('[data-did]');
  if (b) {
    const id = b.dataset.did;
    const sel = didOf(k);
    const on = !sel.includes(id);
    const nx = on ? [...sel, id] : sel.filter((x) => x !== id);
    if (nx.length) state.did[k] = nx; else delete state.did[k];
    if (!on && id === state.medId) delete state.medi[k]; // 명상 체크를 지우면 그 날 아침 · 밤도 지운다
    save();
    if (on && navigator.vibrate) navigator.vibrate(8);
    renderDid();
    return;
  }
  const ed = e.target.closest('[data-did-edit]');
  if (!ed) return;
  const a = ed.dataset.didEdit;
  if (a === 'save') {
    const ins = [...$('did').querySelectorAll('[data-did-in]')];
    for (const inp of ins) {
      const id = inp.dataset.didIn;
      const t = inp.value.trim();
      const it = state.didItems.find((x) => x.id === id);
      if (it) { if (t) { it.label = t; delete it.off; } else it.off = 1; } // 지운 항목은 이름을 남겨 둔다
      else if (t) {
        // 같은 이름이 이미 있으면 새로 만들지 않는다 (빼 둔 항목이면 다시 살려 지난 기록과 이어지게)
        const same = state.didItems.find((x) => x.label === t);
        if (same) delete same.off;
        else state.didItems.push({ id: `c${Date.now().toString(36)}${inp.dataset.i}`, label: t });
      }
    }
    // 주기 관리: 이름 · 며칠마다 (1–365일, 비우거나 0이면 할 때마다)
    for (const inp of $('did').querySelectorAll('[data-cyc-in]')) {
      const id = inp.dataset.cycIn;
      const t = inp.value.trim();
      const ev = $('did').querySelector(`[data-cyc-every="${id}"]`);
      const every = Math.min(365, Math.max(0, Math.round(+ev.value) || 0));
      const c = state.cycles.find((x) => x.id === id);
      if (c) { if (t) { c.label = t; c.every = every; delete c.off; } else c.off = 1; }
      else if (t) {
        const same = state.cycles.find((x) => x.label === t);
        if (same) { delete same.off; same.every = every; }
        else state.cycles.push({ id: `y${Date.now().toString(36)}${inp.dataset.i}`, label: t, every, log: [] });
      }
    }
    save();
    toast('오늘 한 것 항목을 고쳤어요');
  }
  didEdit = a === 'open';
  renderDid();
  if (didEdit) { const f = $('did').querySelector('[data-did-in]'); if (f) f.focus(); }
});
$('did').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('[data-did-in], [data-cyc-in], [data-cyc-every]')) { e.preventDefault(); $('did').querySelector('[data-did-edit="save"]').click(); }
});
