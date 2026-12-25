/* 321新约概论讲义 · 自评增补（assess321.js）
   本讲义每课原本就有「自我评量」（测验、学习自评、三则作业、完成回条）。这支档案在原有基础上补三样：
   1. 作业录音：照见／行动／领受三则作业，打字不方便的人可以用说的（音档存在这支手机的 IndexedDB 'ntov321-rec'）。
   2. 💬 传到小家聊天室：把完成回条与录音，直接送进空中团契／教会生活／互动圣经里已加入的小家聊天室（chat321.js）。
   3. 全册结业自评（#final）：读完新约概论后的整体回顾——测验、三则作业（可录音）、完成回条。
   与主程式的接合点：bindEval 结尾的 NTA.bindEval(l)、route 的 #final、首页与课程目录的结业卡。 */
(function(){
'use strict';
const FINAL = {"title":"全册结业自评","intro":"读完新约概论七十八课，这一页帮你把二十七卷放在一起，再看一次。测验六题，作业三则，最后产生回条，分享给小家与助教。","hint":"每一则写短短几句就好；打字不方便，可以按「🎙 用说的」直接录音，再传到小家聊天室。","hw":{"see":"读完整本新约，我看见耶稣是怎样的一位？我又看见自己哪里需要改变？","rec":"神藉着这七十八课，对我说了甚么最重要的话？","act":"接下来九十天，我要做的一件具体的事是甚么？我要邀请哪一位「我的2」一起做？"},"quiz":[{"q":"耶稣在启示录末了怎样说祂自己？","o":["我是生命的粮，我是羊的门","我是首先的，我是末后的","我是葡萄树，你们是枝子","我是好牧人，为羊舍命"],"a":1,"e":"「我是阿拉法，我是俄梅戛；我是首先的，我是末后的；我是初，我是终。」（启22:13）耶稣是整本新约的首，也是终。"},{"q":"约翰福音说，写下这些事是为了甚么？","o":["叫人信耶稣，因祂的名得生命","记录犹太人一年当中的节期","比较四卷福音书彼此的异同","说明罗马帝国当时的局势"],"a":0,"e":"「叫你们信耶稣是基督，是神的儿子，并且叫你们信了他，就可以因他的名得生命。」（约20:31）"},{"q":"主应许圣灵降临之后，门徒要在哪些地方作祂的见证？","o":["加利利、约旦河东、腓尼基、塞浦路斯","迦百农、拿撒勒、耶利哥、直到伯大尼","安提阿、以弗所、哥林多、直到罗马","耶路撒冷、犹太全地、撒马利亚、直到地极"],"a":3,"e":"「并要在耶路撒冷、犹太全地，和撒马利亚，直到地极，作我的见证。」（徒1:8）"},{"q":"保罗说，我们得救是本乎甚么？","o":["本乎行为，也因着守律法","本乎血统，也因着受割礼","本乎恩，也因着信","本乎知识，也因着得智慧"],"a":2,"e":"「你们得救是本乎恩，也因着信；这并不是出于自己，乃是神所赐的」（弗2:8）"},{"q":"雅各书说，信心若没有行为，是怎样的？","o":["就更坚固了","就是死的","与行为无关","已经完全了"],"a":1,"e":"「这样，信心若没有行为就是死的。」（雅2:17）雅各多讲信心的行为，与保罗多讲称义，并不冲突。"},{"q":"启示录说，弟兄胜过那龙，是因甚么？","o":["因羔羊的血，和见证的道","因自己的军力与过人智慧","因人数众多并且很团结","因过人的热心与努力"],"a":0,"e":"「弟兄胜过牠，是因羔羊的血和自己所见证的道。」（启12:11）"}]};
const REC_MAX = 180, DBN = 'ntov321-rec';
const $q = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function toast(m){ try { if (typeof window.toast === 'function'){ window.toast(m); return; } } catch(e){} try { alert(m); } catch(e){} }
function lget(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } }
function lset(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
function today(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const NAMES = { L:{ hw1:'我的照见', hw2:'我的行动', hw3:'我的领受' }, F:{ hw1:'我的看见', hw2:'我的领受', hw3:'我的行动' } };
const namesOf = id => id === 'FINAL' ? NAMES.F : NAMES.L;

/* ===== 作业录音 ===== */
const REC = { on:false, id:'', k:'', mr:null, stream:null, chunks:[], t0:0, tick:0, urls:{} };
function metaAll(){ return lget('ntov_rec', {}) || {}; }
function metaOf(id, k){ return metaAll()[id + '.' + k] || null; }
function metaSet(id, k, v){ const m = metaAll(); if (v) m[id + '.' + k] = v; else delete m[id + '.' + k]; lset('ntov_rec', m); }
function recCount(id){ return ['hw1', 'hw2', 'hw3'].filter(k => metaOf(id, k)).length; }
function dur(s){ s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function db(){
  return new Promise((ok, no) => { try { const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('rec'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch(e){ no(e); } });
}
async function dbPut(key, val){ const d = await db(); return new Promise((ok, no) => { const tx = d.transaction('rec', 'readwrite'); tx.objectStore('rec').put(val, key); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); }); }
async function dbGet(key){ const d = await db(); return new Promise((ok, no) => { const q = d.transaction('rec').objectStore('rec').get(key); q.onsuccess = () => ok(q.result || null); q.onerror = () => no(q.error); }); }
async function dbRm(key){ const d = await db(); return new Promise((ok, no) => { const tx = d.transaction('rec', 'readwrite'); tx.objectStore('rec').delete(key); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); }); }
function rowHtml(id, k){
  const rc = metaOf(id, k);
  if (REC.on && REC.id === id && REC.k === k)
    return `<div class="na-recbar on"><span class="na-dot"></span><b>录音中</b> <span class="na-t">0:00 / ${dur(REC_MAX)}</span><button class="na-btn pri" data-na="stop">■ 停止</button></div>`;
  if (rc) return `<div class="na-recbar"><audio controls preload="metadata" data-recsrc="${esc(id + '.' + k)}"></audio>
      <button class="na-btn" data-na="rec">重录</button><button class="na-btn" data-na="del">删除</button></div>
      <p class="mute" style="margin:2px 0 0">已录音 ${dur(rc.dur)}（${esc(rc.at)}）</p>`;
  return `<div class="na-recbar"><button class="na-btn" data-na="rec">🎙 用说的（录音）</button><span class="mute">打字不方便，可以直接说。</span></div>`;
}
function paint(div){
  if (!div) return; div.innerHTML = rowHtml(div.getAttribute('data-id'), div.getAttribute('data-k'));
  div.querySelectorAll('audio[data-recsrc]').forEach(async a => {
    const key = a.getAttribute('data-recsrc');
    try { if (!REC.urls[key]){ const v = await dbGet(key); if (!v || !v.blob) return; REC.urls[key] = URL.createObjectURL(v.blob); } a.src = REC.urls[key]; } catch(e){}
  });
}
function paintAll(){ document.querySelectorAll('.na-rec').forEach(paint); syncBtns(); }
function attach(ta, id, k){
  if (!ta) return; const nx = ta.nextElementSibling; if (nx && nx.classList && nx.classList.contains('na-rec')) { paint(nx); return; }
  const d = document.createElement('div'); d.className = 'na-rec'; d.setAttribute('data-id', id); d.setAttribute('data-k', k);
  ta.parentNode.insertBefore(d, ta.nextSibling); paint(d);
}
function mime(){   /* iPhone／Safari 录成 m4a（AAC），各家通讯软体都能播；其他浏览器录成 webm */
  const ua = navigator.userAgent, apple = /iPad|iPhone|iPod/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Android|Edg/.test(ua));
  const c = apple ? ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'] : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  try { for (const m of c) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m; } catch(e){} return '';
}
async function recStart(id, k){
  if (REC.on){ toast('已经在录音了'); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder){ toast('这个浏览器不能录音，请用 Safari 或 Chrome 开启'); return; }
  try { if (typeof window.stopAll === 'function') window.stopAll(); } catch(e){}
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio:true }); } catch(e){ toast('没有麦克风权限：请到手机设定允许麦克风'); return; }
  const mt = mime(); let mr;
  try { mr = mt ? new MediaRecorder(stream, { mimeType:mt }) : new MediaRecorder(stream); } catch(e){ stream.getTracks().forEach(t => t.stop()); toast('这支手机不能录音'); return; }
  Object.assign(REC, { on:true, id:id, k:k, mr:mr, stream:stream, chunks:[], t0:Date.now() }); window.__recBusy = true;
  mr.ondataavailable = e => { if (e.data && e.data.size) REC.chunks.push(e.data); };
  mr.onstop = recDone; mr.start(1000);
  paintAll();
  REC.tick = setInterval(() => { const s = (Date.now() - REC.t0) / 1000; document.querySelectorAll('.na-recbar.on .na-t').forEach(el => { el.textContent = dur(s) + ' / ' + dur(REC_MAX); }); if (s >= REC_MAX) recStop(); }, 500);
}
function recStop(){ if (!REC.on || !REC.mr) return; try { if (REC.mr.state !== 'inactive') REC.mr.stop(); } catch(e){ recDone(); } }
async function recDone(){
  if (!REC.on) return;
  clearInterval(REC.tick); const sec = (Date.now() - REC.t0) / 1000, id = REC.id, k = REC.k, type = (REC.mr && REC.mr.mimeType) || 'audio/mp4';
  try { REC.stream.getTracks().forEach(t => t.stop()); } catch(e){}
  const blob = new Blob(REC.chunks, { type:type });
  Object.assign(REC, { on:false, mr:null, stream:null, chunks:[] }); window.__recBusy = false;
  if (sec < 1 || !blob.size){ toast('录音太短，请再录一次'); paintAll(); return; }
  const key = id + '.' + k;
  try { await dbPut(key, { blob:blob, type:type, dur:sec, at:today() }); } catch(e){ toast('手机空间不足，录音没有存下来'); paintAll(); return; }
  if (REC.urls[key]){ try { URL.revokeObjectURL(REC.urls[key]); } catch(e){} delete REC.urls[key]; }
  metaSet(id, k, { dur:Math.round(sec), at:today(), type:type });
  paintAll(); toast('已录好，可以按 ▶ 听一遍');
}
async function recDel(id, k, btn){
  if (btn && !btn.__sure){ btn.__sure = 1; btn.textContent = '再按一次删除'; setTimeout(() => { try { btn.__sure = 0; btn.textContent = '删除'; } catch(e){} }, 3000); return; }
  const key = id + '.' + k;
  try { await dbRm(key); } catch(e){}
  metaSet(id, k, null);
  if (REC.urls[key]){ try { URL.revokeObjectURL(REC.urls[key]); } catch(e){} delete REC.urls[key]; }
  paintAll(); toast('已删除录音');
}
async function voices(id){
  const out = [], nm = namesOf(id);
  for (const k of ['hw1', 'hw2', 'hw3']){
    const rc = metaOf(id, k); if (!rc) continue;
    let v = null; try { v = await dbGet(id + '.' + k); } catch(e){}
    if (v && v.blob) out.push({ label:nm[k], blob:v.blob, type:v.type, dur:rc.dur || 0 });
  }
  return out;
}
function nick(){ const m = lget('ntov_me', {}) || {}; return String(m.n || '').trim(); }
function markShared(id){ const s = lget('ntov_shared', {}) || {}; s[id] = today(); lset('ntov_shared', s); }
async function chat(id, label, text){
  if (!text || !String(text).trim()){ toast('请先按「产生回条」'); return; }
  if (typeof window.CH321 === 'undefined'){ toast('聊天室功能还没载入，请重新整理后再试'); return; }
  const vs = await voices(id);
  window.CH321.open({ label:label, text:text, voices:vs, nick:nick(), onSent: () => { markShared(id); } });
}
async function shareFiles(id, label){
  const nm = namesOf(id), files = [], me = nick();
  for (const k of ['hw1', 'hw2', 'hw3']){
    if (!metaOf(id, k)) continue;
    let v = null; try { v = await dbGet(id + '.' + k); } catch(e){}
    if (!v || !v.blob){ toast('找不到「' + nm[k] + '」的录音，请重录'); return; }
    const ext = /mp4|aac|m4a/.test(v.type) ? 'm4a' : /ogg/.test(v.type) ? 'ogg' : 'webm';
    const fn = ('新约概论' + label + '_' + nm[k] + (me ? '_' + me : '')).replace(/[\\/:*?"<>|\s]+/g, '') + '.' + ext;
    files.push(new File([v.blob], fn, { type:v.type.split(';')[0] }));
  }
  if (!files.length){ toast('没有录音'); return; }
  if (navigator.canShare && navigator.canShare({ files:files })){
    try { await navigator.share({ files:files }); return; } catch(e){ if (e && e.name === 'AbortError') return; }
  }
  files.forEach(f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); });
  toast('已下载录音档，请传到小家群组与助教');
}
function recLine(id){
  const nm = namesOf(id), ks = ['hw1', 'hw2', 'hw3'].filter(k => metaOf(id, k));
  return ks.length ? '🎙 录音：' + ks.map(k => nm[k].replace(/^我的/, '')).join('／') + '（另附录音档）' : '';
}
function addRecLine(id, ta){
  const line = recLine(id); if (!line || !ta) return; const ls = ta.value.split('\n');
  if (ls.some(x => x.indexOf('🎙 录音：') === 0)) return;
  let at = ls.length; for (let i = ls.length - 1; i >= 0; i--) if (ls[i].indexOf('——') === 0){ at = i; break; }
  ls.splice(at, 0, line); ta.value = ls.join('\n');
}
function syncBtns(){
  const b1 = $q('#na-sharerec'); if (b1){ const id = b1.getAttribute('data-id'); b1.style.display = recCount(id) ? '' : 'none'; }
  const b2 = $q('#na-chat'); if (b2){ const id = b2.getAttribute('data-id'), n = recCount(id); b2.textContent = '💬 传到小家聊天室' + (n ? '（含录音）' : ''); }
}

/* ===== 每课「自我评量」的补强（bindEval 结尾呼叫） ===== */
function bindEval(l){
  const id = l.id;
  ['hw1', 'hw2', 'hw3'].forEach(k => attach(document.getElementById(k), id, k));
  const bt = document.getElementById('rbt');
  if (bt && !document.getElementById('na-chat')){
    bt.insertAdjacentHTML('beforeend', `<button class="gold" id="na-chat" data-na="chat" data-id="${id}">💬 传到小家聊天室</button><button id="na-sharerec" data-na="sharerec" data-id="${id}" style="display:none">🎙 分享录音档</button>`);
  }
  const mk = document.getElementById('rmk');
  if (mk) mk.addEventListener('click', () => addRecLine(id, document.getElementById('rcpt')));
  syncBtns();
}

/* ===== 全册结业自评（#final） ===== */
const FQ = FINAL.quiz;
function fstate(){ const s = lget('ntov_final', null); return s && typeof s === 'object' ? s : { q:null, hw:{} }; }
function fsave(s){ lset('ntov_final', s); }
function finalTitle(){ return FINAL.title; }
function finalPage(){
  const st = fstate(), me = lget('ntov_me', {}) || {};
  let h = `<h1>${esc(FINAL.title)}</h1><p class="mute">${esc(FINAL.intro)}</p>`;
  h += `<div class="card"><b>① 测验（${FQ.length}题）</b><div class="mute">答完按「交卷」，立刻看到对错与说明；可重做。</div><div id="fqbox">`;
  FQ.forEach((q, i) => { h += `<div class="qz" data-q="${i}"><p><b>${i + 1}. ${esc(q.q)}</b></p>` + q.o.map((o, j) => `<label><input type="radio" name="fq${i}" value="${j}"> ${esc(o)}</label>`).join('') + `<div class="ex" style="display:none"></div></div>`; });
  h += `</div><div class="btnrow"><button class="gold" data-na="fsub">交卷</button><button data-na="fre">重做</button></div><div id="fqres" class="mute"></div></div>`;
  h += `<div class="card"><b>② 作业（写短短几句就好，也可以用说的）</b><p class="mute">${esc(FINAL.hint)}</p>`
    + `<p>1. 看见：${esc(FINAL.hw.see)}</p><textarea class="hw" id="fh1"></textarea>`
    + `<p>2. 领受：${esc(FINAL.hw.rec)}</p><textarea class="hw" id="fh2"></textarea>`
    + `<p>3. 行动：${esc(FINAL.hw.act)}</p><textarea class="hw" id="fh3"></textarea></div>`;
  h += `<div class="card"><b>③ 完成回条：分享给小家群组与助教</b><div class="mute">回条只有文字，不会自动上传；按「分享」后，选你们小家的群组（LINE、微信、WhatsApp 等），或直接传到小家聊天室。</div><p>姓名</p><input class="fld" id="fme1" placeholder="我的名字" value="${esc(me.n || '')}"><p>班别／小家</p><input class="fld" id="fme2" placeholder="例如：周三晚上小家" value="${esc(me.c || '')}">`
    + `<div class="btnrow"><button class="gold" data-na="frmk">产生回条</button></div><textarea class="rc" id="frcpt" readonly style="display:none"></textarea>`
    + `<div class="btnrow" id="frbt" style="display:none"><button class="gold" data-na="frsh">分享到群组／助教</button><button data-na="frcp">复制回条</button><button class="gold" id="na-chat" data-na="fchat" data-id="FINAL">💬 传到小家聊天室</button><button id="na-sharerec" data-na="fsharerec" data-id="FINAL" style="display:none">🎙 分享录音档</button></div><div id="frmsg" class="mute"></div></div>`;
  h += `<div class="nav"><a class="big" href="#lessons">← 回课程目录</a></div>`;
  return h;
}
function fpaint(s){
  document.querySelectorAll('#fqbox .qz').forEach((d, i) => {
    const q = FQ[i], ls = d.querySelectorAll('label'), ex = d.querySelector('.ex');
    ls.forEach((lb, j) => { lb.className = ''; const r = lb.querySelector('input'); r.disabled = !!s; if (s && j === q.a) lb.className = 'ok'; if (s && s.a[i] === j && j !== q.a) lb.className = 'bad'; });
    ex.style.display = s ? 'block' : 'none';
    ex.textContent = s ? (s.a[i] === q.a ? '✓ 答对了。' : '✗ 正确答案：' + q.o[q.a] + '。') + q.e : '';
  });
  const res = $q('#fqres'); if (res) res.textContent = s ? '得分：' + s.s + ' / ' + FQ.length + (s.s === FQ.length ? '　全对，感谢主！' : '　可以回头再读一遍，再重做一次。') : '';
}
function bindFinal(){
  const st = fstate(); st.hw = st.hw || {};
  if (st.q){ st.q.a.forEach((v, i) => { const r = document.querySelector('input[name=fq' + i + '][value="' + v + '"]'); if (r) r.checked = true; }); fpaint(st.q); }
  ['fh1', 'fh2', 'fh3'].forEach((id, i) => {
    const ta = document.getElementById(id); if (!ta) return; ta.value = st.hw[id] || '';
    ta.addEventListener('input', () => { const s = fstate(); s.hw = s.hw || {}; s.hw[id] = ta.value; fsave(s); });
    attach(ta, 'FINAL', 'hw' + (i + 1));
  });
  const m1 = $q('#fme1'), m2 = $q('#fme2'); const sv = () => lset('ntov_me', { n:m1.value, c:m2.value });
  if (m1) m1.addEventListener('input', sv); if (m2) m2.addEventListener('input', sv);
  syncBtns();
}
function freceipt(){
  const s = fstate(), hw = s.hw || {}, me1 = ($q('#fme1') || {}).value || '', me2 = ($q('#fme2') || {}).value || '';
  const x = ['📘 新约概论 讲义｜全册结业', '👤 ' + (me1 || '（未填姓名）') + (me2 ? '｜' + me2 : ''), '📝 结业测验：' + (s.q ? s.q.s + ' / ' + FQ.length : '尚未作答')];
  if (hw.fh1) x.push('🔍 看见：' + hw.fh1); if (hw.fh2) x.push('🙏 领受：' + hw.fh2); if (hw.fh3) x.push('🎯 行动：' + hw.fh3);
  const rl = recLine('FINAL'); if (rl) x.push(rl);
  x.push('—— 国度321空中团契'); return x.join('\n');
}
function homeFinal(){
  const s = fstate(), done = s.q ? s.q.s + ' / ' + FQ.length : '';
  return `<div class="card nm-home" style="border-left:5px solid var(--gold)"><b>🎓 全册结业自评</b><p class="mute" style="margin:6px 0 10px">${done ? '● 已交卷　测验 ' + done + '。' : '读完七十八课，做一次整体的回顾：测验、三则作业、完成回条。'}</p><a class="big" href="#final">${done ? '再看一次结业自评' : '前往全册结业自评'}</a></div>`;
}

document.addEventListener('click', ev => {
  const t = ev.target && ev.target.closest ? ev.target.closest('[data-na]') : null; if (!t) return;
  const a = t.getAttribute('data-na'), box = t.closest('.na-rec');
  if (a === 'rec' && box) recStart(box.getAttribute('data-id'), box.getAttribute('data-k'));
  else if (a === 'stop') recStop();
  else if (a === 'del' && box) recDel(box.getAttribute('data-id'), box.getAttribute('data-k'), t);
  else if (a === 'chat'){
    const l = DATA.lessons[(+(location.hash.match(/^#lesson-(\d+)$/) || [0, 0])[1]) - 1]; if (!l) return;
    chat(l.id, l.id + ' ' + l.title, ($q('#rcpt') || {}).value);
  }
  else if (a === 'sharerec'){ const l = DATA.lessons[(+(location.hash.match(/^#lesson-(\d+)$/) || [0, 0])[1]) - 1]; if (l) shareFiles(l.id, l.id); }
  else if (a === 'fsub'){
    const a2 = []; let s = 0, miss = false;
    FQ.forEach((q, i) => { const r = document.querySelector('input[name=fq' + i + ']:checked'); if (!r){ miss = true; a2.push(-1); } else { a2.push(+r.value); if (+r.value === q.a) s++; } });
    if (miss){ $q('#fqres').textContent = '还有题目没有选，请先答完。'; return; }
    const st = fstate(); st.q = { a:a2, s:s, at:today() }; fsave(st); fpaint(st.q);
  }
  else if (a === 'fre'){ const st = fstate(); st.q = null; fsave(st); document.querySelectorAll('#fqbox input').forEach(r => { r.checked = false; r.disabled = false; }); fpaint(null); }
  else if (a === 'frmk'){ const rc = $q('#frcpt'); rc.value = freceipt(); rc.style.display = 'block'; $q('#frbt').style.display = 'flex'; $q('#frmsg').textContent = '可以先修改文字，再分享。'; syncBtns(); }
  else if (a === 'frsh' || a === 'frcp'){
    const rc = $q('#frcpt'), txt = rc.value;
    if (a === 'frsh' && navigator.share){ navigator.share({ text:txt })['catch'](function(){}); return; }
    try { navigator.clipboard.writeText(txt).then(() => { $q('#frmsg').textContent = '已复制，请贴到小家群组，也传给助教。'; }, () => { rc.select(); $q('#frmsg').textContent = '请长按文字选取后复制。'; }); } catch(e){ rc.removeAttribute('readonly'); rc.select(); $q('#frmsg').textContent = '请长按文字选取后复制。'; }
  }
  else if (a === 'fchat') chat('FINAL', '新约概论 全册结业', ($q('#frcpt') || {}).value);
  else if (a === 'fsharerec') shareFiles('FINAL', '全册结业');
});
window.addEventListener('hashchange', () => { if (REC.on) recStop(); });
window.addEventListener('pagehide', () => { if (REC.on) recStop(); });

window.NTA = { bindEval, finalPage, bindFinal, finalTitle, homeFinal, rec:{ count:recCount, voices:voices } };

(function(){
  const st = document.createElement('style'); st.id = 'ntas321-css';
  st.textContent = `:root{--paper:var(--bg);--dusk:var(--mute);--pine:var(--hd);--clay:#b5472f}
.na-rec{margin:-4px 0 12px}.na-recbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.na-btn{font:inherit;font-size:.92em;padding:9px 14px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}
.na-btn.pri{background:var(--hd);color:#fff;border-color:var(--hd)}html[data-theme=dark] .na-btn.pri{background:var(--gold);color:#1a1405;border-color:var(--gold)}
.na-recbar audio{flex:1 1 200px;min-width:0;max-width:100%;height:44px}
.na-recbar.on{padding:10px 12px;border-radius:12px;border:1.5px solid var(--clay)}.na-recbar.on .na-btn{margin-left:auto}
.na-dot{width:12px;height:12px;border-radius:50%;background:var(--clay);animation:nablink 1s infinite}@keyframes nablink{50%{opacity:.25}}
#fqbox .qz label.ok{border-color:var(--a);background:color-mix(in srgb,var(--a) 14%,var(--card))}#fqbox .qz label.bad{border-color:var(--clay);background:color-mix(in srgb,var(--clay) 14%,var(--card))}`;
  document.head.appendChild(st);
})();
})();
