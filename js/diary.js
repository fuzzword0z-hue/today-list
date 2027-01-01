'use strict';

/* ═════════════════ 일기 ═════════════════
 * 하루에 한 장. 맨 위 '나침반'(내가 지향하는 문장)과 다시 만난 기억(한 달 전 · 1년 전 같은 날 담아 둔 것) 아래에,
 * 먼저 털어내고 좋은 것으로 하루를 닫는 순서 (7-36):
 *   ① 털어내기 — 마음 이름을 고르고 걸린 것을 아무렇게나. '접기'로 눈앞에서 치우고, 할 수 있는 일은 '내일 할 일로', '쓴 글 지우기'도 된다.
 *      '부정'이라고 부르지 않는다 (감정을 나쁜 것으로 판단하지 않게). 글은 리포트의 '기억에 남는 순간'에 나오지 않고 피드백용 복사에만 들어간다.
 *      무거운 마음을 고르면 '아끼는 친구에게 하듯 나에게 한마디' 칸이 열린다
 *   ② 오늘 해낸 것 — 한 줄만 보이고 [+ 한 줄 더]로 세 줄까지 (빈 칸 여러 개가 숙제처럼 보이지 않게, 7-20).
 *      앱 기록(끝낸 할 일 · 오늘 한 것 · 케어)을 칩으로 보여 주고, 누르면 줄에 들어간다
 *      ("내가 나를 인정한다"는 말이 공허하지 않게, 나를 믿을 근거를 실제 기록에서 꺼내 준다)
 *   ③ 담아 두기 — 감사한 일과 좋았던 순간 (예전 감사일기가 그대로 여기에 보인다). ★를 누르면 리포트와 다시 만난 기억에 먼저 나온다
 *   '더 쓰고 싶을 때'(접힘) 안에: ④ 오늘의 질문 (하루 하나씩 돌아가며)
 *   나를 채우는 시간 — 혼자 회복(폰 없이 15분 · 독서 · 호흡 · 햇볕 …)과 연결(짧은 대화 · 안부 · 고마움 · 도움 청하기).
 *      이미 혼자 잘 지내는 사람에게는 '얼마나 자주 혼자'보다 '내가 고른 혼자인지'와 반대쪽인 '기대는 연결'이 연습 거리라서
 *      (기댈 곳이 있다고 느낄수록 혼자서 더 과감해진다 — 의존의 역설), 돈이 거의 안 드는 일상 위주로 고른다
 *   흔들린 순간 — 인정·애정 욕구가 올라온 순간을 그때그때 (언제 · 마음 · 그때 한 행동 · 아무도 모른다면)
 *   (주간 SNS 시간 · 월 지출과 비상금을 적던 '나를 지키는 환경'은 쓰지 않게 되어 없앴다 — state.sns · money는 백업에 남는다)
 * 욕구를 없애는 게 아니라 끌려다니지 않는 연습이라, 모두 '알아차린 것'을 쌓는 곳이다:
 * 점수 · 연속 기록을 붙이지 않고, 안 쓴 날을 탓하지 않는다. 감정은 이름만 붙이고, 숫자는 행동과 환경에만 쓴다.
 *
 * state.diary = { 'YYYY-MM-DD': { t: 담아 둔 글, at, s?: ★ 오래 기억하기, h?: 다시 만난 기억에 띄우지 않기 } }   글을 다 지우면 그 날은 지운다
 * state.mind  = { 'YYYY-MM-DD': { vent: 털어낸 글, ventFold: 접어 둠, own: [세 줄], feel: [마음 이름], self: 나에게 한마디, q: { t: 질문, a: 답 }, qi: 다른 질문으로 넘긴 수,
 *                                  fill: [FILL_REST · FILL_LINK id 또는 직접 더한 이름], sh: [{ at, when, feel: [], act: [], nb, t }] } }
 *   (예전 '혼자만의 시간' alone은 처음 열 때 fill로 옮긴다 — core.js normalize)
 * state.compass = [문장]   state.compassHide = 접어 둠   state.feelCustom = [직접 더한 마음 이름]   state.fillCustom = [직접 더한 회복 활동]
 * 이 휴대폰에만 저장되고, 백업 파일(내보내기)에 함께 담긴다. 하루는 다른 탭처럼 새벽 4시에 바뀐다.
 * 피드백은 앱이 하지 않는다: '이번 달 일기 복사'로 채팅에 붙여 넣으면 감사 · 인정 · 흔들린 순간의 패턴과
 * 힘들었던 부분의 인지 왜곡, 생각 · 감정을 돌려 볼 방향을 같이 살펴본다. */

const DIARY_MAX = 2000; // 하루 최대 글자 수 (저장 공간을 위해)
const OWN_N = 3;
const FEELS = ['외로움', '서운함', '인정받고 싶음', '불안', '지침', '속상함', '슬픔', '화남', '편안함', '뿌듯함', '기쁨', '설렘', '고마움'];
const FEELS_HEAVY = new Set(['외로움', '서운함', '인정받고 싶음', '불안', '지침', '속상함', '슬픔', '화남']);
const FEEL_CUSTOM_MAX = 12;
/* 오늘의 질문: 지향점 글의 연습과 나침반 문장에서 (날마다 하나씩 돌아가며) */
const QUESTIONS = [
  '아무도 모른다 해도 오늘 그걸 했을까요? (오늘 한 결정 하나)',
  '오늘 기꺼이 준 것은? (마음 · 시간 · 도움)',
  '오늘 도움을 청했나요, 청하고 싶었나요?',
  '남이 보지 않아도 좋았던 것은?',
  '오늘 내가 선택하고, 그 선택에 책임진 순간은?',
  '어제보다 조금 성숙해진 순간이 있었나요?',
  '오늘 나를 아껴 준 순간은?',
  '요즘 호기심이 가는 것은?',
  '오늘 내 행동을 정한 건 나였나요, 남의 반응이었나요?',
  "오늘 '와' 하고 감탄한 것은?",
  '오늘 천천히 음미한 순간은?',
  '이번 달 기다려지는 일은?',
];
/* 나를 채우는 시간: 혼자 회복 · 연결 (돈 거의 안 드는 일상 위주, 나들이는 도시에 가는 영화 · 연극 · 여행) */
const FILL_REST = [['nophone', '폰 없이 15분'], ['read', '독서'], ['breath', '호흡·명상'], ['sun', '햇볕·산책'], ['cook', '요리'], ['music', '음악·영화'], ['cat', '고양이와 교감'], ['outing', '나들이']];
const FILL_LINK = [['talk', '짧은 대화'], ['call', '안부 연락'], ['thanks', '고마움 전함'], ['help', '도움 청함']];
const FILL_OLD = [['meal', '혼밥']]; // 예전 '혼자만의 시간'에서 옮길 곳이 없던 것 (지난 기록에만 보인다)
const FILL_CUSTOM_MAX = 8;
const isLink = (v) => FILL_LINK.some(([x]) => x === v);
const fillLabel = (v) => pairLabel([...FILL_REST, ...FILL_LINK, ...FILL_OLD], v) || v; // 직접 더한 건 이름 그대로
/* 흔들린 순간: 언제 · 마음 · 그때 한 행동 · 아무도 모른다 해도 그렇게 했을까 */
const SH_WHEN = [['got', '인정받았을 때'], ['not', '못 받았을 때'], ['wait', '답을 기다릴 때'], ['compare', '비교될 때'], ['etc', '그 밖에']];
const SH_FEEL = ['서운함', '불안', '외로움', '부끄러움', '질투', '들뜸', '안도', '뿌듯함'];
const SH_ACT = [['check', '반응 확인'], ['push', '답장 재촉'], ['change', '결정을 바꿈'], ['pass', '그냥 느끼고 지나감'], ['help', '도움을 청함'], ['etc', '그 밖에']];
const SH_NB = [['yes', '했을 것'], ['no', '안 했을 것'], ['unsure', '모르겠다']];

$('dy-text').maxLength = DIARY_MAX;
const diaryOf = (k) => state.diary[k] || null;
const diaryLines = (t) => (t || '').split('\n').filter((l) => l.trim()).length;
const arr = (v) => (Array.isArray(v) ? v : []);
const mindOf = (k) => state.mind[k] || {};
const ownOf = (m) => arr(m.own).filter((t) => typeof t === 'string' && t.trim());
const shOf = (m) => arr(m.sh).filter((x) => x && typeof x === 'object');
/* 그 날 마음 기록에 내용이 있는지 (질문을 넘긴 표시 qi만 있는 건 빼고) */
const mindHas = (m) => !!(m && (m.vent || m.ventFold || ownOf(m).length || arr(m.feel).length || m.self || (m.q && m.q.a) || arr(m.fill).length || shOf(m).length));
/* 글을 쓴 날: 담아 두기 또는 털어내기 (리포트의 '일기 쓴 날') */
const wroteOn = (k) => !!diaryOf(k) || !!(mindOf(k).vent || mindOf(k).ventFold);
const wroteDays = (from, to) => [...new Set([...Object.keys(state.diary), ...Object.keys(state.mind)])].filter((k) => k >= from && k <= to && wroteOn(k));
const dayHas = (k) => !!diaryOf(k) || mindHas(state.mind[k]);
const pairLabel = (list, v) => (list.find(([x]) => x === v) || [])[1] || '';
const hhmm = (ms) => { const d = new Date(ms); return `${d.getHours()}:${pad(d.getMinutes())}`; };
let feelAdding = false; // 마음 이름 '+ 직접' 입력 칸을 연 상태
let fillAdding = false; // 회복 활동 '+ 직접' 입력 칸을 연 상태
let compassEdit = false;

/* 마음 기록 고치기: 빈 값은 지우고, 내용이 없으면 그 날을 지운다 (질문을 넘긴 표시는 남김) */
function setMind(k, patch, soon = false) {
  const m = { ...mindOf(k), ...patch };
  for (const f of Object.keys(m)) {
    const v = m[f];
    if (v === null || v === undefined || v === '' || v === 0 || (Array.isArray(v) && !v.some((x) => (typeof x === 'string' ? x.trim() : x)))) delete m[f];
  }
  if (Object.keys(m).length) state.mind[k] = m;
  else delete state.mind[k];
  if (soon) saveSoon(); else save();
}

function renderDiary() {
  const k = ui.diaryDate;
  const diff = diffDays(k, today);
  $('dy-sub').textContent = `${mdw(k)} · ${relDay(k)}`;
  $('dy-sub').classList.toggle('is-today', diff === 0);
  $('dy-today').hidden = diff === 0;
  $('dy-next').disabled = k >= today;

  renderCompass();
  renderMemory();
  renderOut();
  renderOwn();
  const ta = $('dy-text');
  const rec = diaryOf(k);
  // 입력 중에 다시 그려도 글이 흔들리지 않게 (날짜가 바뀌었을 때만 칸을 채운다)
  if (ta.dataset.k !== k || document.activeElement !== ta) {
    ta.value = rec ? rec.t : '';
    ta.dataset.k = k;
  }
  const d = parse(k);
  ta.placeholder = diff === 0
    ? '오늘 오래 기억하고 싶은 장면 하나'
    : `${d.getMonth() + 1}월 ${d.getDate()}일에 감사했거나 좋았던 것`;
  growText(ta);
  updateDiaryCount();
  renderQuestion();
  renderFill();
  renderShakes();
  renderDiaryMonth();
}

/* ───────── 나침반 ───────── */
function renderCompass() {
  const list = state.compass;
  if (compassEdit) {
    const rows = [...list, ''].slice(0, 5);
    $('dy-compass').innerHTML = `<div class="dy-cp-head"><span>나침반</span><span class="spacer"></span>
        <button type="button" class="dy-cp-btn" data-cp="cancel">취소</button><button type="button" class="dy-cp-btn strong" data-cp="save">저장</button></div>
      ${rows.map((t, i) => `<input class="dy-cp-in" data-cpi="${i}" type="text" maxlength="60" enterkeyhint="done" aria-label="나침반 ${i + 1}번째 문장"
        placeholder="${i ? '' : '내가 지향하는 문장'}" value="${esc(t)}">`).join('')}`;
    return;
  }
  const hide = state.compassHide || !list.length;
  $('dy-compass').innerHTML = `<div class="dy-cp-head">
      <button type="button" class="dy-cp-toggle" data-cp="toggle" aria-expanded="${!hide}">나침반${hide && list.length ? ` <small>${esc(list[0])}${list.length > 1 ? ' …' : ''}</small>` : ''}</button>
      <span class="spacer"></span><button type="button" class="dy-cp-btn" data-cp="edit">${list.length ? '고치기' : '적기'}</button></div>
    ${hide ? '' : `<ul class="dy-cp-list">${list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`}`;
}
$('dy-compass').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cp]');
  if (!b) return;
  const a = b.dataset.cp;
  if (a === 'toggle') { state.compassHide = !state.compassHide; save(); }
  else if (a === 'edit') compassEdit = true;
  else if (a === 'cancel') compassEdit = false;
  else if (a === 'save') {
    state.compass = [...$('dy-compass').querySelectorAll('[data-cpi]')].map((x) => x.value.trim()).filter(Boolean);
    state.compassHide = false;
    compassEdit = false;
    save();
    toast(state.compass.length ? '나침반을 고쳤어요' : '나침반을 비웠어요');
  }
  renderCompass();
  if (a === 'edit') { const f = $('dy-compass').querySelector('[data-cpi]'); if (f) f.focus(); }
});
$('dy-compass').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('[data-cpi]')) { e.preventDefault(); $('dy-compass').querySelector('[data-cp="save"]').click(); }
});

/* ───────── ② 오늘 해낸 것 ───────── */
/* 앱 기록에서 꺼낸 '지킨 약속' (그 날): 할 일 · 공부 · 운동 · 스쿼트 · 케어 · 잠 · 과자 */
function keptPromises(k) {
  const out = [];
  const done = (state.days[k] || []).filter((t) => t.d).length;
  if (done) out.push(`할 일 ${done}개 끝냄`);
  for (const id of didOf(k)) if (didLabel(id)) out.push(`${didLabel(id)}했어요`);
  const care = [...new Set(state.events.filter((ev) => ev.cat === 'care' && ev.done && ev.done[k]).map((ev) => ev.title))];
  for (const t of care) out.push(`${t} 챙김`);
  return out;
}

/* 한 줄만 보이고 [+ 한 줄 더]로 늘린다 (빈 칸 여러 개가 숙제처럼 보이지 않게). 적어 둔 줄은 다 보인다 */
let ownShown = 1;
function renderOwn() {
  const k = ui.diaryDate;
  const m = mindOf(k);
  const own = Array.from({ length: OWN_N }, (_, i) => (arr(m.own)[i] || ''));
  const filled = own.reduce((a, t, i) => (t.trim() ? i + 1 : a), 0);
  const n = Math.min(OWN_N, Math.max(1, filled, ownShown));
  const chips = keptPromises(k);
  const ph = ['예: 퇴근하고 단어 10개 외웠다', '예: 피곤했는데 고양이 약을 챙겼다', '예: 답장이 없어도 내 할 일을 했다'];
  $('dy-own').innerHTML = `<div class="wo-head"><span class="wo-name">오늘 해낸 것</span><span class="wo-target">남의 반응 말고, 내 기준으로 · 한 줄이면 충분해요</span></div>
    ${chips.length ? `<div class="dy-kept"><span>오늘 한 것 · 누르면 줄에 들어가요</span><div class="chips dy-chips" role="group" aria-label="오늘 한 것 (누르면 줄에 들어가요)">${chips.map((c) => `<button type="button" data-kept="${esc(c)}" aria-pressed="${own.includes(c)}">${esc(c)}</button>`).join('')}</div></div>` : ''}
    ${own.slice(0, n).map((t, i) => `<div class="dy-line"><textarea class="dy-in" data-own="${i}" rows="1" maxlength="120" aria-label="해낸 것 ${i + 1}" placeholder="${ph[i]}">${esc(t)}</textarea></div>`).join('')}
    ${n < OWN_N ? '<button type="button" class="dy-more-line" data-own-more>+ 한 줄 더</button>' : ''}`;
  for (const t of $('dy-own').querySelectorAll('textarea')) growText(t);
}
$('dy-own').addEventListener('click', (e) => {
  if (e.target.closest('[data-own-more]')) {
    ownShown = Math.min(OWN_N, Math.max(ownShown, ...[...$('dy-own').querySelectorAll('[data-own]')].map((x) => +x.dataset.own + 1)) + 1);
    renderOwn();
    const all = $('dy-own').querySelectorAll('[data-own]');
    all[all.length - 1].focus();
    return;
  }
  const c = e.target.closest('[data-kept]');
  if (!c) return;
  const k = ui.diaryDate;
  const own = Array.from({ length: OWN_N }, (_, i) => (arr(mindOf(k).own)[i] || ''));
  const t = c.dataset.kept;
  const at = own.indexOf(t);
  if (at >= 0) own[at] = ''; // 다시 누르면 뺀다
  else {
    const i = own.findIndex((x) => !x.trim());
    if (i < 0) { toast('세 줄이 다 찼어요. 한 줄을 비우면 넣을 수 있어요'); return; }
    own[i] = t;
    ownShown = Math.max(ownShown, i + 1);
  }
  setMind(k, { own });
  renderOwn();
  renderDiaryMonth();
});
$('dy-own').addEventListener('input', (e) => {
  const i = e.target.dataset.own;
  if (i === undefined) return;
  const k = ui.diaryDate;
  const had = dayHas(k);
  const own = Array.from({ length: OWN_N }, (_, j) => (arr(mindOf(k).own)[j] || ''));
  own[+i] = e.target.value.replace(/\s*\n\s*/g, ' ');
  setMind(k, { own }, true);
  growText(e.target);
  for (const c of $('dy-own').querySelectorAll('[data-kept]')) c.setAttribute('aria-pressed', String(own.includes(c.dataset.kept)));
  if (had !== dayHas(k)) renderDiaryMonth();
});

/* ───────── ③ 담아 두기: 줄 수 · 저장 표시 · ★ 오래 기억하기 ───────── */
function updateDiaryCount() {
  const t = $('dy-text').value;
  const n = diaryLines(t);
  $('dy-count').textContent = n ? `${n}줄` : ''; // 분모(20줄)는 보여 주지 않는다 — 한 줄이면 충분해서
  const rec = diaryOf(ui.diaryDate);
  $('dy-status').textContent = rec ? `저장됨 · ${hhmm(rec.at)}` : '쓰면 바로 저장돼요 · 한 줄이면 충분해요';
  const st = $('dy-star');
  st.hidden = !rec;
  st.setAttribute('aria-pressed', String(!!(rec && rec.s)));
  st.textContent = rec && rec.s ? '★ 오래 기억할게요' : '☆ 오래 기억하기';
}
$('dy-star').addEventListener('click', () => {
  const k = ui.diaryDate;
  const rec = diaryOf(k);
  if (!rec) return;
  const next = { ...rec, s: !rec.s };
  if (next.s) delete next.h; else delete next.s; // 다시 ★하면 다시 만난 기억에도 나온다
  state.diary[k] = next;
  save();
  updateDiaryCount();
  renderDiaryMonth();
});

/* ───────── ① 털어내기: 마음 이름 · 마음에 걸린 것 · 접기 ───────── */
/* 마음 이름은 자주 고른 것부터 여덟 개 (보고 있는 날은 빼고 세서, 누르는 동안 자리가 바뀌지 않게), 나머지는 '더 보기' */
const FEEL_SHOW = 8;
let feelAll = false;  // 마음 이름을 모두 펼침
let outOpen = false;  // 접어 둔 털어내기를 잠깐 펼침 (다른 날 · 다른 탭으로 가면 다시 접힌다)
let outTask = false;  // '내일 할 일로' 입력 칸을 연 상태
function feelNames(k) {
  const n = {};
  for (const d in state.mind) if (d !== k) for (const f of arr(state.mind[d].feel)) n[f] = (n[f] || 0) + 1;
  return [...new Set([...FEELS, ...state.feelCustom])].map((f, i) => [f, n[f] || 0, i])
    .sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(([f]) => f);
}
const outNext = (k) => (k === today ? addDays(today, 1) : today); // 지난 날에 쓰면 오늘 할 일로

function renderOut() {
  const k = ui.diaryDate;
  const m = mindOf(k);
  const sel = arr(m.feel);
  const el = $('dy-out');
  if (m.ventFold && !outOpen) {
    el.innerHTML = `<div class="wo-head"><span class="wo-name">털어내기</span></div>
      <button type="button" class="dy-fold" data-out="open"><b>${[m.vent ? '털어냈어요' : '털고 지웠어요', sel.map(esc).join(', ')].filter(Boolean).join(' · ')}</b><span>다시 보기 ›</span></button>`;
    return;
  }
  const names = feelNames(k);
  const top = feelAll ? names : names.slice(0, FEEL_SHOW);
  const shown = [...top, ...sel.filter((f) => !top.includes(f))];
  const heavy = sel.some((f) => FEELS_HEAVY.has(f)) || shOf(m).length;
  const day = k === today ? '내일' : '오늘';
  el.innerHTML = `<div class="wo-head"><span class="wo-name">털어내기</span><span class="wo-target">문장이 안 돼도, 안 써도 괜찮아요</span></div>
    <div class="chips dy-chips" role="group" aria-label="마음 이름">${shown.map((f) => `<button type="button" data-feel="${esc(f)}" aria-pressed="${sel.includes(f)}">${esc(f)}</button>`).join('')}
      ${names.length > FEEL_SHOW ? `<button type="button" class="dy-add-chip" data-feel-all aria-expanded="${feelAll}">${feelAll ? '줄이기' : '더 보기'}</button>` : ''}
      ${feelAdding ? '' : '<button type="button" class="dy-add-chip" data-feel-add>+ 직접</button>'}</div>
    ${feelAdding ? `<div class="dy-line"><input class="dy-in" id="dy-feel-new" type="text" maxlength="12" enterkeyhint="done" placeholder="마음 이름 (예: 허전함)" aria-label="새 마음 이름">
      <button type="button" class="dy-cp-btn strong" data-feel-ok>더하기</button></div>` : ''}
    <label class="dy-out-q" for="dy-vent">오늘 마음에 걸린 것</label>
    <textarea class="dy-text" id="dy-vent" rows="2" maxlength="${DIARY_MAX}" placeholder="걱정, 속상함, 지친 것 무엇이든">${esc(m.vent || '')}</textarea>
    ${heavy || m.self ? `<p class="dy-self-q">아끼는 친구에게 하듯, 나에게 한마디</p>
      <textarea class="dy-in dy-self" id="dy-self" rows="1" maxlength="300" aria-label="나에게 한마디" placeholder="예: 오늘 많이 지쳤지. 그래도 끝까지 해낸 거 알아.">${esc(m.self || '')}</textarea>` : ''}
    <div class="dy-out-act" ${m.vent || sel.length ? '' : 'hidden'}>
      <button type="button" class="dy-out-btn on" data-out="fold">다 털었어요 · 접기</button>
      <button type="button" class="dy-out-btn" data-out="task" aria-expanded="${outTask}">${day} 할 일로</button></div>
    ${outTask ? `<div class="dy-line"><input class="dy-in" id="dy-out-task" type="text" maxlength="100" enterkeyhint="done" placeholder="할 수 있는 작은 일 하나 (예: 병원에 전화)" aria-label="${day} 할 일">
      <button type="button" class="dy-cp-btn strong" data-out="task-ok">넣기</button></div>` : ''}
    <button type="button" class="dy-out-del" data-out="del" ${m.vent ? '' : 'hidden'}>쓴 글 지우기</button>`;
  for (const t of el.querySelectorAll('textarea')) growText(t);
}
function addCustomFeel() {
  const inp = $('dy-feel-new');
  const t = inp ? inp.value.trim() : '';
  feelAdding = false;
  if (t) {
    const k = ui.diaryDate;
    if (!FEELS.includes(t) && !state.feelCustom.includes(t)) {
      if (state.feelCustom.length >= FEEL_CUSTOM_MAX) state.feelCustom.shift(); // 가장 오래된 것부터 빠진다
      state.feelCustom.push(t);
    }
    const sel = arr(mindOf(k).feel);
    setMind(k, { feel: sel.includes(t) ? sel : [...sel, t] });
  }
  renderOut();
  renderDiaryMonth();
}
function addOutTask() {
  const inp = $('dy-out-task');
  const t = inp ? inp.value.trim() : '';
  outTask = false;
  if (!t) { renderOut(); return; }
  const k = ui.diaryDate;
  undoable(`${k === today ? '내일' : '오늘'} 할 일에 넣었어요`, () => { dayItems(outNext(k)).push({ id: uid(), t, d: 0 }); });
}
$('dy-out').addEventListener('click', (e) => {
  const k = ui.diaryDate;
  if (e.target.closest('[data-feel-add]')) { feelAdding = true; renderOut(); $('dy-feel-new').focus(); return; }
  if (e.target.closest('[data-feel-ok]')) { addCustomFeel(); return; }
  if (e.target.closest('[data-feel-all]')) { feelAll = !feelAll; renderOut(); return; }
  const o = e.target.closest('[data-out]');
  if (o) {
    const a = o.dataset.out;
    if (a === 'open') { outOpen = true; renderOut(); }
    else if (a === 'fold') { outOpen = false; outTask = false; setMind(k, { ventFold: true }); renderOut(); renderDiaryMonth(); }
    else if (a === 'task') { outTask = !outTask; renderOut(); if (outTask) $('dy-out-task').focus(); }
    else if (a === 'task-ok') addOutTask();
    else if (a === 'del') { outOpen = false; outTask = false; undoable('쓴 글을 지웠어요', () => setMind(k, { vent: null, ventFold: true })); }
    return;
  }
  const b = e.target.closest('[data-feel]');
  if (!b) return;
  const f = b.dataset.feel;
  const sel = arr(mindOf(k).feel);
  setMind(k, { feel: sel.includes(f) ? sel.filter((x) => x !== f) : [...sel, f] });
  renderOut();
  renderDiaryMonth();
});
$('dy-out').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  if (e.target.id === 'dy-feel-new') { e.preventDefault(); addCustomFeel(); }
  else if (e.target.id === 'dy-out-task') { e.preventDefault(); addOutTask(); }
});
$('dy-out').addEventListener('input', (e) => {
  const f = { 'dy-self': 'self', 'dy-vent': 'vent' }[e.target.id];
  if (!f) return;
  const k = ui.diaryDate;
  const had = dayHas(k);
  setMind(k, { [f]: e.target.value.trim() ? e.target.value : null }, true);
  growText(e.target);
  const m = mindOf(k);
  $('dy-out').querySelector('.dy-out-act').hidden = !m.vent && !arr(m.feel).length;
  $('dy-out').querySelector('.dy-out-del').hidden = !m.vent;
  if (had !== dayHas(k)) renderDiaryMonth();
});

/* ───────── 다시 만난 기억: 한 달 전 · 1년 전 같은 날 담아 둔 것 (오늘 일기를 볼 때만) ───────── */
const AGO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한'];
/* ★한 것 → 해가 지난 것 → 가까운 달 순서로 하나 */
function memoryOf(k) {
  const d = parse(k);
  const first = Object.keys(state.diary).sort()[0] || k;
  const found = [];
  const look = (n, ago) => {
    const t = new Date(d.getFullYear(), d.getMonth() - n, d.getDate());
    if (t.getDate() !== d.getDate()) return; // 31일이 없는 달
    const r = diaryOf(keyOf(t));
    const q = r && !r.h ? keepText(r) : '';
    if (q) found.push({ k: keyOf(t), q, s: !!r.s, ago });
  };
  for (let y = 1; d.getFullYear() - y >= +first.slice(0, 4); y++) look(y * 12, `${y}년 전 오늘`);
  for (let n = 1; n < 12; n++) look(n, `${AGO[n]} 달 전 오늘`);
  return found.find((x) => x.s) || found[0] || null;
}
function renderMemory() {
  const x = ui.diaryDate === today ? memoryOf(today) : null;
  const el = $('dy-mem');
  el.hidden = !x;
  el.innerHTML = x ? `<button type="button" class="dy-mem-go" data-mem="${x.k}"><small>${x.ago} · ${md(x.k)}${x.s ? ' ★' : ''}</small><span>${esc(x.q)}</span></button>
    <button type="button" class="mo-del" data-mem-hide="${x.k}" aria-label="이 기억 그만 띄우기">✕</button>` : '';
}
$('dy-mem').addEventListener('click', (e) => {
  const h = e.target.closest('[data-mem-hide]');
  if (h) { undoable('이 기억은 이제 띄우지 않을게요', () => { const k = h.dataset.memHide; state.diary[k] = { ...state.diary[k], h: true }; }); return; }
  const b = e.target.closest('[data-mem]');
  if (b) { goDiary(b.dataset.mem); $('dy-scroll').scrollTop = 0; }
});

/* ───────── ④ 오늘의 질문 ───────── */
const qIndex = (k) => {
  const n = diffDays(k, '2026-01-01') + (mindOf(k).qi || 0);
  return ((n % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length;
};
const questionOf = (k) => { const q = mindOf(k).q; return q && q.t ? q.t : QUESTIONS[qIndex(k)]; };

function renderQuestion() {
  const k = ui.diaryDate;
  const m = mindOf(k);
  const answered = !!(m.q && m.q.a);
  $('dy-q').innerHTML = `<div class="wo-head"><span class="wo-name">오늘의 질문</span><span class="wo-target">안 써도 괜찮아요</span>
      ${answered ? '' : '<button type="button" class="dy-cp-btn" data-q-next>다른 질문</button>'}</div>
    <p class="dy-question">${esc(questionOf(k))}</p>
    <textarea class="dy-in" id="dy-qa" rows="1" maxlength="500" aria-label="오늘의 질문에 답하기" placeholder="떠오르는 대로 한두 줄">${esc(answered ? m.q.a : '')}</textarea>`;
  growText($('dy-qa'));
}
$('dy-q').addEventListener('click', (e) => {
  const k = ui.diaryDate;
  if (e.target.closest('[data-q-next]')) {
    setMind(k, { qi: (mindOf(k).qi || 0) + 1 });
    renderQuestion();
  }
});
$('dy-q').addEventListener('input', (e) => {
  if (e.target.id !== 'dy-qa') return;
  const k = ui.diaryDate;
  const had = dayHas(k);
  const a = e.target.value;
  // 답을 쓰기 시작하면 그 날의 질문을 함께 남긴다 (질문 목록이 바뀌어도 그대로 보이게)
  setMind(k, { q: a.trim() ? { t: questionOf(k), a } : null }, true);
  growText(e.target);
  const nx = $('dy-q').querySelector('[data-q-next]');
  if (nx) nx.hidden = !!a.trim();
  if (had !== dayHas(k)) renderDiaryMonth();
});

/* ───────── 나를 채우는 시간: 혼자 회복 · 연결 ───────── */
/* k가 들어 있는 주(일–토)의 회복 · 연결 횟수 */
function fillWeek(k) {
  let rest = 0, link = 0;
  for (let i = 0, ws = weekStart(k); i < 7; i++) for (const v of arr(mindOf(addDays(ws, i)).fill)) if (isLink(v)) link++; else rest++;
  return { rest, link };
}

function renderFill() {
  const k = ui.diaryDate;
  const sel = arr(mindOf(k).fill);
  // 기본 + 직접 더한 것 + 그 날 고른 예전 항목(혼밥 등)
  const rest = [...FILL_REST, ...state.fillCustom.map((t) => [t, t]),
    ...sel.filter((v) => !isLink(v) && !FILL_REST.some(([x]) => x === v) && !state.fillCustom.includes(v)).map((v) => [v, fillLabel(v)])];
  const chip = ([v, l]) => `<button type="button" data-fill="${esc(v)}" aria-pressed="${sel.includes(v)}">${esc(l)}</button>`;
  const wk = fillWeek(k);
  const when = k >= weekStart(today) ? '이번 주' : '그 주';
  const hint = wk.rest + wk.link === 0 ? '돈이 들지 않아도, 내가 고른 시간이면 충분해요.'
    : wk.rest >= 3 && !wk.link ? `${when} 회복 ${wk.rest}번. 혼자 잘 지내는 사람일수록 기대는 연습이 도움이 돼요 — 짧은 대화 하나도 충분해요.`
      : `${when} 회복 ${wk.rest}번 · 연결 ${wk.link}번. 혼자 보낸 뒤 기운이 차면 쉼, 가라앉으면 연결 쪽을 하나 더 해 보세요.`;
  $('dy-fill').innerHTML = `<div class="wo-head"><span class="wo-name">나를 채우는 시간</span><span class="wo-target">혼자 회복하고, 기대고 주기</span></div>
    <div class="dy-fill-row"><span>혼자 회복</span><div class="chips dy-chips" role="group" aria-label="혼자 회복">${rest.map(chip).join('')}
      ${fillAdding ? '' : '<button type="button" class="dy-add-chip" data-fill-add>+ 직접</button>'}</div></div>
    ${fillAdding ? `<div class="dy-line"><input class="dy-in" id="dy-fill-new" type="text" maxlength="12" enterkeyhint="done" placeholder="예: 그림 그리기" aria-label="새 회복 활동">
      <button type="button" class="dy-cp-btn strong" data-fill-ok>더하기</button></div>` : ''}
    <div class="dy-fill-row"><span>연결</span><div class="chips dy-chips" role="group" aria-label="연결">${FILL_LINK.map(chip).join('')}</div></div>
    <p class="dy-hint">${hint}</p>`;
}
function addCustomFill() {
  const inp = $('dy-fill-new');
  const t = inp ? inp.value.trim() : '';
  fillAdding = false;
  if (t) {
    const k = ui.diaryDate;
    const known = [...FILL_REST, ...FILL_LINK].find(([, l]) => l === t);
    const v = known ? known[0] : t;
    if (!known && !state.fillCustom.includes(t)) {
      if (state.fillCustom.length >= FILL_CUSTOM_MAX) state.fillCustom.shift(); // 가장 오래된 것부터 빠진다
      state.fillCustom.push(t);
    }
    const sel = arr(mindOf(k).fill);
    setMind(k, { fill: sel.includes(v) ? sel : [...sel, v] });
  }
  renderFill();
  renderDiaryMonth();
}
$('dy-fill').addEventListener('click', (e) => {
  const k = ui.diaryDate;
  if (e.target.closest('[data-fill-add]')) { fillAdding = true; renderFill(); $('dy-fill-new').focus(); return; }
  if (e.target.closest('[data-fill-ok]')) { addCustomFill(); return; }
  const b = e.target.closest('[data-fill]');
  if (!b) return;
  const v = b.dataset.fill;
  const sel = arr(mindOf(k).fill);
  setMind(k, { fill: sel.includes(v) ? sel.filter((x) => x !== v) : [...sel, v] });
  renderFill();
  renderDiaryMonth();
});
$('dy-fill').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'dy-fill-new') { e.preventDefault(); addCustomFill(); }
});

/* ───────── 흔들린 순간 ───────── */
const shLine = (s) => [s.at ? hhmm(s.at) : '', pairLabel(SH_WHEN, s.when), arr(s.feel).join('·'),
  arr(s.act).map((a) => pairLabel(SH_ACT, a)).join('·'), s.nb ? `아무도 모른다면: ${pairLabel(SH_NB, s.nb)}` : ''].filter(Boolean).join(' · ');
/* k가 들어 있는 주의 흔들린 순간 수와 '그냥 느끼고 지나감' 수 */
function shakeWeek(k) {
  let n = 0, pass = 0;
  for (let i = 0, ws = weekStart(k); i < 7; i++) {
    for (const s of shOf(mindOf(addDays(ws, i)))) { n++; if (arr(s.act).includes('pass')) pass++; }
  }
  return { n, pass };
}

function renderShakes() {
  const k = ui.diaryDate;
  const list = shOf(mindOf(k));
  const wk = shakeWeek(k);
  $('dy-shake').innerHTML = `<div class="wo-head"><span class="wo-name">흔들린 순간</span><span class="wo-target">인정·애정 욕구가 올라왔을 때</span>
      <span class="wo-amt">${list.length ? `${list.length}번` : ''}</span></div>
    ${list.length ? `<ul class="dy-sh-list">${list.map((s, i) => `<li><button type="button" data-sh="${i}">
        <span>${esc(shLine(s)) || '기록'}</span>${s.t ? `<small>${esc(s.t)}</small>` : ''}</button></li>`).join('')}</ul>` : ''}
    <button type="button" class="h-add dy-sh-add" data-sh="new">+ 흔들린 순간 적기</button>
    <p class="dy-hint">${wk.n ? `${k >= weekStart(today) ? '이번 주' : '그 주'} ${wk.n}번${wk.pass ? ` · 그냥 느끼고 지나감 ${wk.pass}번` : ''}. 알아차린 횟수일 뿐, 잘하고 못한 게 아니에요.`
      : '없애려 하지 말고 "아, 지금 인정받고 싶구나" 하고 알아차리기만 해도 돼요.'}</p>`;
}
$('dy-shake').addEventListener('click', (e) => {
  const b = e.target.closest('[data-sh]');
  if (b) openShake(b.dataset.sh === 'new' ? -1 : +b.dataset.sh);
});

let shCtx = null; // { k, i, when, feel, act, nb }
function renderShakeFields() {
  const c = shCtx;
  const group = (g, label, opts, sel, multi) => `<div class="sh-group"><p>${label}${multi ? ' <small>여러 개</small>' : ''}</p>
    <div class="chips dy-chips" role="group" aria-label="${label}" data-g="${g}">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${multi ? sel.includes(v) : sel === v}">${esc(l)}</button>`).join('')}</div></div>`;
  $('sh-fields').innerHTML = group('when', '언제', SH_WHEN, c.when, false)
    + group('feel', '마음', SH_FEEL.map((f) => [f, f]), c.feel, true)
    + group('act', '그때 한 행동', SH_ACT, c.act, true)
    + group('nb', '아무도 모른다 해도 그렇게 했을까?', SH_NB, c.nb, false);
}
function openShake(i) {
  const k = ui.diaryDate;
  const s = i >= 0 ? shOf(mindOf(k))[i] : null;
  shCtx = { k, i, at: s ? s.at : null, when: s ? s.when || '' : '', feel: s ? arr(s.feel).slice() : [], act: s ? arr(s.act).slice() : [], nb: s ? s.nb || '' : '' };
  $('sh-title').textContent = s ? `${ml(k)} 흔들린 순간` : k === today ? '흔들린 순간' : `${ml(k)} 흔들린 순간`;
  $('sh-memo').value = s ? s.t || '' : '';
  $('sh-del').hidden = !s;
  renderShakeFields();
  $('sh-sheet').hidden = false;
}
function closeShake() {
  $('sh-sheet').hidden = true;
  shCtx = null;
  document.activeElement.blur();
}
$('sh-sheet').addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) { closeShake(); return; }
  const b = e.target.closest('[data-g] [data-v]');
  if (!b || !shCtx) return;
  const g = b.parentElement.dataset.g;
  const v = b.dataset.v;
  if (g === 'feel' || g === 'act') shCtx[g] = shCtx[g].includes(v) ? shCtx[g].filter((x) => x !== v) : [...shCtx[g], v];
  else shCtx[g] = shCtx[g] === v ? '' : v;
  renderShakeFields();
});
$('sh-sheet').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeShake(); });
$('sh-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const c = shCtx;
  if (!c) return;
  const t = $('sh-memo').value.trim();
  if (!c.when && !c.feel.length && !c.act.length && !c.nb && !t) { toast('하나만 골라도 돼요'); return; }
  const rec = { at: c.at || (c.k === today ? Date.now() : 0), when: c.when, feel: c.feel, act: c.act, nb: c.nb, t };
  for (const f of Object.keys(rec)) if (!rec[f] || (Array.isArray(rec[f]) && !rec[f].length)) delete rec[f];
  const list = shOf(mindOf(c.k)).slice();
  if (c.i >= 0) list[c.i] = rec; else list.push(rec);
  const had = dayHas(c.k);
  setMind(c.k, { sh: list });
  closeShake();
  toast(c.i >= 0 ? '고쳤어요' : '적어 두었어요. 알아차린 것만으로 충분해요');
  renderShakes();
  renderOut(); // 흔들린 날엔 '나에게 한마디' 칸이 열린다
  if (had !== dayHas(c.k)) renderDiaryMonth();
});
$('sh-del').addEventListener('click', () => {
  const c = shCtx;
  if (!c || c.i < 0) return;
  closeShake();
  undoable('흔들린 순간 기록을 지웠어요', () => {
    const list = shOf(mindOf(c.k)).filter((_, j) => j !== c.i);
    const m = { ...mindOf(c.k), sh: list };
    if (!list.length) delete m.sh;
    if (Object.keys(m).length) state.mind[c.k] = m; else delete state.mind[c.k];
  });
});

/* ───────── 이번 달: 쓴 날 표시(누르면 그 날로) · 모아 보기 · 피드백용 복사 ───────── */
function renderDiaryMonth() {
  const k = ui.diaryDate;
  const start = monthStart(k);
  const end = monthEnd(k);
  const days = [];
  for (let x = start; x <= end; x = addDays(x, 1)) days.push(x);
  const written = days.filter(dayHas);
  const lines = written.reduce((a, x) => a + (diaryOf(x) ? diaryLines(diaryOf(x).t) : 0), 0);
  const shakes = written.reduce((a, x) => a + shOf(mindOf(x)).length, 0);
  const lead = parse(start).getDay();
  $('dy-month').innerHTML = `
    <div class="wo-head"><span class="wo-name">${parse(k).getMonth() + 1}월</span>
      <span class="wo-target">${written.length ? `${written.length}일 썼어요${lines ? ` · 담아 둔 것 ${lines}줄` : ''}${shakes ? ` · 흔들린 순간 ${shakes}번` : ''}` : '아직 쓴 날이 없어요'}</span></div>
    <div class="dy-days">${'<span></span>'.repeat(lead)}${days.map((x) => `<button type="button" class="dy-day${dayHas(x) ? ' on' : ''}${x === k ? ' sel' : ''}${x === today ? ' today' : ''}"
      data-k="${x}" ${x > today ? 'disabled' : ''} aria-label="${mdw(x)}${dayHas(x) ? ' 일기 있음' : ''}">${parse(x).getDate()}</button>`).join('')}</div>
    ${written.length ? `<details class="r-week dy-all"><summary>이번 달 일기 모아 보기</summary>
      <ul>${written.map((x) => `<li><b>${ml(x)} (${WD[parse(x).getDay()]})</b>${dayParts(x).map(([h, v]) => `<span class="dy-part"><em>${esc(h)}</em>${esc(v).replace(/\n+/g, '<br>')}</span>`).join('')}</li>`).join('')}</ul></details>
      <button type="button" class="h-add dy-copy" id="dy-copy">이번 달 일기 복사 (피드백용)</button>` : ''}`;
}

/* 하루 일기를 [제목, 내용] 조각으로 (모아 보기 · 복사 공통). 접어 둔 털어내기는 모아 보기에서도 접혀 있고, 복사(full)에만 글이 들어간다 */
function dayParts(x, full = false) {
  const out = [];
  const r = diaryOf(x);
  const m = mindOf(x);
  const bul = (t) => t.split('\n').filter((l) => l.trim()).map((l) => `- ${l.trim()}`).join('\n');
  if (arr(m.feel).length) out.push(['마음', arr(m.feel).join(', ')]);
  if (m.vent) out.push(['털어내기', full || !m.ventFold ? m.vent.trim() : '접어 두었어요']);
  else if (m.ventFold) out.push(['털어내기', '털고 지웠어요']);
  if (m.self) out.push(['나에게', m.self.trim()]);
  if (ownOf(m).length) out.push(['오늘 해낸 것', ownOf(m).map((t) => `- ${t.trim()}`).join('\n')]);
  if (r) out.push([`담아 두기${r.s ? ' ★' : ''}`, bul(r.t)]);
  if (m.q && m.q.a) out.push(['질문', `${m.q.t} → ${m.q.a.trim()}`]);
  const fill = arr(m.fill);
  if (fill.length) {
    const part = (list) => list.map(fillLabel).join(', ');
    const rest = fill.filter((v) => !isLink(v)), link = fill.filter(isLink);
    out.push(['나를 채우는 시간', [rest.length ? `회복: ${part(rest)}` : '', link.length ? `연결: ${part(link)}` : ''].filter(Boolean).join(' / ')]);
  }
  if (shOf(m).length) out.push(['흔들린 순간', shOf(m).map((s) => `- ${shLine(s)}${s.t ? ` · ${s.t}` : ''}`).join('\n')]);
  return out;
}

/* 피드백용 텍스트: 나침반 → 날짜별 조각 → 이번 달 환경 */
function diaryMonthText(k) {
  const start = monthStart(k);
  const end = monthEnd(k);
  const out = [`[일기 ${parse(k).getFullYear()}년 ${parse(k).getMonth() + 1}월]`];
  if (state.compass.length) out.push(`나침반: ${state.compass.join(' / ')}`);
  for (let x = start; x <= end; x = addDays(x, 1)) {
    if (!dayHas(x)) continue;
    out.push('', `${ml(x)} (${WD[parse(x).getDay()]})`);
    for (const [h, v] of dayParts(x, true)) out.push(v.includes('\n') || v.startsWith('- ') ? `[${h}]\n${v}` : `[${h}] ${v}`);
  }
  return out.join('\n');
}

function goDiary(k) {
  if (k > today) return;
  flushSave();
  feelAdding = false;
  fillAdding = false;
  outOpen = false;
  outTask = false;
  ownShown = 1;
  ui.diaryDate = k;
  renderDiary();
}

$('dy-text').addEventListener('input', (e) => {
  const k = ui.diaryDate;
  const t = e.target.value;
  const had = dayHas(k);
  if (t.trim()) state.diary[k] = { ...diaryOf(k), t, at: Date.now() };
  else delete state.diary[k];
  saveSoon();
  growText(e.target); // 쓰는 만큼 칸이 늘어난다
  updateDiaryCount();
  if (had !== dayHas(k)) renderDiaryMonth(); // 쓴 날 표시가 바뀔 때만
});
$('dy-prev').addEventListener('click', () => goDiary(addDays(ui.diaryDate, -1)));
$('dy-next').addEventListener('click', () => goDiary(addDays(ui.diaryDate, 1)));
$('dy-today').addEventListener('click', () => goDiary(today));
$('dy-month').addEventListener('click', async (e) => {
  const b = e.target.closest('.dy-day[data-k]');
  if (b) { goDiary(b.dataset.k); $('dy-scroll').scrollTop = 0; return; }
  if (e.target.closest('#dy-copy')) {
    try {
      await navigator.clipboard.writeText(diaryMonthText(ui.diaryDate));
      const vent = wroteDays(monthStart(ui.diaryDate), monthEnd(ui.diaryDate)).some((k) => mindOf(k).vent);
      toast(`이번 달 일기를 복사했어요${vent ? ' (털어낸 글도 들어 있어요)' : ''}. 채팅에 붙여 넣으면 돼요`);
    } catch (err) {
      toast('복사하지 못했어요');
    }
  }
});

/* ═════════ 리포트: '마음' 칸 (숫자만, 점수에는 넣지 않음) ═════════ */
function analyzeMind(start, last) {
  const r = { days: 0, vent: 0, own: 0, ownDays: 0, feel: {}, self: 0, q: 0, rest: {}, link: {}, restN: 0, linkN: 0, sh: 0, when: {}, act: {}, nb: {} };
  const bump = (o, x) => { o[x] = (o[x] || 0) + 1; };
  for (const k in state.mind) {
    if (k < start || k > last) continue;
    const m = state.mind[k];
    if (!mindHas(m)) continue;
    r.days++;
    if (m.vent || m.ventFold) r.vent++;
    const own = ownOf(m).length;
    if (own) { r.own += own; r.ownDays++; }
    for (const f of arr(m.feel)) bump(r.feel, f);
    if (m.self) r.self++;
    if (m.q && m.q.a) r.q++;
    for (const v of arr(m.fill)) {
      if (isLink(v)) { r.linkN++; bump(r.link, v); } else { r.restN++; bump(r.rest, v); }
    }
    for (const s of shOf(m)) {
      r.sh++;
      if (s.when) bump(r.when, s.when);
      for (const a of arr(s.act)) bump(r.act, a);
      if (s.nb) bump(r.nb, s.nb);
    }
  }
  return r;
}
const topText = (o, label = (x) => x, n = 5) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([x, c]) => `${label(x)} ${c}`).join(' · ');

function mindSection(mi, yearly) {
  if (!mi.days) return ['', []];
  const tiles = [];
  if (mi.vent) tiles.push(['털어낸 날', `${mi.vent}<small>일</small>`, '']);
  if (mi.sh) tiles.push(['흔들린 순간', `${mi.sh}<small>번</small>`, mi.act.pass ? `<small>그냥 느끼고 지나감 ${mi.act.pass}</small>` : '']);
  if (mi.restN + mi.linkN) tiles.push(['나를 채우는 시간', `${mi.restN + mi.linkN}<small>번</small>`, `<small>회복 ${mi.restN} · 연결 ${mi.linkN}</small>`]);
  if (mi.q) tiles.push(['오늘의 질문', `${mi.q}<small>번 답함</small>`, '']);
  const dists = [];
  if (Object.keys(mi.feel).length) dists.push(['많이 붙인 마음 이름', topText(mi.feel)]);
  if (Object.keys(mi.when).length) dists.push(['흔들린 때', topText(mi.when, (x) => pairLabel(SH_WHEN, x))]);
  if (Object.keys(mi.act).length) dists.push(['그때 한 행동', topText(mi.act, (x) => pairLabel(SH_ACT, x), 6)]);
  if (Object.keys(mi.nb).length) dists.push(['아무도 모른다 해도', topText(mi.nb, (x) => pairLabel(SH_NB, x))]);
  if (mi.restN) dists.push(['혼자 회복', topText(mi.rest, fillLabel)]);
  if (mi.linkN) dists.push(['연결', topText(mi.link, fillLabel)]);
  else if (mi.restN >= 6) dists.push(['연결', '이번 기간엔 기록이 없어요. 혼자 잘 지내는 사람일수록 기대는 연습이 도움이 돼요 — 짧은 대화 하나도 충분해요.']);
  const lines = [
    ...tiles.map(([l, v, d]) => `- ${l}: ${v.replace(/<[^>]+>/g, '')}${d ? ` (${d.replace(/<[^>]+>/g, '')})` : ''}`),
    ...dists.map(([l, v]) => `- ${l}: ${v}`),
  ];
  const html = `<section class="r-sec r-mind"><h2>마음</h2>
    ${tiles.length ? `<div class="r-tiles">${tiles.map(([l, v, d]) => `<div class="r-tile"><span class="r-tl">${esc(l)}</span><span class="r-tv">${v}</span>${d}</div>`).join('')}</div>` : ''}
    ${dists.length ? `<ul class="r-dist">${dists.map(([l, v]) => `<li><b>${esc(l)}</b> ${esc(v)}</li>`).join('')}</ul>` : ''}
    <p class="r-tip">알아차린 횟수일 뿐, 잘하고 못한 게 아니에요. 내용은 일기 탭의 '${yearly ? '그 달' : '이번 달'} 일기 복사'로 채팅에서 함께 봐요.</p></section>`;
  return [html, lines];
}
