/* 传到小家聊天室（chat321.js）—— 把自评报告与录音，直接送进「空中团契／教会生活／互动圣经」里已加入的小家聊天室。
   这些 App 与讲义在同一个网域，所以可以读到它们存在这支手机的小家清单与装置代号，用「你自己」的身分送出（回到那个 App 就是你说的话）。
   后端沿用 church-chat.spch321.workers.dev：文字 /send、语音 kind:'voice'（单档上限 5MB）。ES2017。 */
(function(){
  'use strict';
  const CHAT = 'https://church-chat.spch321.workers.dev';
  const APPS = [
    { p:'fl321_', zh:'空中团契', url:'/321fellowship/', hash:'#/xjchat' },
    { p:'cl321_', zh:'教会生活', url:'/321churchlife/', hash:'' },
    { p:'ib_',    zh:'互动圣经', url:'/bible/', hash:'#/xjchat' }
  ];
  const lg = k => { try { return localStorage.getItem(k); } catch(e){ return null; } };
  const ls = (k, v) => { try { localStorage.setItem(k, v); } catch(e){} };
  const lj = (k, d) => { try { const v = JSON.parse(lg(k) || 'null'); return v == null ? d : v; } catch(e){ return d; } };
  const trim = s => String(s == null ? '' : s).trim();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function appDev(p){ let d = lg(p + 'xjdev'); if (!d){ d = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); ls(p + 'xjdev', d); } return d; }

  /* 这支手机上所有可以送讯息的聊天室 */
  function targets(){
    const out = [], seen = {};
    for (const A of APPS){
      const gl = lj(A.p + 'xjs', []) || [];
      let nk = '';
      if (A.p === 'cl321_'){
        const cs = lj('cl321', {}) || {}; nk = trim(cs.name || '');
        if (cs.ch && cs.ch.code && cs.ch.dev && !seen[cs.ch.code]){
          seen[cs.ch.code] = 1;
          out.push({ code:cs.ch.code, name:cs.ch.name || cs.ch.code, icon:'⛪', dev:cs.ch.dev, nick:nk, app:A.zh, A:A });
        }
      }
      if (A.p === 'ib_') nk = trim((lj('ib_user', {}) || {}).nick || '');
      nk = trim(lg(A.p + 'xjnick') || '') || nk;
      for (const g of gl){
        if (!g || !g.code || seen[g.code]) continue; seen[g.code] = 1;
        out.push({ code:g.code, name:g.name || g.code, icon:'🏡', dev:appDev(A.p), nick:nk, app:A.zh, A:A });
      }
      if (A.p === 'ib_'){
        for (const t of ((lj('ib_user', {}) || {}).teams || [])){
          const c = 'TM' + t.code; if (!t.code || seen[c]) continue; seen[c] = 1;
          out.push({ code:c, name:t.name || t.code, icon:'👥', dev:appDev(A.p), nick:nk, app:A.zh, A:A, hash:'#/team' });
        }
      }
    }
    return out;
  }
  function post(code, body, tmo){
    return new Promise(res => {
      let x; try { x = new XMLHttpRequest(); x.open('POST', CHAT + '/c/' + code + '/send', true); } catch(e){ res({ e:'net' }); return; }
      x.timeout = tmo || 20000; x.setRequestHeader('Content-Type', 'application/json');
      x.onreadystatechange = () => { if (x.readyState !== 4) return;
        let j = null; try { j = JSON.parse(x.responseText); } catch(e){}
        res(j && j.ok ? { ok:1 } : { e:(j && j.err) ? j.err : (x.status ? 'http' + x.status : 'net') }); };
      x.ontimeout = () => res({ e:'net' });
      try { x.send(JSON.stringify(body)); } catch(e){ res({ e:'net' }); }
    });
  }
  async function send(code, body, tmo){
    let r;
    for (let i = 0; i < 4; i++){
      r = await post(code, body, tmo);
      if (r.ok) return r;
      if (r.e === 'slow' || r.e === 'http429'){ await sleep(1700); continue; }
      if (r.e === 'net' && i < 1){ await sleep(1200); continue; }
      break;
    }
    return r;
  }
  function errTxt(e){
    const M = { nochurch:'找不到这个小家，请到该 App 确认', notfound:'找不到这个小家，请到该 App 确认', slow:'送太快了，请稍后再试', full:'今天这个聊天室的讯息太多了，明天再传',
      attfull:'今天这个聊天室传的档案太多了，明天再传', toobig:'录音档太大（上限 5MB）', http413:'录音档太大（上限 5MB）', mime:'这种录音格式聊天室不支援', dev:'装置资料不完整，请重新打开 App' };
    return M[e] || ('连不上聊天室，请稍后再试' + (e ? '（' + e + '）' : ''));
  }
  /* 长报告切成每则 ≤560 字，依换行切 */
  function chunks(text){
    const out = []; let cur = '';
    for (let line of String(text).split('\n')){
      while (line.length > 560){ if (cur){ out.push(cur); cur = ''; } out.push(line.slice(0, 560)); line = line.slice(560); }
      if ((cur + '\n' + line).length > 560 && cur){ out.push(cur); cur = line; } else cur = cur ? cur + '\n' + line : line;
    }
    if (cur.trim()) out.push(cur);
    return out;
  }
  const readUrl = blob => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(blob); });

  let ST = null;
  function css(){
    if (document.getElementById('ch321-css')) return;
    const s = document.createElement('style'); s.id = 'ch321-css';
    s.textContent = `#ch321{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}
#ch321 .chbox{background:var(--paper,#fff);color:var(--ink,#222);width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 16px calc(22px + env(safe-area-inset-bottom));box-sizing:border-box;font-size:18px;line-height:1.6}
#ch321 h3{margin:0 0 6px;font-size:21px}#ch321 .chsm{font-size:16px;color:var(--dusk,#666)}
#ch321 .chtg{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:13px 12px;margin:8px 0;border:1px solid var(--line,#ddd);border-radius:12px;background:var(--card,#fff);font:inherit;color:inherit}
#ch321 .chtg small{display:block;color:var(--dusk,#777);font-size:14px}#ch321 .chtg[disabled]{opacity:.5}
#ch321 input[type=text]{width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--line,#ccc);border-radius:10px;font:inherit;margin:6px 0;background:var(--paper,#fff);color:var(--ink,#222)}
#ch321 label.chck{display:flex;gap:8px;align-items:center;margin:8px 0}#ch321 label.chck input{width:22px;height:22px}
#ch321 .chbt{padding:11px 16px;border-radius:12px;border:1px solid var(--line,#ccc);background:var(--card,#fff);font:inherit;color:inherit;margin:6px 8px 0 0}
#ch321 .chbt.pri{background:var(--pine,#2b4c41);color:#fff;border-color:transparent}`;
    document.head.appendChild(s);
  }
  function close(){ const e = document.getElementById('ch321'); if (e) e.remove(); ST = null; }
  function paint(){
    if (!ST) return;
    let el = document.getElementById('ch321');
    if (!el){ el = document.createElement('div'); el.id = 'ch321'; document.body.appendChild(el); el.addEventListener('click', ev => { if (ev.target === el && !ST.busy) close(); }); }
    const L = ST.list, o = ST.opt, nv = (document.getElementById('ch321nk') || {}).value;
    if (nv != null) ST.nick = nv;
    let h = '<div class="chbox"><h3>💬 传到小家聊天室</h3>';
    if (ST.done){
      h += `<p>✅ 已传到「${esc(ST.done.name)}」${ST.nv ? '（文字报告＋' + ST.nv + ' 段录音）' : '（文字报告）'}</p>
        <button class="chbt pri" id="ch321go">前往聊天室</button><button class="chbt" id="ch321x">好</button>`;
    } else if (!L.length){
      h += `<p>这支手机上还没有加入任何小家聊天室。请先到「国度321空中团契」App 的「小家」建立或加入学神院的小家（输入小家代码），再回来传。</p>
        <a class="chbt pri" style="display:inline-block;text-decoration:none" href="/321fellowship/#/xj" target="_blank">前往空中团契小家</a><button class="chbt" id="ch321x">取消</button>`;
    } else {
      h += `<p class="chsm">选一个聊天室，文字报告${o.voices.length ? '和录音' : ''}会用你自己的名字送进去。</p>
        <input type="text" id="ch321nk" maxlength="20" placeholder="你的称呼（家人会看到）" value="${esc(ST.nick || '')}" ${ST.busy ? 'disabled' : ''}>`;
      if (o.voices.length) h += `<label class="chck"><input type="checkbox" id="ch321v" ${ST.wantV ? 'checked' : ''} ${ST.busy ? 'disabled' : ''}> 一起传录音（${o.voices.length} 段）</label>`;
      for (let i = 0; i < L.length; i++) h += `<button class="chtg" data-i="${i}" ${ST.busy ? 'disabled' : ''}><span style="font-size:26px">${L[i].icon}</span><span><b>${esc(L[i].name)}</b><small>${esc(L[i].app)}${ST.busy === i + 1 ? ' · 传送中…' : ''}</small></span></button>`;
      if (ST.msg) h += `<p style="color:#b3402f;margin:8px 0">${esc(ST.msg)}</p>`;
      h += `<button class="chbt" id="ch321x" ${ST.busy ? 'disabled' : ''}>取消</button>`;
    }
    el.innerHTML = h + '</div>';
    const q = id => document.getElementById(id);
    if (q('ch321x')) q('ch321x').onclick = close;
    if (q('ch321go')) q('ch321go').onclick = () => { const t = ST.done; if (t.A.p !== 'cl321_') ls(t.A.p + 'xjcur', t.code); window.open(t.A.url + (t.hash || t.A.hash), '_blank'); };
    if (q('ch321v')) q('ch321v').onchange = e => { ST.wantV = e.target.checked; };
    el.querySelectorAll('.chtg').forEach(b => { b.onclick = () => go(+b.getAttribute('data-i')); });
  }
  async function go(i){
    if (ST.busy) return;
    const tg = ST.list[i], o = ST.opt, nkEl = document.getElementById('ch321nk');
    if (nkEl) ST.nick = nkEl.value;
    const nk = trim(ST.nick) || tg.nick;
    if (!nk){ ST.msg = '请先填你的称呼'; paint(); return; }
    ST.msg = ''; ST.busy = i + 1; paint();
    let nv = 0;
    try {
      for (const t of chunks(o.text)){
        const r = await send(tg.code, { text:t, dev:tg.dev, nick:nk, re:0, after:0 });
        if (!r.ok){ ST.msg = errTxt(r.e); ST.busy = 0; paint(); return; }
        await sleep(500);
      }
      if (ST.wantV) for (const v of o.voices){
        const ty0 = String(v.type || v.blob.type || 'audio/webm').split(';')[0], d = await readUrl(new Blob([v.blob], { type:ty0 }));
        if (!d){ ST.msg = '「' + v.label + '」的录音读不出来'; ST.busy = 0; paint(); return; }
        if (v.blob.size > 5 * 1048576){ ST.msg = '「' + v.label + '」的录音超过 5MB'; ST.busy = 0; paint(); return; }
        let r = await send(tg.code, { text:'🎙 ' + o.label + '｜' + v.label, dev:tg.dev, nick:nk, re:0, after:0 });
        if (r.ok){ await sleep(500);
          const type = ty0;
          r = await send(tg.code, { kind:'voice', data:d, mime:type, name:'voice.' + (/mp4|aac|m4a/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : 'webm'), dur:v.dur || 0, text:'', dev:tg.dev, nick:nk, re:0, after:0 }, 120000); }
        if (!r.ok){ ST.msg = errTxt(r.e) + (nv ? '（已传出 ' + nv + ' 段）' : ''); ST.busy = 0; paint(); return; }
        nv++; await sleep(500);
      }
    } catch(e){ ST.msg = errTxt('net'); ST.busy = 0; paint(); return; }
    if (nk !== tg.nick && tg.A.p !== 'cl321_') ls(tg.A.p + 'xjnick', nk);
    ST.busy = 0; ST.nv = ST.wantV ? nv : 0; ST.done = tg; paint();
    try { if (o.onSent) o.onSent(tg); } catch(e){}
  }
  /* opt: { label, text, voices:[{label, blob, type, dur}], nick, onSent } */
  function open(opt){
    css(); ST = { opt:Object.assign({ voices:[] }, opt), list:targets(), busy:0, msg:'', nick:trim(opt.nick || ''), wantV:true, done:null };
    paint();
  }
  window.CH321 = { open, targets, chunks };
})();
