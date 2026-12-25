/* 321新約概論講義 · 自評增補（assess321.js）
   本講義每課原本就有「自我評量」（測驗、學習自評、三則作業、完成回條）。這支檔案在原有基礎上補三樣：
   1. 作業錄音：照見／行動／領受三則作業，打字不方便的人可以用說的（音檔存在這支手機的 IndexedDB 'ntov321-rec'）。
   2. 💬 傳到小家聊天室：把完成回條與錄音，直接送進空中團契／教會生活／互動聖經裡已加入的小家聊天室（chat321.js）。
   3. 全冊結業自評（#final）：讀完新約概論後的整體回顧——測驗、三則作業（可錄音）、完成回條。
   與主程式的接合點：bindEval 結尾的 NTA.bindEval(l)、route 的 #final、首頁與課程目錄的結業卡。 */
(function(){
'use strict';
const FINAL = {"title":"全冊結業自評","intro":"讀完新約概論七十八課，這一頁幫你把二十七卷放在一起，再看一次。測驗六題，作業三則，最後產生回條，分享給小家與助教。","hint":"每一則寫短短幾句就好；打字不方便，可以按「🎙 用說的」直接錄音，再傳到小家聊天室。","hw":{"see":"讀完整本新約，我看見耶穌是怎樣的一位？我又看見自己哪裡需要改變？","rec":"神藉著這七十八課，對我說了甚麼最重要的話？","act":"接下來九十天，我要做的一件具體的事是甚麼？我要邀請哪一位「我的2」一起做？"},"quiz":[{"q":"耶穌在啟示錄末了怎樣說祂自己？","o":["我是生命的糧，我是羊的門","我是首先的，我是末後的","我是葡萄樹，你們是枝子","我是好牧人，為羊捨命"],"a":1,"e":"「我是阿拉法，我是俄梅戛；我是首先的，我是末後的；我是初，我是終。」（啟22:13）耶穌是整本新約的首，也是終。"},{"q":"約翰福音說，寫下這些事是為了甚麼？","o":["叫人信耶穌，因祂的名得生命","記錄猶太人一年當中的節期","比較四卷福音書彼此的異同","說明羅馬帝國當時的局勢"],"a":0,"e":"「叫你們信耶穌是基督，是神的兒子，並且叫你們信了他，就可以因他的名得生命。」（約20:31）"},{"q":"主應許聖靈降臨之後，門徒要在哪些地方作祂的見證？","o":["加利利、約旦河東、腓尼基、塞浦路斯","迦百農、拿撒勒、耶利哥、直到伯大尼","安提阿、以弗所、哥林多、直到羅馬","耶路撒冷、猶太全地、撒馬利亞、直到地極"],"a":3,"e":"「並要在耶路撒冷、猶太全地，和撒馬利亞，直到地極，作我的見證。」（徒1:8）"},{"q":"保羅說，我們得救是本乎甚麼？","o":["本乎行為，也因著守律法","本乎血統，也因著受割禮","本乎恩，也因著信","本乎知識，也因著得智慧"],"a":2,"e":"「你們得救是本乎恩，也因著信；這並不是出於自己，乃是神所賜的」（弗2:8）"},{"q":"雅各書說，信心若沒有行為，是怎樣的？","o":["就更堅固了","就是死的","與行為無關","已經完全了"],"a":1,"e":"「這樣，信心若沒有行為就是死的。」（雅2:17）雅各多講信心的行為，與保羅多講稱義，並不衝突。"},{"q":"啟示錄說，弟兄勝過那龍，是因甚麼？","o":["因羔羊的血，和見證的道","因自己的軍力與過人智慧","因人數眾多並且很團結","因過人的熱心與努力"],"a":0,"e":"「弟兄勝過牠，是因羔羊的血和自己所見證的道。」（啟12:11）"}]};
const REC_MAX = 180, DBN = 'ntov321-rec';
const $q = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function toast(m){ try { if (typeof window.toast === 'function'){ window.toast(m); return; } } catch(e){} try { alert(m); } catch(e){} }
function lget(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } }
function lset(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
function today(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const NAMES = { L:{ hw1:'我的照見', hw2:'我的行動', hw3:'我的領受' }, F:{ hw1:'我的看見', hw2:'我的領受', hw3:'我的行動' } };
const namesOf = id => id === 'FINAL' ? NAMES.F : NAMES.L;

/* ===== 作業錄音 ===== */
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
    return `<div class="na-recbar on"><span class="na-dot"></span><b>錄音中</b> <span class="na-t">0:00 / ${dur(REC_MAX)}</span><button class="na-btn pri" data-na="stop">■ 停止</button></div>`;
  if (rc) return `<div class="na-recbar"><audio controls preload="metadata" data-recsrc="${esc(id + '.' + k)}"></audio>
      <button class="na-btn" data-na="rec">重錄</button><button class="na-btn" data-na="del">刪除</button></div>
      <p class="mute" style="margin:2px 0 0">已錄音 ${dur(rc.dur)}（${esc(rc.at)}）</p>`;
  return `<div class="na-recbar"><button class="na-btn" data-na="rec">🎙 用說的（錄音）</button><span class="mute">打字不方便，可以直接說。</span></div>`;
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
function mime(){   /* iPhone／Safari 錄成 m4a（AAC），各家通訊軟體都能播；其他瀏覽器錄成 webm */
  const ua = navigator.userAgent, apple = /iPad|iPhone|iPod/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Android|Edg/.test(ua));
  const c = apple ? ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'] : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  try { for (const m of c) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m; } catch(e){} return '';
}
async function recStart(id, k){
  if (REC.on){ toast('已經在錄音了'); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder){ toast('這個瀏覽器不能錄音，請用 Safari 或 Chrome 開啟'); return; }
  try { if (typeof window.stopAll === 'function') window.stopAll(); } catch(e){}
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio:true }); } catch(e){ toast('沒有麥克風權限：請到手機設定允許麥克風'); return; }
  const mt = mime(); let mr;
  try { mr = mt ? new MediaRecorder(stream, { mimeType:mt }) : new MediaRecorder(stream); } catch(e){ stream.getTracks().forEach(t => t.stop()); toast('這支手機不能錄音'); return; }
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
  if (sec < 1 || !blob.size){ toast('錄音太短，請再錄一次'); paintAll(); return; }
  const key = id + '.' + k;
  try { await dbPut(key, { blob:blob, type:type, dur:sec, at:today() }); } catch(e){ toast('手機空間不足，錄音沒有存下來'); paintAll(); return; }
  if (REC.urls[key]){ try { URL.revokeObjectURL(REC.urls[key]); } catch(e){} delete REC.urls[key]; }
  metaSet(id, k, { dur:Math.round(sec), at:today(), type:type });
  paintAll(); toast('已錄好，可以按 ▶ 聽一遍');
}
async function recDel(id, k, btn){
  if (btn && !btn.__sure){ btn.__sure = 1; btn.textContent = '再按一次刪除'; setTimeout(() => { try { btn.__sure = 0; btn.textContent = '刪除'; } catch(e){} }, 3000); return; }
  const key = id + '.' + k;
  try { await dbRm(key); } catch(e){}
  metaSet(id, k, null);
  if (REC.urls[key]){ try { URL.revokeObjectURL(REC.urls[key]); } catch(e){} delete REC.urls[key]; }
  paintAll(); toast('已刪除錄音');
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
  if (!text || !String(text).trim()){ toast('請先按「產生回條」'); return; }
  if (typeof window.CH321 === 'undefined'){ toast('聊天室功能還沒載入，請重新整理後再試'); return; }
  const vs = await voices(id);
  window.CH321.open({ label:label, text:text, voices:vs, nick:nick(), onSent: () => { markShared(id); } });
}
async function shareFiles(id, label){
  const nm = namesOf(id), files = [], me = nick();
  for (const k of ['hw1', 'hw2', 'hw3']){
    if (!metaOf(id, k)) continue;
    let v = null; try { v = await dbGet(id + '.' + k); } catch(e){}
    if (!v || !v.blob){ toast('找不到「' + nm[k] + '」的錄音，請重錄'); return; }
    const ext = /mp4|aac|m4a/.test(v.type) ? 'm4a' : /ogg/.test(v.type) ? 'ogg' : 'webm';
    const fn = ('新約概論' + label + '_' + nm[k] + (me ? '_' + me : '')).replace(/[\\/:*?"<>|\s]+/g, '') + '.' + ext;
    files.push(new File([v.blob], fn, { type:v.type.split(';')[0] }));
  }
  if (!files.length){ toast('沒有錄音'); return; }
  if (navigator.canShare && navigator.canShare({ files:files })){
    try { await navigator.share({ files:files }); return; } catch(e){ if (e && e.name === 'AbortError') return; }
  }
  files.forEach(f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); });
  toast('已下載錄音檔，請傳到小家群組與助教');
}
function recLine(id){
  const nm = namesOf(id), ks = ['hw1', 'hw2', 'hw3'].filter(k => metaOf(id, k));
  return ks.length ? '🎙 錄音：' + ks.map(k => nm[k].replace(/^我的/, '')).join('／') + '（另附錄音檔）' : '';
}
function addRecLine(id, ta){
  const line = recLine(id); if (!line || !ta) return; const ls = ta.value.split('\n');
  if (ls.some(x => x.indexOf('🎙 錄音：') === 0)) return;
  let at = ls.length; for (let i = ls.length - 1; i >= 0; i--) if (ls[i].indexOf('——') === 0){ at = i; break; }
  ls.splice(at, 0, line); ta.value = ls.join('\n');
}
function syncBtns(){
  const b1 = $q('#na-sharerec'); if (b1){ const id = b1.getAttribute('data-id'); b1.style.display = recCount(id) ? '' : 'none'; }
  const b2 = $q('#na-chat'); if (b2){ const id = b2.getAttribute('data-id'), n = recCount(id); b2.textContent = '💬 傳到小家聊天室' + (n ? '（含錄音）' : ''); }
}

/* ===== 每課「自我評量」的補強（bindEval 結尾呼叫） ===== */
function bindEval(l){
  const id = l.id;
  ['hw1', 'hw2', 'hw3'].forEach(k => attach(document.getElementById(k), id, k));
  const bt = document.getElementById('rbt');
  if (bt && !document.getElementById('na-chat')){
    bt.insertAdjacentHTML('beforeend', `<button class="gold" id="na-chat" data-na="chat" data-id="${id}">💬 傳到小家聊天室</button><button id="na-sharerec" data-na="sharerec" data-id="${id}" style="display:none">🎙 分享錄音檔</button>`);
  }
  const mk = document.getElementById('rmk');
  if (mk) mk.addEventListener('click', () => addRecLine(id, document.getElementById('rcpt')));
  syncBtns();
}

/* ===== 全冊結業自評（#final） ===== */
const FQ = FINAL.quiz;
function fstate(){ const s = lget('ntov_final', null); return s && typeof s === 'object' ? s : { q:null, hw:{} }; }
function fsave(s){ lset('ntov_final', s); }
function finalTitle(){ return FINAL.title; }
function finalPage(){
  const st = fstate(), me = lget('ntov_me', {}) || {};
  let h = `<h1>${esc(FINAL.title)}</h1><p class="mute">${esc(FINAL.intro)}</p>`;
  h += `<div class="card"><b>① 測驗（${FQ.length}題）</b><div class="mute">答完按「交卷」，立刻看到對錯與說明；可重做。</div><div id="fqbox">`;
  FQ.forEach((q, i) => { h += `<div class="qz" data-q="${i}"><p><b>${i + 1}. ${esc(q.q)}</b></p>` + q.o.map((o, j) => `<label><input type="radio" name="fq${i}" value="${j}"> ${esc(o)}</label>`).join('') + `<div class="ex" style="display:none"></div></div>`; });
  h += `</div><div class="btnrow"><button class="gold" data-na="fsub">交卷</button><button data-na="fre">重做</button></div><div id="fqres" class="mute"></div></div>`;
  h += `<div class="card"><b>② 作業（寫短短幾句就好，也可以用說的）</b><p class="mute">${esc(FINAL.hint)}</p>`
    + `<p>1. 看見：${esc(FINAL.hw.see)}</p><textarea class="hw" id="fh1"></textarea>`
    + `<p>2. 領受：${esc(FINAL.hw.rec)}</p><textarea class="hw" id="fh2"></textarea>`
    + `<p>3. 行動：${esc(FINAL.hw.act)}</p><textarea class="hw" id="fh3"></textarea></div>`;
  h += `<div class="card"><b>③ 完成回條：分享給小家群組與助教</b><div class="mute">回條只有文字，不會自動上傳；按「分享」後，選你們小家的群組（LINE、微信、WhatsApp 等），或直接傳到小家聊天室。</div><p>姓名</p><input class="fld" id="fme1" placeholder="我的名字" value="${esc(me.n || '')}"><p>班別／小家</p><input class="fld" id="fme2" placeholder="例如：週三晚上小家" value="${esc(me.c || '')}">`
    + `<div class="btnrow"><button class="gold" data-na="frmk">產生回條</button></div><textarea class="rc" id="frcpt" readonly style="display:none"></textarea>`
    + `<div class="btnrow" id="frbt" style="display:none"><button class="gold" data-na="frsh">分享到群組／助教</button><button data-na="frcp">複製回條</button><button class="gold" id="na-chat" data-na="fchat" data-id="FINAL">💬 傳到小家聊天室</button><button id="na-sharerec" data-na="fsharerec" data-id="FINAL" style="display:none">🎙 分享錄音檔</button></div><div id="frmsg" class="mute"></div></div>`;
  h += `<div class="nav"><a class="big" href="#lessons">← 回課程目錄</a></div>`;
  return h;
}
function fpaint(s){
  document.querySelectorAll('#fqbox .qz').forEach((d, i) => {
    const q = FQ[i], ls = d.querySelectorAll('label'), ex = d.querySelector('.ex');
    ls.forEach((lb, j) => { lb.className = ''; const r = lb.querySelector('input'); r.disabled = !!s; if (s && j === q.a) lb.className = 'ok'; if (s && s.a[i] === j && j !== q.a) lb.className = 'bad'; });
    ex.style.display = s ? 'block' : 'none';
    ex.textContent = s ? (s.a[i] === q.a ? '✓ 答對了。' : '✗ 正確答案：' + q.o[q.a] + '。') + q.e : '';
  });
  const res = $q('#fqres'); if (res) res.textContent = s ? '得分：' + s.s + ' / ' + FQ.length + (s.s === FQ.length ? '　全對，感謝主！' : '　可以回頭再讀一遍，再重做一次。') : '';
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
  const x = ['📘 新約概論 講義｜全冊結業', '👤 ' + (me1 || '（未填姓名）') + (me2 ? '｜' + me2 : ''), '📝 結業測驗：' + (s.q ? s.q.s + ' / ' + FQ.length : '尚未作答')];
  if (hw.fh1) x.push('🔍 看見：' + hw.fh1); if (hw.fh2) x.push('🙏 領受：' + hw.fh2); if (hw.fh3) x.push('🎯 行動：' + hw.fh3);
  const rl = recLine('FINAL'); if (rl) x.push(rl);
  x.push('—— 國度321空中團契'); return x.join('\n');
}
function homeFinal(){
  const s = fstate(), done = s.q ? s.q.s + ' / ' + FQ.length : '';
  return `<div class="card nm-home" style="border-left:5px solid var(--gold)"><b>🎓 全冊結業自評</b><p class="mute" style="margin:6px 0 10px">${done ? '● 已交卷　測驗 ' + done + '。' : '讀完七十八課，做一次整體的回顧：測驗、三則作業、完成回條。'}</p><a class="big" href="#final">${done ? '再看一次結業自評' : '前往全冊結業自評'}</a></div>`;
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
    if (miss){ $q('#fqres').textContent = '還有題目沒有選，請先答完。'; return; }
    const st = fstate(); st.q = { a:a2, s:s, at:today() }; fsave(st); fpaint(st.q);
  }
  else if (a === 'fre'){ const st = fstate(); st.q = null; fsave(st); document.querySelectorAll('#fqbox input').forEach(r => { r.checked = false; r.disabled = false; }); fpaint(null); }
  else if (a === 'frmk'){ const rc = $q('#frcpt'); rc.value = freceipt(); rc.style.display = 'block'; $q('#frbt').style.display = 'flex'; $q('#frmsg').textContent = '可以先修改文字，再分享。'; syncBtns(); }
  else if (a === 'frsh' || a === 'frcp'){
    const rc = $q('#frcpt'), txt = rc.value;
    if (a === 'frsh' && navigator.share){ navigator.share({ text:txt })['catch'](function(){}); return; }
    try { navigator.clipboard.writeText(txt).then(() => { $q('#frmsg').textContent = '已複製，請貼到小家群組，也傳給助教。'; }, () => { rc.select(); $q('#frmsg').textContent = '請長按文字選取後複製。'; }); } catch(e){ rc.removeAttribute('readonly'); rc.select(); $q('#frmsg').textContent = '請長按文字選取後複製。'; }
  }
  else if (a === 'fchat') chat('FINAL', '新約概論 全冊結業', ($q('#frcpt') || {}).value);
  else if (a === 'fsharerec') shareFiles('FINAL', '全冊結業');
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
