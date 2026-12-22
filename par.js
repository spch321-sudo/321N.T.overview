/* PAR321（新約概論版）：「本課經文」下面附上另一種譯本的同一節（29 種語言，資料讀同網域互動聖經 /bible/bible.<語言>.<分卷>.json）。
   設定存 localStorage par321（與其他 321 App 共用）。並讀文字放在 .par-tx，不是 .sent，朗讀、畫線、小智都不會碰到。 */
(function () {
  if (window.PAR321) return;
  var BK = { '創': ['Genesis', 'law'], '出': ['Exodus', 'law'], '利': ['Leviticus', 'law'], '民': ['Numbers', 'law'], '申': ['Deuteronomy', 'law'], '書': ['Joshua', 'hist'], '士': ['Judges', 'hist'], '得': ['Ruth', 'hist'], '撒上': ['1Samuel', 'hist'], '撒下': ['2Samuel', 'hist'], '王上': ['1Kings', 'hist'], '王下': ['2Kings', 'hist'], '代上': ['1Chronicles', 'hist'], '代下': ['2Chronicles', 'hist'], '拉': ['Ezra', 'hist'], '尼': ['Nehemiah', 'hist'], '斯': ['Esther', 'hist'], '伯': ['Job', 'poet'], '詩': ['Psalms', 'poet'], '箴': ['Proverbs', 'poet'], '傳': ['Ecclesiastes', 'poet'], '歌': ['SongofSolomon', 'poet'], '賽': ['Isaiah', 'proph'], '耶': ['Jeremiah', 'proph'], '哀': ['Lamentations', 'proph'], '結': ['Ezekiel', 'proph'], '但': ['Daniel', 'proph'], '何': ['Hosea', 'proph'], '珥': ['Joel', 'proph'], '摩': ['Amos', 'proph'], '俄': ['Obadiah', 'proph'], '拿': ['Jonah', 'proph'], '彌': ['Micah', 'proph'], '鴻': ['Nahum', 'proph'], '哈': ['Habakkuk', 'proph'], '番': ['Zephaniah', 'proph'], '該': ['Haggai', 'proph'], '亞': ['Zechariah', 'proph'], '瑪': ['Malachi', 'proph'],
    '太': ['Matthew', 'nt'], '可': ['Mark', 'nt'], '路': ['Luke', 'nt'], '約': ['John', 'nt'], '徒': ['Acts', 'nt'], '羅': ['Romans', 'nt'], '林前': ['1Corinthians', 'nt'], '林後': ['2Corinthians', 'nt'], '加': ['Galatians', 'nt'], '弗': ['Ephesians', 'nt'], '腓': ['Philippians', 'nt'], '西': ['Colossians', 'nt'], '帖前': ['1Thessalonians', 'nt'], '帖後': ['2Thessalonians', 'nt'], '提前': ['1Timothy', 'nt'], '提後': ['2Timothy', 'nt'], '多': ['Titus', 'nt'], '門': ['Philemon', 'nt'], '來': ['Hebrews', 'nt'], '雅': ['James', 'nt'], '彼前': ['1Peter', 'nt'], '彼後': ['2Peter', 'nt'], '約一': ['1John', 'nt'], '啟': ['Revelation', 'nt'] };
  var SC = '创出利民申书士得撒上撒下王上王下代上代下拉尼斯伯诗箴传歌赛耶哀结但何珥摩俄拿弥鸿哈番该亚玛太可路约徒罗林前林后加弗腓西帖前帖后提前提后多门来雅彼前彼后启';
  var LANGS = [['zh', '繁體中文 和合本'], ['zs', '简体中文 和合本'], ['en', 'English (WEB)'], ['ko', '한국어'], ['ja', '日本語'], ['id', 'Bahasa Indonesia'], ['ms', 'Bahasa Malaysia'], ['tl', 'Filipino'], ['ceb', 'Cebuano'], ['my', 'မြန်မာ'], ['vi', 'Tiếng Việt'], ['th', 'ภาษาไทย'], ['es', 'Español'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['ru', 'Русский'], ['uk', 'Українська'], ['el', 'Ελληνικά'], ['he', 'עברית'], ['ar', 'العربية'], ['fa', 'فارسی'], ['hi', 'हिन्दी'], ['bn', 'বাংলা'], ['ne', 'नेपाली'], ['ta', 'தமிழ்'], ['sw', 'Kiswahili'], ['am', 'አማርኛ']];
  var FILE = { ms: 'id' }, RTL = { ar: 1, he: 1, fa: 1 }, CJK = { zh: 1, zs: 1, ja: 1 };
  var ZS = (document.documentElement.getAttribute('lang') || '').toLowerCase() === 'zh-hans';
  var MAIN = ZS ? 'zs' : 'zh';
  var STR = ZS ? { btn: '并读', off: '关', pick: '选择并读译本', none: '不并读', hint: '本课经文下面会附上另一种译本，方便对照阅读。', loading: '并读译本载入中…', fail: '并读译本载入失败，请检查网络', miss: '（此译本没有这一节）' }
    : { btn: '並讀', off: '關', pick: '選擇並讀譯本', none: '不並讀', hint: '本課經文下面會附上另一種譯本，方便對照閱讀。', loading: '並讀譯本載入中…', fail: '並讀譯本載入失敗，請檢查網路', miss: '（此譯本沒有這一節）' };
  var CACHE = {}, WAIT = {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function getPar() { var p = ''; try { p = localStorage.getItem('par321') || ''; } catch (e) { } return p === MAIN ? '' : p; }
  function setPar(p) { try { localStorage.setItem('par321', p); } catch (e) { } }
  function name(p) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === p) return LANGS[i][1]; return p; }
  function toTrad(a) { if (!ZS) return a; var out = ''; for (var i = 0; i < a.length; i++) { var k = SC.indexOf(a.charAt(i)); out += a.charAt(i); } return a; }
  function parse(verse) {
    var m = String(verse).match(/^(.+?)(\d+):(\d+)(?:[-–](\d+))?$/); if (!m) return null;
    var ab = m[1].replace(/\s/g, ''), b = BK[ab];
    if (!b && ZS) { var tr = { '书': '書', '诗': '詩', '约': '約', '结': '結', '弥': '彌', '鸿': '鴻', '该': '該', '亚': '亞', '玛': '瑪', '传': '傳', '赛': '賽', '耶': '耶', '哀': '哀', '申': '申', '创': '創', '撒': '撒', '代': '代', '来': '來', '启': '啟', '提后': '提後', '林后': '林後', '帖后': '帖後', '彼后': '彼後', '罗': '羅', '腓': '腓', '门': '門', '伯': '伯' }, t = ''; for (var i = 0; i < ab.length; i++) t += tr[ab.charAt(i)] || tr[ab.slice(i, i + 2)] || ab.charAt(i); b = BK[t]; }
    if (!b) return null; var c = +m[2], v1 = +m[3], v2 = m[4] ? +m[4] : v1; return { book: b[0], shard: b[1], ch: c, v1: v1, v2: v2 };
  }
  function load(p, shard, cb) {
    var f = FILE[p] || p, key = f + '|' + shard; if (CACHE[key]) return cb(CACHE[key]);
    if (WAIT[key]) { WAIT[key].push(cb); return; } WAIT[key] = [cb];
    fetch((window.PAR321_BASE || '/bible/') + 'bible.' + f + '.' + shard + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { CACHE[key] = j; var l = WAIT[key]; delete WAIT[key]; l.forEach(function (fn) { fn(j); }); })
      .catch(function () { var l = WAIT[key]; delete WAIT[key]; l.forEach(function (fn) { fn(null); }); });
  }
  function verses(data, ref, p) {
    var b = data && data[ref.book]; if (!b) return null; var chap = Array.isArray(b) ? b[ref.ch - 1] : b[ref.ch]; if (!chap) return null;
    var out = {}, cur = 0, j = CJK[p] ? '' : ' ';
    chap.forEach(function (par) { if (!Array.isArray(par)) return; for (var i = 1; i < par.length; i += 2) { var n = par[i], t = par[i + 1]; if (typeof n === 'number' && n > 0) cur = n; if (!cur || typeof t !== 'string') continue; t = t.replace(/\s*\[[^\]]{24,}\]/g, ''); out[cur] = out[cur] ? out[cur] + j + t : t; } });
    return out;
  }
  function verseCard() { var hs = document.querySelectorAll('#lesson .card.sec .sh'); for (var i = 0; i < hs.length; i++) if (/本課經文|本课经文/.test(hs[i].textContent)) return hs[i].parentNode; return null; }
  var CUR = null;
  function paint() {
    var card = verseCard(), l = CUR; if (!card || !l) return;
    var old = card.querySelectorAll('.par-bar,.par-tx,.par-st'); for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    var ref = parse(l.verse); if (!ref) return; var p = getPar();
    var bar = document.createElement('div'); bar.className = 'par-bar';
    bar.innerHTML = '<button class="btn sm' + (p ? ' on' : '') + '" onclick="PAR321.open()">🌐 ' + STR.btn + '：' + esc(p ? name(p) : STR.off) + ' ▾</button>';
    card.appendChild(bar); if (!p) return;
    var st = document.createElement('div'); st.className = 'par-st'; st.textContent = STR.loading; card.appendChild(st);
    load(p, ref.shard, function (data) {
      if (CUR !== l || getPar() !== p) return; var vv = verses(data, ref, p);
      if (!vv) { st.textContent = STR.fail; return; } if (st.parentNode) st.parentNode.removeChild(st);
      for (var v = ref.v1; v <= ref.v2; v++) {
        var t = vv[v], d = document.createElement('div'); d.className = 'par-tx' + (t ? '' : ' miss'); d.setAttribute('lang', FILE[p] || p); if (RTL[p]) d.setAttribute('dir', 'rtl');
        d.textContent = (ref.v2 > ref.v1 ? v + ' ' : '') + (t || STR.miss); card.appendChild(d);
      }
    });
  }
  function open() {
    var p = getPar(), h = '<div class="sheet-title">' + STR.pick + '</div><div class="hl-tip">' + STR.hint + '</div><div class="audgrid">';
    h += '<button class="chip' + (!p ? ' on' : '') + '" data-par="">' + STR.none + '</button>';
    LANGS.forEach(function (x) { if (x[0] === MAIN) return; h += '<button class="chip' + (p === x[0] ? ' on' : '') + '" data-par="' + x[0] + '">' + esc(x[1]) + '</button>'; });
    h += '</div>'; var m = window.openHSheet(h);
    m.onclick = function (e) { var b = e.target.closest && e.target.closest('[data-par]'); if (b) { setPar(b.getAttribute('data-par') || MAIN); window.closeHSheet(); paint(); } else if (e.target === m) window.closeHSheet(); };
  }
  window.PAR321 = { open: open, after: function (l) { CUR = l; paint(); }, parse: parse, getPar: getPar };
})();
