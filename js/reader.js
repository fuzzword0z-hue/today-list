'use strict';

/* ═════════════════ 채팅 리포트 읽기 화면 (7-39) ═════════════════
 * 리포트에 붙인 .md 파일(state.rnote[id].doc)을 표지 · 큰 숫자 · 차례 · 이야기 카드로 보여 준다. 주소는 #report/<id>/read.
 * 파일의 글은 고치지 않는다: 모양만 바꾸고, 어느 모양에도 맞지 않는 글은 그대로 문단으로 보인다 (빠지는 글이 없게).
 * 파일 쓰는 법 (없어도 읽힌다)
 *   ## 한 줄로   첫 문장이 표지의 큰 글씨
 *   ## 숫자로    | 이름 | 값 | 표가 표지 아래 큰 숫자
 *   ## 해낸 것   날짜 · 횟수를 앞에 세운 목록
 *   ## …해 볼 것 번호 목록. 앱 리포트의 '가볍게 해 볼 것'에도 나온다
 * 글자는 모두 esc를 거친다. */

const RD_FOLD = 560;  // 이보다 긴 이야기는 접는다 (px)
const RD_KEEP = 470;  // 접었을 때 보이는 높이
const RD_ICON = {
  done: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  trip: '<path d="M4 11.5L20 5l-5.5 15-3-6z"/><path d="M11.5 14l4-4.5"/>',
  heart: '<path d="M12 19s-7-4.3-7-9.2a3.8 3.8 0 0 1 7-2.1 3.8 3.8 0 0 1 7 2.1C19 14.7 12 19 12 19z"/>',
  mind: '<path d="M5 6.5h14v10h-7l-4 3v-3H5z"/>',
  habit: '<path d="M5 19V9M12 19V5M19 19v-7"/>',
  money: '<rect x="4" y="6.5" width="16" height="12" rx="3"/><path d="M15.5 12.5h1"/>',
  look: '<circle cx="12" cy="12" r="7.5"/><path d="M12 8v4.3l2.8 1.7"/>',
  star: '<path d="M12 5l2 4.5 5 .5-3.8 3.3 1.2 4.9-4.4-2.6-4.4 2.6 1.2-4.9L5 10l5-.5z"/>',
  flag: '<path d="M6 20V5h11l-2 3.8 2 3.7H6"/>',
  text: '<path d="M6 7h12M6 12h12M6 17h7"/>',
};
/* 이야기 제목 → [아이콘, 차례에 쓰는 이름]. 위에서부터 먼저 맞는 것 */
const RD_KINDS = [
  [/해 볼 것/, 'flag', '해 볼 것'], [/해낸 것/, 'done', '해낸 것'], [/여행/, 'trip', '여행'], [/일정/, 'cal', '일정'],
  [/가계부/, 'money', '가계부'], [/건강/, 'heart', '건강'], [/마음/, 'mind', '마음'], [/습관/, 'habit', '습관'], [/리듬/, 'habit', '리듬'],
  [/강점/, 'star', '강점'], [/흐름/, 'look', '흐름'], [/돌아보기/, 'look', '돌아보기'], [/알게 된/, 'text', '알게 된 것'],
];

/* ───────── 글 읽기 ───────── */
const rdInline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(\S(?:.*?\S)?)\*/g, '<em>$1</em>').replace(/`([^`]+)`/g, '$1').replace(/\n/g, '<br>');
const rdPlain = (t) => t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(\S(?:.*?\S)?)\*/g, '$1').replace(/`([^`]+)`/g, '$1');
const RD_ITEM = /^(\s*)([-*•+]|\d+[.)])\s+(.*)$/;
const rdIndent = (s) => s.match(/^\s*/)[0].length;

/* 줄 → 덩이: { k: 'p' | 'h' | 'q', t } · { k: 't', r: 칸들 } · { k: 'ul' | 'ol', from, items: [{ t, kids: 덩이들 }] } */
function rdBlocks(L) {
  const out = [];
  let i = 0;
  while (i < L.length) {
    const s = L[i];
    let x;
    if (!s.trim() || /^\s*([-*_])\1{2,}\s*$/.test(s) || /^\s*```/.test(s)) { i++; continue; }
    if (/^\s*\|/.test(s)) {
      const r = [];
      for (let n = 0; i < L.length && /^\s*\|/.test(L[i]); i++, n++) {
        if (n === 1 && /^[\s|:-]+$/.test(L[i]) && L[i].includes('-')) continue; // 제목 줄 아래 선
        r.push(L[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      }
      out.push({ k: 't', r });
    } else if (/^\s*>/.test(s)) {
      const q = [];
      for (; i < L.length && /^\s*>/.test(L[i]); i++) q.push(L[i].replace(/^\s*>\s?/, ''));
      out.push({ k: 'q', t: q.join('\n').trim() });
    } else if ((x = s.match(RD_ITEM))) {
      const base = x[1].length, ord = /\d/.test(x[2]);
      const items = [];
      for (; i < L.length; i++) {
        if (!L[i].trim()) {
          // 빈 줄 뒤에도 같은 목록이 이어지면 계속
          let j = i;
          while (j < L.length && !L[j].trim()) j++;
          const y = j < L.length && L[j].match(RD_ITEM);
          if (j < L.length && (rdIndent(L[j]) > base || (y && y[1].length === base && /\d/.test(y[2]) === ord))) { items[items.length - 1].L.push(''); i = j - 1; continue; }
          break;
        }
        const y = L[i].match(RD_ITEM);
        if (rdIndent(L[i]) > base) items[items.length - 1].L.push(L[i]);
        else if (y && y[1].length === base && /\d/.test(y[2]) === ord) items.push({ t: y[3], L: [] });
        else break;
      }
      out.push({ k: ord ? 'ol' : 'ul', from: parseInt(x[2], 10) || 1, items: items.map((y) => ({ t: y.t, kids: rdBlocks(y.L) })) });
    } else {
      if ((x = s.match(/^\s*#{1,6}\s+(.*)$/)) || (x = s.match(/^\s*\*\*([^*]+)\*\*\s*$/))) out.push({ k: 'h', t: x[1] });
      else out.push({ k: 'p', t: s.trim() });
      i++;
    }
  }
  return out;
}

/* 파일 → { title, lead: 표지의 큰 글씨, rest: [이어지는 글], note: [첫머리 안내], num: 숫자로, ch: [{ h: 제목, b: 덩이들 }], min: 읽는 시간 } */
let rdMemo = { t: null, d: null };
function rdParse(src) {
  if (rdMemo.t === src) return rdMemo.d;
  const d = { title: '', lead: '', rest: [], note: [], num: null, ch: [], min: Math.max(1, Math.round(src.replace(/[#*|>\-\s]/g, '').length / 500)) };
  const intro = [];
  let c = null;
  for (const s of src.replace(/\r/g, '').split('\n')) {
    const x = s.match(/^(#{1,2})\s+(.*)$/);
    if (x && x[1] === '#' && !d.title && !c) d.title = rdPlain(x[2].trim());
    else if (x) d.ch.push(c = { h: rdPlain(x[2].trim()), L: [] });
    else (c ? c.L : intro).push(s);
  }
  d.ch = d.ch.map((y) => ({ h: y.h, b: rdBlocks(y.L) }));
  // 첫머리 글: 짧은 안내면 맨 아래에 작게, 길거나 표 · 목록이 있으면 이야기 하나로
  const ib = rdBlocks(intro);
  if (ib.length) {
    if (d.ch.length && ib.every((y) => y.k === 'p') && ib.reduce((a, y) => a + y.t.length, 0) <= 400) d.note = ib.map((y) => y.t);
    else d.ch.unshift({ h: d.ch.length ? '들어가며' : '내용', b: ib });
  }
  const one = d.ch.find((y) => /^한 줄/.test(y.h));
  if (one) {
    const ps = one.b.filter((y) => y.k === 'p').map((y) => rdPlain(y.t));
    const x = (ps[0] || '').match(/^(.+?[.!?])\s+(.+)$/);
    d.lead = x ? x[1] : ps[0] || '';
    d.rest = [...(x ? [x[2]] : []), ...ps.slice(1)];
    one.b = one.b.filter((y) => y.k !== 'p');
  }
  const num = d.ch.find((y) => /^숫자로/.test(y.h) && y.b.length === 1 && y.b[0].k === 't');
  if (num) d.num = num.b[0].r;
  d.ch = d.ch.filter((y) => y !== num && (y !== one || y.b.length));
  if (!d.lead) { d.lead = d.title || '채팅에서 함께 쓴 리포트'; d.title = ''; }
  rdMemo = { t: src, d };
  return d;
}

/* 이야기의 아이콘과 차례 이름 */
function rdKind(c) {
  const k = RD_KINDS.find(([re]) => re.test(c.h));
  if (k) return [k[1], k[2]];
  const s = c.h.replace(/\(.*?\)|\s*—.*$/g, '').replace(/^\d{4}년(의|에)?\s+|^\d+월(의|에)?\s+/, '').replace(/의?\s*\d{4}년?$/, '').trim() || c.h;
  const cat = /고양이|강아지/.test(c.h) || /동물병원|항암제|구토/.test(JSON.stringify(c.b));
  return [cat ? 'paw' : 'text', s.length > 10 ? `${s.slice(0, 9)}…` : s];
}

/* 채팅 리포트의 '해 볼 것' 목록 (앱 리포트가 부른다). 없으면 [] */
function rdGoals(id) {
  const doc = rnoteOf(id).doc;
  if (!doc) return [];
  const c = rdParse(doc.t).ch.find((x) => /해 볼 것/.test(x.h));
  const l = c && c.b.find((x) => x.items);
  return l ? l.items.slice(0, 5).map((x) => x.t) : [];
}

/* ───────── 그리기 ───────── */
/* '301.3만 (연차수당 포함)' → ['301.3만', '연차수당 포함'] · '−2.6만 → 비상금에서 …' → ['−2.6만', '→ 비상금에서 …'] */
function rdCut(t) {
  const p = rdPlain(t);
  const x = p.match(/^([^(→]{1,16}?)\s*(?:\((.+)\)|(→\s*[^\d\s].*))$/);
  return x ? [x[1].trim(), x[2] || x[3].replace(/\s*\((.+)\)$/, ' · $1')] : [p, ''];
}
const rdSmall = (t) => (t ? `<small>${esc(t)}</small>` : '');
const rdNumeric = (t) => /^[+−-]?\d/.test(rdPlain(t));

function rdTiles(rows) {
  return `<div class="rd-tiles">${rows.map(([l, v]) => {
    const x = rdPlain(v).match(/^(.+?)(?:\s*\((.+)\)|,\s+(.+))?$/);
    const [name, sub] = rdCut(l);
    return `<div><span>${esc(name)}</span><b${x[1].length > 8 ? ' class="rd-long"' : ''}>${esc(x[1])}</b>${rdSmall([sub, x[2] || x[3]].filter(Boolean).join(' · '))}</div>`;
  }).join('')}</div>`;
}

/* 표: 숫자 한 줄은 막대, 이름과 숫자는 큰 숫자 칸, 이름과 글은 두 칸 목록, 글이 긴 표는 카드, 나머지는 비교표 (그 달 칸에 색) */
function rdTable(r, hot) {
  const n = Math.max(...r.map((x) => x.length));
  const [H, ...rows] = r.map((x) => [...x, ...Array(n - x.length).fill('')]);
  if (!rows.length) return `<p>${H.map(rdInline).join(' · ')}</p>`;
  const noHead = H.every((c) => !c);
  if (rows.length === 1 && n > 2 && !noHead && rows[0].every((c) => /^\d{1,5}$/.test(c))) {
    const mx = Math.max(1, ...rows[0].map(Number));
    return `<div class="rd-bars">${H.map((h, k) => `<div><span>${rdInline(h)}</span><span class="rd-bar"><i style="width:${Math.round((rows[0][k] / mx) * 100)}%"></i></span><b>${rows[0][k]}</b></div>`).join('')}</div>`;
  }
  if (n === 2 && noHead) {
    if (rows.every((x) => rdNumeric(x[1]) && rdPlain(x[1]).replace(/\s*\(.*|,\s.*/, '').length <= 14)) return rdTiles(rows);
    return `<dl class="rd-kv">${rows.map((x) => `<div><dt>${rdInline(x[0])}</dt><dd>${rdInline(x[1])}</dd></div>`).join('')}</dl>`;
  }
  const cells = rows.flatMap((x) => x.slice(1));
  if (cells.reduce((a, c) => a + rdCut(c)[0].length, 0) / cells.length > 12 || n > 6) {
    const line = (x, k) => (x[k] ? `<dt>${rdInline(H[k])}</dt><dd>${rdInline(x[k])}</dd>` : '');
    return `<div class="rd-cards">${rows.map((x) => `<dl>${x.map((_, k) => (k || H[0] ? line(x, k) : `<dd class="rd-ct">${rdInline(x[0])}</dd>`)).join('')}</dl>`).join('')}</div>`;
  }
  const on = hot ? H.findIndex((h, k) => k && rdPlain(h).startsWith(hot)) : -1;
  const cell = (c, k, tag) => { const [a, s] = rdCut(c); return `<${tag}${k === on ? ' class="on"' : ''}${tag === 'th' ? ` scope="${k ? 'col' : 'row'}"` : ''}>${esc(a)}${rdSmall(s)}</${tag}>`; };
  return `<table class="rd-tb"><thead><tr>${H.map((h, k) => (k || h ? cell(h, k, 'th') : '<td></td>')).join('')}</tr></thead>
    <tbody>${rows.map((x) => `<tr>${x.map((c, k) => cell(c, k, k ? 'td' : 'th')).join('')}</tr>`).join('')}</tbody></table>`;
}

const rdQuote = (t) => t.replace(/^["“]([^"“”]*)["”]$/, '$1');
function rdHtml(b, hot) {
  return b.map((x) => {
    if (x.k === 'h') return `<h3>${rdInline(x.t)}</h3>`;
    if (x.k === 'q') return `<blockquote>${rdInline(rdQuote(x.t))}</blockquote>`;
    if (x.k === 't') return rdTable(x.r, hot);
    if (x.k === 'p') return `<p>${rdInline(x.t)}</p>`;
    return `<${x.k} class="rd-${x.k}"${x.k === 'ol' ? ` style="counter-reset:n ${x.from - 1}"` : ''}>${x.items.map((y) => `<li>${rdInline(y.t)}${rdHtml(y.kids, hot)}</li>`).join('')}</${x.k}>`;
  }).join('');
}

/* 해낸 것: 날짜나 횟수를 앞에 세운다. 앞에 세운 날짜만 글에서 덜어 낸다 */
const RD_DATE = /\d{1,2}\/\d{1,2}/;
function rdWhen(head, t) {
  const d = head.match(/^\d{1,2}\/\d{1,2}(?=\s)/);
  if (d) return d[0];
  const x = head.match(/\d+(?:번|개|편)/) || t.match(/→\s*(\d{1,2}\/\d{1,2})/) || t.match(RD_DATE);
  return x ? x[1] || x[0] : '';
}
const rdLines = (kids) => kids.flatMap((x) => (x.items ? x.items.flatMap((y) => [rdInline(y.t), ...rdLines(y.kids)])
  : x.k === 't' ? x.r.map((c) => c.map(rdInline).join(' · ')) : [x.k === 'q' ? `<em>“${rdInline(rdQuote(x.t))}”</em>` : rdInline(x.t)]));
function rdDone(items) {
  const list = items.map((y) => {
    const t = y.t.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '');
    const x = t.match(/^\*\*(.+?)\*\*(?=$|[\s:.,(—–])[:.]?\s*(.*)$/); // 굵은 글씨로 시작할 때만 제목과 설명으로 나눈다
    const head = x ? x[1] : t;
    const when = rdWhen(head, t);
    const title = (x ? head : t).replace(/[:.]$/, '');
    const rest = (x ? x[2] : '').replace(/^\((\d{1,2}\/\d{1,2})\)(?=$|[\s.,])[.,]?\s*/, (a, k) => (k === when ? '' : a)).replace(/^\(([^()]+)\)(?=$|[\s.])\.?\s*(.*)$/, (_, a, b) => [a, b].filter(Boolean).join(' · '));
    return { when, title: title.startsWith(`${when} `) ? title.slice(when.length + 1) : title, lines: [...(rest ? [rdInline(rest)] : []), ...rdLines(y.kids)] };
  });
  if (list.filter((y) => y.when).length * 2 < list.length) return '';
  return `<ul class="rd-hi">${list.map((y) => `<li><span class="rd-when">${y.when ? esc(y.when) : '·'}</span><div><p>${rdInline(y.title)}</p>${y.lines.map((l) => `<small>${l}</small>`).join('')}</div></li>`).join('')}</ul>`;
}

function rdSection(c, hot) {
  const [icon] = rdKind(c);
  const x = c.h.match(/^(.+?)\s*(?:\((.+)\)|—\s*(.+))$/);
  const body = /해낸 것/.test(c.h) ? c.b.map((y) => (y.k === 'ul' && rdDone(y.items)) || rdHtml([y], hot)).join('') : rdHtml(c.b, hot);
  return `<section class="rd-ch"><h2 class="rd-h"><span class="rd-ic${icon === 'paw' ? ' rd-paw' : ''}">${icon === 'paw' ? PAW_SVG : `<svg viewBox="0 0 24 24" aria-hidden="true">${RD_ICON[icon]}</svg>`}</span>
    <span>${esc(x ? x[1] : c.h)}${x ? rdSmall(x[2] || x[3]) : ''}</span></h2><div class="rd-b">${body}</div></section>`;
}

const rdLead = (t) => `<span class="rd-line${t.length > 60 ? ' rd-long' : ''}">${esc(t)}</span>`;

/* 앱 리포트 맨 위의 표지 카드 */
function docCover(id) {
  const doc = rnoteOf(id).doc;
  if (!doc) return '';
  const d = rdParse(doc.t);
  return `<button type="button" class="rd-cover rd-entry" data-doc="read"><span class="rd-eye">채팅에서 함께 쓴 리포트</span>${rdLead(d.lead)}
    <span class="rd-meta"><span>이야기 ${d.ch.length}개 · 약 ${d.min}분</span><b>읽기 ›</b></span></button>`;
}

/* ───────── 읽기 화면 ───────── */
let rdShown = '';         // 지금 보여 주는 읽기 화면의 리포트 id ('' = 앱 리포트)
let rdPin = -1;           // 차례를 눌러 옮긴 자리 (그 자리에서는 누른 이름을 그대로 켜 둔다)
const rdOpen = new Set(); // '이어서 읽기'로 펼친 이야기 (그 화면에 있는 동안)

function renderReader(id) {
  const el = $('report');
  const doc = rnoteOf(id).doc;
  const d = rdParse(doc.t);
  if (rdShown !== id) rdOpen.clear();
  const hot = isYear(id) ? '' : `${+id.slice(5)}월`;
  const label = isYear(id) ? `${id}년` : `${id.slice(0, 4)}년 ${+id.slice(5)}월`;
  el.innerHTML = `
    <section class="rd-cover"><span class="rd-eye">${label} · 채팅에서 함께 쓴 리포트</span>${rdLead(d.lead)}
      ${d.rest.map((t) => `<span class="rd-rest">${esc(t)}</span>`).join('')}
      <span class="rd-meta"><span>이야기 ${d.ch.length}개 · 읽는 데 약 ${d.min}분</span></span></section>
    ${d.num ? `<section class="rd-ch rd-num">${rdTable(d.num, hot)}</section>` : ''}
    ${d.ch.length > 2 ? `<nav class="rd-nav" aria-label="차례">${d.ch.map((c, k) => `<button type="button" data-ch="${k}">${esc(rdKind(c)[1])}</button>`).join('')}</nav>` : ''}
    ${d.ch.map((c) => rdSection(c, hot)).join('')}
    <div class="rd-foot">${[d.title, ...d.note].filter(Boolean).map((t) => `<p>${rdInline(t)}</p>`).join('')}<p>${esc(doc.n)}</p>
      <div class="rd-act"><button type="button" data-doc="pick">다른 파일로 바꾸기</button><button type="button" data-doc="del">빼기</button></div></div>
    <input type="file" id="r-doc-file" hidden>`;
  rdFold();
  if (rdShown !== id) el.scrollTop = 0;
  rdShown = id;
  rdMark();
  const has = (re, t) => (d.ch.some((c) => re.test(c.h)) ? t : '');
  lastReport = { text: () => doc.t, private: [has(/마음|일기/, '일기 글'), has(/건강/, '건강 기록'), has(/가계부/, '가계부 금액')].filter(Boolean).join(' · ') };
}

/* 긴 이야기는 앞부분만: 문단 · 목록 한 줄 사이에서 접는다 (글이 가운데서 잘리지 않게). '해 볼 것' 번호 목록은 접지 않는다 */
function rdFold() {
  [...$('report').querySelectorAll('.rd-b')].forEach((b, n) => {
    if (rdOpen.has(n) || b.offsetHeight <= RD_FOLD || b.querySelector(':scope > .rd-ol')) return;
    const top = b.getBoundingClientRect().top;
    const units = [...b.children].flatMap((x) => (x.matches('.rd-ul, .rd-hi') ? [...x.children] : [x]));
    let at = units.findIndex((x, k) => k && x.getBoundingClientRect().bottom - top > RD_KEEP);
    if (at > 1 && units[at - 1].tagName === 'H3') at--; // 작은 제목만 남지 않게
    if (at < 1 || b.offsetHeight - (units[at - 1].getBoundingClientRect().bottom - top) < 90) return;
    units.slice(at).forEach((x) => x.classList.add('rd-cut'));
    for (const x of b.querySelectorAll(':scope > .rd-ul, :scope > .rd-hi')) if (x.firstElementChild.classList.contains('rd-cut')) x.classList.add('rd-cut');
    b.insertAdjacentHTML('afterend', `<button type="button" class="rd-more" data-more="${n}">이어서 읽기</button>`);
  });
}

/* 차례: 지금 읽는 이야기를 켠다 */
function rdMark(k) {
  const el = $('report');
  const nav = el.querySelector('.rd-nav');
  if (!nav) return;
  if (k === undefined) {
    const line = nav.getBoundingClientRect().bottom + 24;
    const tops = [...el.querySelectorAll('.rd-ch:not(.rd-num)')].map((x) => x.getBoundingClientRect().top);
    k = el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2 ? tops.length - 1 : Math.max(0, tops.filter((t) => t <= line).length - 1);
  }
  const on = nav.children[k];
  if (on.classList.contains('on')) return;
  for (const b of nav.children) { b.classList.toggle('on', b === on); b.setAttribute('aria-current', b === on ? 'true' : 'false'); }
  nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
}
$('report').addEventListener('scroll', () => {
  const at = $('report').scrollTop;
  if (!rdShown || at === rdPin) return;
  rdPin = -1;
  rdMark();
}, { passive: true });
$('report').addEventListener('click', (e) => {
  const ch = e.target.closest('[data-ch]');
  if (ch) {
    $('report').querySelectorAll('.rd-ch:not(.rd-num)')[+ch.dataset.ch].scrollIntoView();
    rdPin = $('report').scrollTop;
    rdMark(+ch.dataset.ch);
    return;
  }
  const more = e.target.closest('[data-more]');
  if (!more) return;
  rdOpen.add(+more.dataset.more);
  for (const x of more.previousElementSibling.querySelectorAll('.rd-cut')) x.classList.remove('rd-cut');
  more.remove();
});
