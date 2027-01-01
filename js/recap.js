'use strict';

/* ═════════════════ 리포트 모음 · 리포트에 더한 칸 (7-35) ═════════════════
 * 통계 → [리포트]: 해마다 연간 리포트 한 줄 + 그 해 월간 리포트를 모아 본다 (기록이 있는 달만, 최근 것부터).
 * 리포트에 더한 칸 (js/report.js가 부른다):
 *   기억에 남는 순간 — 일기 · 해낸 것 · 끝낸 일에서 고른 문장 (월간 3개, 연간 6개). ✕로 빼면 다음 후보가 나온다 + 내가 남기는 말
 *   만남 · 여행 · 일정 — 캘린더의 사적 · 공적 · 케어 일정 모두 (여행 / 만남 · 약속 / 경조사 / 시험 · 공적인 일 / 케어)
 *   가계부 — 그 달 급여일 표와 모아 둔 돈. 좋다 · 나쁘다 없이 숫자만
 *   채팅에서 받은 리포트 — .md 파일을 그 달 리포트에 붙여 함께 보관한다
 * state.rnote = { 'YYYY-MM' | 'YYYY': { t?: 내가 남기는 말, hide?: [뺀 순간], doc?: { n: 파일 이름, t: 글 } } }
 * 고르는 것은 이 휴대폰 안의 낱말 규칙뿐이다 (외부 전송 없음). 장례처럼 슬픈 일은 '순간'으로 꺼내지 않는다. */

const DOC_MAX = 200000; // 붙이는 리포트 글자 수
const rnoteOf = (id) => state.rnote[id] || {};
function rnoteSet(id, f, v) {
  const n = { ...rnoteOf(id) };
  if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) delete n[f]; else n[f] = v;
  if (Object.keys(n).length) state.rnote[id] = n; else delete state.rnote[id];
}

/* ───────── 만남 · 여행 · 일정 ───────── */
const TRIP_RE = /여행|휴가|캠핑|호캉스/;
const RITE_RE = /장례|조문|발인|추모|기일|결혼식|돌잔치/;
const MEET_TASK_RE = /모임|만남|만나기|본가/; // 할 일로 적은 만남 (그 날 사적 일정이 없을 때만)
const TG_KINDS = [['trip', '여행'], ['meet', '만남 · 약속'], ['rite', '경조사'], ['work', '시험 · 공적인 일'], ['care', '케어']];
const TG_MAX = 12;

/* 케어 일정: 진료는 날마다 한 줄 ('안 감'은 빼고), 반복 투약은 챙긴 횟수로 한 줄 (해낸 것 칸과 같은 수), 한 번짜리 투약은 챙긴 것만 */
function careOf(start, last) {
  const out = vetDays(start, last).filter((d) => !isSkipped(d.ev, d.k)).map((d) => ({ k: d.k, title: d.ev.title, memo: d.ev.memo }));
  for (const ev of state.events) {
    if (!isDose(ev) || ev.of) continue;
    if (!ev.rep) { if (ev.date >= start && ev.date <= last && isDone(ev, ev.date)) out.push({ k: ev.date, title: ev.title, memo: ev.memo }); continue; }
    const given = seriesDays(ev, start, last).filter((d) => isDone(d.ev, d.k));
    if (given.length) out.push({ k: given[0].k, title: ev.title, n: given.length });
  }
  return out;
}

/* start–last 사이 일정: { trip, meet, rite, work, care: [{ k, end?, title, memo?, n? }], tripDays } (여러 날 일정은 걸치기만 해도) */
function togetherOf(start, last) {
  const out = { trip: [], meet: [], rite: [], work: [], care: careOf(start, last), tripDays: 0 };
  const lifeDays = new Set();
  for (const ev of state.events) {
    if (ev.cat === 'care') continue;
    const kind = ev.cat === 'work' ? 'work' : RITE_RE.test(ev.title) ? 'rite' : ev.end || TRIP_RE.test(ev.title) ? 'trip' : 'meet';
    if (ev.rep) { // 반복 일정은 한 줄에 몇 번인지만
      let n = 0, first = '';
      for (let k = ev.date > start ? ev.date : start; k <= last; k = addDays(k, 1)) if (occursOn(ev, k)) { n++; first = first || k; lifeDays.add(k); }
      if (n) out[kind].push({ k: first, title: ev.title, n });
      continue;
    }
    const end = ev.end || ev.date;
    if (ev.date > last || end < start) continue;
    out[kind].push({ k: ev.date, end: ev.end, title: ev.title, memo: ev.memo });
    const a = ev.date > start ? ev.date : start;
    const b = end < last ? end : last;
    if (ev.cat === 'life') for (let k = a; k <= b; k = addDays(k, 1)) lifeDays.add(k);
    if (kind === 'trip') out.tripDays += diffDays(b, a) + 1;
  }
  for (const k in state.days) {
    if (k < start || k > last || lifeDays.has(k)) continue;
    for (const t of state.days[k]) if (t.d && MEET_TASK_RE.test(t.t)) out.meet.push({ k, title: t.t });
  }
  for (const [g] of TG_KINDS) out[g].sort((a, b) => a.k.localeCompare(b.k));
  return out;
}

function togetherSection(tg) {
  const groups = TG_KINDS.filter(([g]) => tg[g].length);
  if (!groups.length) return ['', []];
  const when = (x) => `${ml(x.k)}${x.end ? `–${ml(x.end)}` : x.n > 1 ? '부터' : ''}`;
  const extra = (x) => (x.end ? `${diffDays(x.end, x.k) + 1}일` : x.n > 1 ? `${x.n}번` : x.memo || '');
  const html = groups.map(([g, name]) => `<h3 class="r-sub">${name}</h3><ul class="tg-list">${tg[g].slice(0, TG_MAX)
    .map((x) => `<li class="tg-${g}"><button type="button" data-tg="${x.k}"><span class="tg-k">${when(x)}</span><span class="tg-t">${esc(x.title)}${extra(x) ? `<small>${esc(extra(x))}</small>` : ''}</span></button></li>`).join('')}</ul>
    ${tg[g].length > TG_MAX ? `<p class="r-tip">외 ${tg[g].length - TG_MAX}번</p>` : ''}`).join('');
  const lines = groups.flatMap(([g, name]) => tg[g].slice(0, TG_MAX).map((x) => `- [${name}] ${when(x)} ${x.title}${extra(x) ? ` (${extra(x)})` : ''}`));
  return [`<section class="r-sec r-tg"><h2>만남 · 여행 · 일정</h2>${html}</section>`, lines];
}

/* ───────── 기억에 남는 순간 ───────── */
const MO_WORDS = [[/합격|완성|드디어|졸업|처음/g, 4], [/행복|충만|사랑|뿌듯/g, 3], [/감사|고마|고맙|즐거|즐겁|포근|따뜻|따수|따스|기쁘|기뻤|신뢰|반가/g, 2], [/맛있|개운|재미/g, 1]];
const MO_SAD = /장례|사망|돌아가/;
const MO_FEEL = { 기쁨: 3, 설렘: 2, 뿌듯함: 2, 고마움: 1, 즐거움: 1, 따뜻함: 1, 편안함: 1 };
const MO_TASK_RE = /완성|합격|졸업|수료/;
const MO_LEN = 110;
const moScore = (t) => (MO_SAD.test(t) ? 0 : MO_WORDS.reduce((a, [re, p]) => a + new Set(t.match(re) || []).size * p, 0));

/* 일기 한 편에서 가장 마음이 담긴 한두 문장 (이어진 문장, MO_LEN자까지) */
function bestQuote(text) {
  let best = { t: '', s: 0, len: 0 };
  for (const line of text.split('\n')) {
    const ss = (line.replace(/^\s*(\d+[).]|[-•])\s*/, '').match(/.+?[.!?~]+(?=\s|$)|.+$/g) || []).map((x) => x.trim()).filter(Boolean);
    for (let i = 0; i < ss.length; i++) {
      let t = '', s = 0;
      for (let j = i; j < ss.length && j < i + 3; j++) {
        const nx = t ? `${t} ${ss[j]}` : ss[j];
        if (t && nx.length > MO_LEN) break;
        t = nx;
        s += moScore(ss[j]);
        // 점수가 같으면 짧은 쪽. 너무 짧은 문장은 앞 문장을 붙여 무슨 일인지 보이게 ("감사하고, 포근한 시간을 보냈다."만 남지 않게)
        if (s > best.s || (s === best.s && s && t.length < best.len)) {
          const before = i && t.length < 30 ? `${ss[i - 1]} ${t}` : t;
          best = { t: before.length <= MO_LEN ? before : t, s, len: t.length };
        }
      }
    }
  }
  return best;
}

/* 담아 둔 글에서 보여 줄 문장: ★한 날은 짧으면 통째로, 낱말로 못 고르면 앞부분. 슬픈 일은 ★하지 않았으면 빈 글 (다시 만난 기억도 함께 쓴다) */
function keepText(r) {
  const all = r.t.split('\n').map((l) => l.replace(/^\s*(\d+[).]|[-•])\s*/, '').trim()).filter(Boolean).join(' ');
  if (r.s && all.length <= MO_LEN * 1.5) return all;
  const q = bestQuote(r.t);
  if (q.s) return q.t;
  if (!r.s && MO_SAD.test(all)) return '';
  return all.length <= MO_LEN ? all : `${all.slice(0, MO_LEN).trim()}…`;
}

/* start–last의 후보 (하루에 하나): [{ k, key, t, from, s, star }] 점수 높은 순, ★한 날이 먼저. 털어내기 글은 후보에 넣지 않는다 */
function momentsOf(start, last, tg) {
  const evDays = new Set([...tg.trip, ...tg.meet, ...tg.work].map((x) => x.k));
  const by = {};
  const put = (k, t, from, s, star = false) => { if (s > 0 && (!by[k] || s > by[k].s)) by[k] = { k, key: `${k}:${from}`, t, from, s, star }; };
  const inR = (k) => k >= start && k <= last;
  for (const k in state.diary) {
    if (!inR(k) || !state.diary[k].t) continue;
    if (state.diary[k].s) { put(k, keepText(state.diary[k]), '일기', 1000, true); continue; }
    const q = bestQuote(state.diary[k].t);
    if (!q.s) continue;
    put(k, q.t, '일기', q.s + arr(mindOf(k).feel).reduce((a, f) => a + (MO_FEEL[f] || 0), 0) + (evDays.has(k) ? 2 : 0));
  }
  for (const k in state.mind) if (inR(k)) for (const t of ownOf(mindOf(k))) put(k, t.trim(), '해낸 것', 2 + moScore(t) + (/혼자서도|포기|약속/.test(t) ? 3 : 0));
  for (const k in state.days) if (inR(k)) for (const t of state.days[k]) if (t.d && MO_TASK_RE.test(t.t)) put(k, t.t, '끝낸 일', 7);
  return Object.values(by).sort((a, b) => b.s - a.s || b.k.localeCompare(a.k));
}

/* 보여 줄 순간: 뺀 것을 빼고 월간 3개 · 연간 6개 (연간은 한 달에 두 개까지), 날짜순. ★한 기억이 많으면 그 두 배까지 늘린다 */
function pickMoments(id, list, yearly) {
  const hide = arr(rnoteOf(id).hide);
  const per = {};
  const out = [];
  const base = yearly ? 6 : 3;
  const can = list.filter((x) => !hide.includes(x.key));
  for (const x of can) {
    if (out.length >= base) break;
    const ym = x.k.slice(0, 7);
    if (yearly && (per[ym] || 0) >= 2) continue;
    per[ym] = (per[ym] || 0) + 1;
    out.push(x);
  }
  for (const x of can) if (x.star && !out.includes(x) && out.length < base * 2) out.push(x);
  return out.sort((a, b) => a.k.localeCompare(b.k));
}

function momentsSection(id, m, tg) {
  const picks = pickMoments(id, momentsOf(m.start, m.last, tg), m.yearly);
  const trip = tg.trip.find((x) => !Object.keys(state.diary).some((k) => k >= x.k && k <= (x.end || x.k)));
  const note = rnoteOf(id).t || '';
  // 연간에는 달마다 남긴 말도 모은다
  const monthly = m.yearly ? Object.keys(state.rnote).filter((x) => x.startsWith(`${id}-`) && state.rnote[x].t).sort() : [];
  const html = `<section class="r-sec r-mo"><h2>기억에 남는 순간</h2>
    ${picks.length ? `<ul class="mo-list">${picks.map((x) => `<li><button type="button" class="mo-go" data-mo="${x.k}"><span class="mo-t">${esc(x.t)}</span><small>${md(x.k)} · ${x.star ? '★ ' : ''}${x.from}</small></button>
      <button type="button" class="mo-del" data-mohide="${x.key}" aria-label="${md(x.k)} 순간 빼기">✕</button></li>`).join('')}</ul>
      <p class="r-tip">일기와 기록에서 골랐어요. 누르면 그 날로, ✕를 누르면 다른 순간으로 바뀌어요.</p>` : ''}
    ${monthly.length ? `<h3 class="r-sub">달마다 남긴 말</h3><ul class="r-dist">${monthly.map((x) => `<li><b>${+x.slice(5)}월</b> ${esc(state.rnote[x].t)}</li>`).join('')}</ul>` : ''}
    <label class="mo-note"><span class="r-sub">내가 남기는 말</span>
      <textarea id="r-note-in" rows="2" maxlength="2000" placeholder="${esc(trip ? `${trip.title}에서 좋았던 것 하나` : '인상 깊었던 것, 기억하고 싶은 것')}">${esc(note)}</textarea></label></section>`;
  const lines = [...picks.map((x) => `- ${ml(x.k)} "${x.t}" (${x.from})`), ...monthly.map((x) => `- ${+x.slice(5)}월에 남긴 말: ${state.rnote[x].t}`)];
  return [html, lines, picks];
}

/* ───────── 가계부 ───────── */
const manHtml = (n) => man(n).replace(/(만|원)$/, '<small>$1</small>');
const plusMan = (n) => `${n > 0 ? '+' : ''}${man(n)}`;
/* 모아 둔 돈 변화: 두 달 모두 잔액을 아는 통장만 견준다 (새로 적기 시작한 통장이 늘어난 돈으로 보이지 않게) */
function balDiff(a, b) {
  let d = 0, n = 0;
  for (const r of balRows(b)) { const x = balLast(a, r.id), y = balLast(b, r.id); if (x && y) { d += y.v - x.v; n++; } }
  return n ? d : null;
}
/* 그 급여일부터 다음 급여일 전까지 '샀어요'로 체크한 것: 큰 것부터 [[이름, 원]] */
function spentOf(yms) {
  const sum = {};
  for (const ym of yms) for (const c of bCats(ym)) if (gotOf(ym).includes(c.id)) sum[c.label] = (sum[c.label] || 0) + planVal(ym, c);
  return Object.entries(sum).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
}

function budgetSection(id, yearly) {
  const yms = Object.keys(B().months).filter((ym) => (yearly ? ym.startsWith(`${id}-`) : ym === id) && bHas(ym)).sort();
  if (!yms.length) return ['', []];
  const sum = (f) => yms.reduce((a, ym) => a + f(ym), 0);
  const end = yms[yms.length - 1];
  const prev = yearly ? yms[0] : ymAdd(id, -1);
  const bonus = sum((ym) => { const x = B().items.find((y) => y.id === 'bonus'); return x ? bVal(ym, x) : 0; });
  const draw = sum((ym) => bm(ym).draw || 0);
  const fund = balLast(end, 'fund');
  const fundPrev = prev !== end ? balLast(prev, 'fund') : null;
  const diff = prev !== end ? balDiff(prev, end) : null;
  const sm = (t) => (t ? `<small>${esc(t)}</small>` : '');
  const tiles = [
    ['들어온 돈', manHtml(sum((ym) => bSum(ym, 'in'))), sm(bonus ? `상여 · 수당 ${man(bonus)}` : '')],
    ['나간 돈', manHtml(sum((ym) => bSum(ym, 'out'))), sm(`카드값 ${man(sum(cardSum))}`)],
    ['모은 돈', manHtml(sum((ym) => bSum(ym, 'save'))), ''],
    ...(yearly ? [] : [['남은 돈', manHtml(bFinal(id)), sm(draw ? `비상금에서 ${man(draw)} 꺼냄` : '')]]),
    ...(fund ? [['비상금', manHtml(fund.v), sm(fundPrev && fund.v !== fundPrev.v ? `${ymLabelShort(prev)}보다 ${plusMan(fund.v - fundPrev.v)}` : '')]] : []),
    ...(balTotal(end) ? [['모아 둔 돈', manHtml(balTotal(end)), sm(diff ? `${ymLabelShort(prev)}보다 ${plusMan(diff)}` : '')]] : []),
  ];
  const dists = [];
  if (yearly && draw) dists.push(['비상금에서 꺼낸 돈', man(draw)]);
  if (!yearly && bHas(prev) && cardSum(id)) dists.push([`${ymLabelShort(prev)} 급여일에 세운 계획`, `${man(planTotal(prev))} · 실제 카드값 ${man(cardSum(id))}`]);
  // 카드값 = 지난 급여일부터 쓴 돈이라, 월간은 지난달 표의 '샀어요'
  const spent = spentOf(yearly ? yms : [prev]);
  if (spent.length) dists.push([yearly ? '크게 쓴 곳' : `크게 쓴 곳 (${ml(payKey(prev))}–${ml(addDays(payKey(id), -1))})`, spent.slice(0, 5).map(([l, v]) => `${l} ${man(v)}`).join(' · ')]);
  const inst = B().inst.filter((x) => instLeft(x, end) > 0);
  if (inst.length) dists.push(['할부', inst.map((x) => `${x.label} ${instLeft(x, end)}회 남음`).join(' · ')]);
  for (const ym of yms) if (bm(ym).memo) dists.push([yearly ? `${ymLabelShort(ym)} 메모` : '메모', bm(ym).memo]);
  const flow = yearly && yms.length > 1 ? `<div class="b-flow"><span></span><span>카드값</span><span>모은 돈</span><span>남은 돈</span><span>비상금</span>
    ${yms.map((ym) => `<span>${ymLabelShort(ym)}</span><span>${man(cardSum(ym))}</span><span>${man(bSum(ym, 'save'))}</span><span>${man(bFinal(ym))}</span><span>${bm(ym).fund !== undefined ? man(bm(ym).fund) : '–'}</span>`).join('')}</div>` : '';
  const html = `<section class="r-sec r-bud"><h2>가계부</h2>
    <div class="r-tiles">${tiles.map(([l, v, d]) => `<div class="r-tile"><span class="r-tl">${esc(l)}</span><span class="r-tv">${v}</span>${d}</div>`).join('')}</div>
    ${flow}
    ${dists.length ? `<ul class="r-dist">${dists.map(([l, v]) => `<li><b>${esc(l)}</b> ${esc(v)}</li>`).join('')}</ul>` : ''}
    <p class="r-tip">${yearly ? `가계부를 적은 ${yms.length}달을 더했어요.` : `${md(payKey(id))} 급여일에 적은 표예요.`}</p></section>`;
  const plain = (x) => x.replace(/<[^>]+>/g, '');
  return [html, [...tiles.map(([l, v, d]) => `- ${l}: ${plain(v)}${d ? ` (${plain(d)})` : ''}`), ...dists.map(([l, v]) => `- ${l}: ${v}`)]];
}

/* ───────── 채팅에서 받은 리포트 (.md) ───────── */
/* 아주 작은 마크다운: 제목 · 목록 · 인용 · 표 · 굵게/기울임 · 줄. 글자는 모두 esc를 거친다 */
function mdHtml(src) {
  const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/`([^`]+)`/g, '$1');
  const out = [];
  const L = src.replace(/\r/g, '').split('\n');
  const depth = (s) => Math.min(3, Math.floor(s.length / 2));
  for (let i = 0; i < L.length; i++) {
    const s = L[i];
    if (!s.trim()) continue;
    let x;
    if (/^\s*([-*_])\1{2,}\s*$/.test(s)) out.push('<hr>');
    else if ((x = s.match(/^(#{1,6})\s+(.*)$/))) { const h = Math.min(6, x[1].length + 2); out.push(`<h${h}>${inline(x[2])}</h${h}>`); }
    else if (/^\s*\|/.test(s)) {
      const rows = [];
      for (; i < L.length && /^\s*\|/.test(L[i]); i++) if (!/^[\s|:-]+$/.test(L[i])) rows.push(L[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      i--;
      out.push(`<div class="md-tw"><table>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table></div>`);
    } else if ((x = s.match(/^(\s*)>\s?(.*)$/))) out.push(`<blockquote style="--d:${depth(x[1])}">${inline(x[2])}</blockquote>`);
    else if ((x = s.match(/^(\s*)([-*•]|\d+\.)\s+(.*)$/))) out.push(`<p class="md-li" style="--d:${depth(x[1])}"><span>${/\d/.test(x[2]) ? x[2] : '•'}</span><span>${inline(x[3])}</span></p>`);
    else out.push(`<p style="--d:${depth(s.match(/^\s*/)[0])}">${inline(s.trim())}</p>`);
  }
  return out.join('');
}

function docSection(id) {
  const d = rnoteOf(id).doc;
  return `<section class="r-sec r-doc"><h2>채팅에서 받은 리포트</h2>
    ${d ? `<details class="r-week"><summary>${esc(d.n)}</summary><div class="md-body">${mdHtml(d.t)}</div></details>
      <div class="doc-act"><button type="button" class="b-mini" data-doc="pick">다른 파일로 바꾸기</button><button type="button" class="b-mini" data-doc="del">빼기</button></div>`
    : '<p class="r-tip">채팅에서 받은 리포트 파일(.md)을 여기에 넣어 두면 이 리포트와 함께 모아 볼 수 있어요.</p><button type="button" class="b-add" data-doc="pick">+ 리포트 파일 넣기</button>'}
    <input type="file" id="r-doc-file" hidden></section>`;
}

/* ───────── 리포트 화면의 누르기 · 적기 ───────── */
$('report').addEventListener('click', (e) => {
  const id = route().id;
  const mo = e.target.closest('[data-mo]');
  if (mo) { ui.diaryDate = mo.dataset.mo; go('diary', { push: true }); return; }
  const hd = e.target.closest('[data-mohide]');
  if (hd) { undoable('이 순간을 뺐어요', () => rnoteSet(id, 'hide', [...arr(rnoteOf(id).hide), hd.dataset.mohide])); return; }
  const tg = e.target.closest('[data-tg]');
  if (tg) { ui.calSel = tg.dataset.tg; ui.calMonth = monthStart(tg.dataset.tg); go('cal', { push: true }); return; }
  const dc = e.target.closest('[data-doc]');
  if (!dc) return;
  if (dc.dataset.doc === 'pick') $('r-doc-file').click();
  else undoable('채팅 리포트를 뺐어요', () => rnoteSet(id, 'doc', undefined));
});
$('report').addEventListener('input', (e) => {
  if (e.target.id !== 'r-note-in') return;
  rnoteSet(route().id, 't', e.target.value.trim() ? e.target.value : undefined);
  growText(e.target);
  saveSoon();
});
$('report').addEventListener('change', async (e) => {
  if (e.target.id !== 'r-doc-file') return;
  const id = route().id;
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  let t = '';
  try { t = await f.text(); } catch (err) { /* 아래에서 안내 */ }
  if (!t.trim() || t.includes('\u0000') || /^\s*\{/.test(t)) { toast('글로 된 리포트 파일(.md)을 골라 주세요'); return; }
  if (t.length > DOC_MAX) { toast('파일이 너무 커요'); return; }
  undoable('채팅 리포트를 넣었어요', () => rnoteSet(id, 'doc', { n: f.name.slice(0, 80), t }));
});

/* ───────── 통계 → [리포트]: 모아 보기 ───────── */
/* 기록이 있는 해 · 달: [{ y, months: ['YYYY-MM'] }] 최근 것부터 */
function reportIds() {
  const years = {};
  for (let ym = ymOf(today); ym >= ymOf(firstUse()); ym = ymAdd(ym, -1)) {
    if (!hasData(reportRange(ym)) && !bHas(ym) && !state.rnote[ym]) continue;
    (years[ym.slice(0, 4)] = years[ym.slice(0, 4)] || []).push(ym);
  }
  return Object.keys(years).sort().reverse().map((y) => ({ y, months: years[y] }));
}
/* 한 줄 요약: 해낸 것만 */
function reportBrief(id) {
  const { start, end } = reportRange(id);
  const last = end < today ? end : addDays(today, -1);
  const inR = (k) => k >= start && k <= last;
  let done = 0;
  const dy = wroteDays(start, last).length;
  for (const k in state.days) if (inR(k)) done += state.days[k].filter((t) => t.d).length;
  const tg = togetherOf(start, last);
  const visits = vetDays(start, last).filter((d) => isDone(d.ev, d.k)).length; // 리포트의 '진료' 칸과 같은 수
  return [done ? `끝낸 일 ${done}` : '', dy ? `일기 ${dy}` : '', tg.meet.length ? `만남 ${tg.meet.length}` : '', tg.tripDays ? `여행 ${tg.tripDays}일` : '',
    visits ? `진료 ${visits}` : ''].filter(Boolean).join(' · ');
}

function renderReportList() {
  const due = dueReports();
  const row = (id, cls) => {
    const n = rnoteOf(id);
    const tag = due.includes(id) ? '<em class="rl-new">새로 도착</em>' : reportRange(id).end >= today ? '<em>진행 중</em>' : '';
    const sub = [reportBrief(id) || '이제 쌓이는 중이에요', n.doc ? '채팅 리포트' : ''].filter(Boolean).join(' · ');
    return `<button type="button" class="rl ${cls}" data-rid="${id}"><span class="rl-body"><span class="rl-t">${isYear(id) ? `${id}년 연간 리포트` : `${+id.slice(5)}월`}${tag}</span>
      <span class="rl-sub">${sub}</span>${n.t ? `<span class="rl-note">${esc(n.t.trim().split('\n')[0].slice(0, 60))}</span>` : ''}</span><span class="rl-go">›</span></button>`;
  };
  const ys = reportIds();
  $('rlist').innerHTML = ys.length ? ys.map(({ y, months }) => `<section class="rl-year"><h2 class="sub-head">${y}년</h2>
      ${row(y, 'rl-y')}<div class="rl-months">${months.map((id) => row(id, 'rl-m')).join('')}</div></section>`).join('')
    : '<div class="r-empty">아직 모인 리포트가 없어요.<br>기록이 쌓이면 달마다 여기에 모여요.</div>';
}
$('rlist').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rid]');
  if (b) openReport(b.dataset.rid);
});
