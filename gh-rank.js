// 結果画面に「現在あなたは第◯位」と、3位までの人の名前の入力を出す部品（3つのゲーム共通）
//   GHRank.start('hori-dash')            遊び始めた時（初めから遊ぶ時だけ。数えないモードでは呼ばない）
//   GHRank.finish(点, 出す場所の要素)       遊び終わった時（掘りダイスは日数を渡す。点への計算はサーバーがする）。{ rank, best } か null が返る
//     3つめに { n, t, p } で、1回ごとの点・秒・短い説明を付ける（ズルの確認に使う）
//   GHRank.resume('hori-dice')           何日もかけて遊ぶゲームで、続きから始めた時
//   GHRank.drop('hori-dash')             途中でやめた時
//   GHRank.now('hori-dash', 出す場所の要素)  最初の画面。イベント中だけ「今の1位」とイベントのページへのリンクを出す
// 通信が切れて送れなかった記録は、ブラウザに残して、次に開いた時に送り直す。
// サーバーの場所（API）が空の間は、何もしない。遊んだ時間は、画面が見えている間だけ、この部品が数える。
(function () {
  'use strict';
  var API = 'https://rank.gunhana.workers.dev', TERMS = 'https://gunhana.com/event/kiyaku.html', PAGE = 'https://gunhana.com/event/';   // 公開の時に入れる：サーバーの場所、参加規約のページ、イベントのページ
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.GH_RANK_TEST) { API = window.GH_RANK_TEST; TERMS = '#kiyaku'; PAGE = '#event'; }
  var INFO = { 'hori-dash': { unit: '点', up: 0 }, 'hori-dice': { unit: '点', up: 0 }, 'hori-dive': { unit: 'm', up: 0 } };
  var NG = { 'name-empty': 'ニックネームを入れてください。', 'name-long': '10文字までにしてください。', 'name-ng': 'その名前は使えません。別の名前にしてください。', rank: '今は3位までに入っていません。', closed: '受付は終わりました。' };
  var mem = {}, game = '', run = null;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }
  function set(k, v) { mem[k] = v; try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } }
  function me() {
    var w = get('gh-rank-id');
    if (!/^[a-f0-9]{32}$/.test(w || '')) { w = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); set('gh-rank-id', w); }
    return w;
  }
  async function post(path, body, again) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 8000);
    try { var r = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: c.signal }); return await r.json(); }
    catch (e) { return again ? post(path, body) : { why: 'net' }; }
    finally { clearTimeout(t); }
  }
  var key = function (g) { return 'gh-rank-run-' + g; };
  function keep() { if (run && run.ticket) set(key(game), JSON.stringify({ ticket: run.ticket, sec: run.sec })); }
  var last = 0;
  setInterval(function () { var n = performance.now(), d = (n - last) / 1000; last = n; if (run && !run.done && !document.hidden && d < 3) run.sec += d; }, 250);
  setInterval(keep, 5000); addEventListener('pagehide', keep);

  function start(g) {
    if (!API || !INFO[g]) return;
    game = g; set(key(g), null); var r = run = { sec: 0, ticket: '', why: '' }; last = performance.now();
    r.wait = post('/start', { game: g, who: me() }, true).then(function (x) { r.ticket = x.ticket || ''; r.why = x.why || ''; if (r === run) keep(); });
  }
  function resume(g) {
    if (!API || !INFO[g]) return; var s = null; try { s = JSON.parse(get(key(g))); } catch (e) { }
    game = g; run = s && s.ticket ? { sec: +s.sec || 0, ticket: s.ticket, why: '', wait: Promise.resolve() } : null; last = performance.now();
  }
  function drop(g) { if (run && game === g) run = null; set(key(g), null); }

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function css() {
    if (document.getElementById('gh-rank-css')) return; var s = el('style'); s.id = 'gh-rank-css';
    s.textContent = '.ghr{box-sizing:border-box;width:100%;max-width:420px;margin:12px auto;padding:14px 16px;border-radius:12px;background:var(--ghr-bg,#23243a);color:var(--ghr-ink,#f4eee3);text-align:center;font-size:15px;line-height:1.6;user-select:text}'
      + '.ghr *{box-sizing:border-box}.ghr p{margin:0}.ghr .r{font-size:24px;font-weight:900;line-height:1.35}.ghr .r b{color:var(--ghr-lamp,#e6cf9f);font-size:1.35em}'
      + '.ghr form{display:flex;gap:8px;margin:10px 0 4px}.ghr input{flex:1;min-width:0;height:46px;padding:0 12px;border:0;border-radius:8px;background:#fff;color:#33302f;font:inherit;font-size:16px}'
      + '.ghr button{height:46px;padding:0 18px;border:0;border-radius:8px;background:var(--ghr-btn,#a9523c);color:#fff;font:inherit;font-weight:800;cursor:pointer}.ghr button:disabled{opacity:.6}.ghr button.t{height:auto;padding:4px 8px;background:none;color:inherit;font-weight:400;text-decoration:underline}'
      + '.ghr .c{margin:12px 0 4px;padding:12px 10px;border:3px solid var(--ghr-lamp,#e6cf9f);border-radius:10px}.ghr .c b{display:block;font-size:18px;line-height:1.4}.ghr .c output{display:block;margin:6px 0;font:900 34px/1.25 Consolas,Menlo,monospace;letter-spacing:.06em;color:var(--ghr-lamp,#e6cf9f);user-select:all;-webkit-user-select:all}'
      + '.ghr.now{padding:8px 14px;margin:8px auto;font-size:14px}.ghr.now b{color:var(--ghr-lamp,#e6cf9f);font-size:1.2em}.ghr.now .s{margin-top:0}'
      + '.ghr .e{min-height:1.6em;font-weight:800}.ghr .s{font-size:13px;margin-top:6px}.ghr .n{margin-top:0}.ghr a{color:inherit}.ghr :focus-visible{outline:3px solid var(--ghr-lamp,#e6cf9f);outline-offset:2px}';
    document.head.append(s);
  }
  function codeBox(code) {   // 当選した時に本人だと確かめるコード。ブラウザが変わると別のコードになるので、その場で残してもらう
    var c = el('div', 'c'), o = el('output', '', code), b = el('button', '', 'コードをコピー'); b.type = 'button';
    b.onclick = async function () {
      var y = false; try { await navigator.clipboard.writeText(code); y = true; } catch (e) { try { var r = document.createRange(), s = getSelection(); r.selectNodeContents(o); s.removeAllRanges(); s.addRange(r); y = document.execCommand('copy'); } catch (f) { } }
      b.textContent = y ? 'コピーしました' : 'コードを長押ししてコピー';
    };
    c.append(el('b', '', 'このコードを必ず保存してください'), o, b, el('p', 's', '1位の時に、本人だと確かめます。'), el('p', 's n', 'スクリーンショットでも大丈夫です。')); return c;
  }
  function draw(box, g, x, body) {
    var u = INFO[g], n = function (v) { return Number(v).toLocaleString('ja-JP') + u.unit; }; box.textContent = '';
    if (x.why) {
      var old = x.why === 'closed' && get('gh-rank-code'); if (old) { box.append(el('p', '', '順位の受付は終わりました。'), codeBox(old)); return; }   // 締め切りの後でも、同じブラウザならコードを見られる
      if (x.why === 'before' || x.why === 'closed') { box.remove(); return; }
      if (x.why === 'net' && body) {
        var b0 = el('button', '', 'もう一度送る'); b0.type = 'button'; b0.onclick = async function () { b0.disabled = true; b0.textContent = '送っています'; draw(box, g, await send(g, body), body); };
        box.append(el('p', '', '通信できず、順位を出せませんでした。'), b0, el('p', 's', '記録は残してあります。次に開いた時にも送ります。'));
      } else box.append(el('p', '', x.why === 'net' ? '遊び始めた時に通信できず、順位に入れられませんでした。' : 'この記録は、順位に入れられませんでした。')); return;
    }
    var r = el('p', 'r'); if (x.rank) { r.append(x.best ? '現在あなたは ' : '自己最高は ', el('b', '', '第' + x.rank + '位')); } else r.append('記録を送りました'); box.append(r);
    if (x.rank > 1 && x.first) { var d = Math.abs(x.first.score - x.score); box.append(el('p', '', d ? '1位まで、あと' + n(d) : '1位と同じ' + n(x.score) + 'です')); }
    if (x.may) {
      set('gh-rank-code', x.code);
      var area = el('div'); box.append(area);
      var form = function (msg) {
        area.textContent = ''; var f = el('form'), i = el('input'), b = el('button', '', '残す'), e = el('p', 'e', msg || '');
        i.maxLength = 20; i.value = x.name || ''; i.placeholder = 'ニックネーム'; i.setAttribute('aria-label', 'ニックネーム'); i.autocomplete = 'off'; i.enterKeyHint = 'done'; e.setAttribute('role', 'status'); b.type = 'submit';
        f.append(i, b); area.append(el('p', '', x.name ? '名前を変える' : '3位以内です。名前を残せます。'), f, e, el('p', 's', '10文字まで。本名は入れないでください。'), el('p', 's', '確認コード ' + x.code));
        f.onsubmit = async function (ev) {
          ev.preventDefault(); if (b.disabled) return; b.disabled = true; e.textContent = '';
          var q = await post('/name', { game: g, who: me(), name: i.value }, true); b.disabled = false;
          if (q.ok) { x.name = q.name; done(); } else e.textContent = NG[q.why] || '送れませんでした。もう一度押してください。';
        };
      };
      var done = function () { area.textContent = ''; var p = el('p', '', '「' + x.name + '」で出ています '), c = el('button', 't', '変える'); c.type = 'button'; c.onclick = function () { form(); }; p.append(c); area.append(p, codeBox(x.code)); };
      x.name ? done() : form();
    }
    var t = el('p', 's'); [[PAGE, 'イベントのページ'], [TERMS, '参加規約']].forEach(function (l) { if (l[0]) { if (t.firstChild) t.append('　'); t.append(link(l[0], l[1])); } }); if (t.firstChild) box.append(t);
  }
  function link(u, x) { var a = el('a', '', x); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; }
  // 送る。切れたら残しておく（1つのゲームに、いちばん新しい1つだけ）
  async function send(g, body) {
    var x = await post('/finish', body, true), k = 'gh-rank-wait-' + g;
    if (x.why === 'net' || x.why === 'busy' || x.why === 'server') { set(k, JSON.stringify(body)); return { why: 'net' }; }
    set(k, null); return x;
  }
  setTimeout(function () { if (API) Object.keys(INFO).forEach(function (g) { var b = null; try { b = JSON.parse(get('gh-rank-wait-' + g)); } catch (e) { } if (b && !(run && run.done)) send(g, b); }); }, 1500);
  async function now(g, place) {
    if (!API || !INFO[g] || !place) return null; var x = null;
    try { x = await (await fetch(API + '/top?game=' + g)).json(); } catch (e) { return null; }
    if (!x.ok || x.state !== 'open') return null;
    css(); var one = x.list[0], b = el('div', 'ghr now'); b.append(el('p', '', one ? '今の1位　' : '1位はまだいません', null)); if (one) b.firstChild.append(el('b', '', one.score.toLocaleString('ja-JP') + INFO[g].unit));
    if (PAGE && !document.querySelector('.gh-ev')) { var p = el('p', 's'); p.append(link(PAGE, '1位を祝うイベント、開催中')); b.append(p); }
    place.textContent = ''; place.append(b); return x;
  }
  async function finish(score, place, info) {
    if (!API || !run || run.done) return null;
    var r = run, g = game, sec; r.done = true; sec = Math.round(r.sec * 10) / 10; set(key(g), null);
    css(); var box = el('div', 'ghr'); box.setAttribute('aria-live', 'polite'); box.append(el('p', '', '順位を調べています'));
    ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'mousedown', 'touchstart', 'touchmove', 'click'].forEach(function (k) { box.addEventListener(k, function (e) { e.stopPropagation(); }); });   // 名前を打つ間、ゲームが動かないように
    place.textContent = ''; place.append(box);
    await r.wait;
    var body = r.ticket ? { ticket: r.ticket, who: me(), score: Math.round(score), sec: sec, info: info || null } : null, x = body ? await send(g, body) : { why: r.why || 'net' };
    draw(box, g, x, body); return x.ok ? { rank: x.rank, best: x.best } : null;
  }
  window.GHRank = { start: start, finish: finish, resume: resume, drop: drop, now: now };
})();
