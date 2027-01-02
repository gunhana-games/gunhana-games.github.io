/* ============================================================
   ぐんはなゲームズ 共通の応援欄（OFUSE）
   ・全部のゲームがこの1ファイルを読む（https://gunhana.com/gunhana-support.js）
     → ここを直せば、全ゲームの応援欄が一度に変わる
   ・ゲーム側は、結果画面の出したい場所に <div data-gh-support></div> を置き、
     </body> の前で <script src="https://gunhana.com/gunhana-support.js" defer></script> を読むだけ
   ・SUPPORTERS … 結果画面に載せるニックネーム（月額メンバーのうち、「載せてOK」と希望した人だけ）
   ・月額メンバーのおまけ
     - MEMBER_CODES … 月ごとの合言葉（そのままではなく、SHA-256 にした物）。[月550円, 月1,100円, 月3,300円] の順
     - 合言葉は全ゲーム共通。1つのゲームで入れれば、gunhana.com のほかのゲームでも効く
     - 入れた合言葉は、次の月の7日まで使える。次の月は、新しい合言葉を入れてもらう
     - ただし、次の月の合言葉がまだ MEMBER_CODES に無い間は、前の月の合言葉のまま使える（投稿し忘れても、メンバーのおまけに鍵がかからないように）
     - ゲーム側は window.ghMember.level() で、いまの段（0＝なし、1〜3）を見る。変わったら window に "gh-member" が飛ぶ
     - おまけがあるゲームは、window.GH_PERKS = [["月550円",["…","…"]], …] を置くと、応援欄に表と合言葉の欄が出る
     - おまけがあるゲームは、最初の画面にも <div data-gh-member></div> を置く。小さな「メンバーの方」が出て、押すと合言葉の欄が開く
       （結果画面まで遊ばなくても、合言葉を入れられるように）
       となりに「月額メンバーになる」（OFUSEのプランのページ）も出る。合言葉を入れた人には出さない
       おまけ（GH_PERKS）がないゲームでは、「月額メンバーになる」だけが出る
     - イベントに出ているゲームは <div data-gh-member data-gh-event></div> と書く。期間中（EVENT の open〜close）だけ、イベントの案内と、大きな「応援する」「メンバーになる」に変わる
     - イベントに出ていないゲームにも、期間中は、最初の画面の <div data-gh-member></div>（ページで1つ目だけ）に、イベントの小さな案内が自動で出る。ゲーム側は何もしなくてよい。場所を決めたい時は、出したい所に <div data-gh-notice></div> を置く
     - 【置き場所】2027-01-02 から、題名より上に置く（Xのブラウザだと、下のほうは見えにくいため）。最初の画面の入れ物の1つ目に <div data-gh-member data-gh-top></div> と書くと、画面のいちばん上に白い札が出る（期間中は案内＋ボタンの2段、終わったらボタンの1段）
       帯の高さは CSS の var(--gh-top, 0px) に入る（帯が見えていない時は 0px）。題名と、上の角のボタン（音・言語など）は、その分だけ下げる。帯は position:absolute なので、画面といっしょに送られる
     - 結果画面の応援欄のいちばん上にも、期間中は、イベントの広告の画像（img/event_ad.jpg）が自動で出る。自分で広告を置いているゲーム（id="evAd"。らくがきぬい）には出さない
   ============================================================ */
(function () {
  var SUPPORTERS = [];   // 例：["ねこまる", "たこやき"]
  var LETTER = "https://ofuse.me/gunhana_games/letter";
  var MEMBERSHIP = "https://ofuse.me/gunhana_games?tab=memberships";
  var MEMBER_CODES = {"2026-12": ["28fd34fdb441627367ef5cebf59eb62142c05e686d5455e923e9cd568c0e3489", "ce094cea1c83b69cea940ffcd5ea7e0c4563afcf50f3df5b16d1459c4671183c", "7af495a8ae593fa3b536be8f7d8a5d7def855e3b72d16fd0843d0bce3dcaa323"], "2027-01": ["223549e1efbb8eb6ff7edf79919c273424819b80132224718903eb57fc447e6f", "478f24a10336c4171fea80d6d415457d12fd6d67be619816151ce29d3486d6c9", "f6726e5c3dfad0370597a7388205ec683c04da7cb11179aa48e7fca66a3bc4db"]};   // 例：{"2026-12": ["（月550円のハッシュ）", "（月1,100円のハッシュ）", "（月3,300円のハッシュ）"]}
  var GIFT_CODES = ["8c646f3ea0b6c9d95b76671108b0ad98c130d8969573ab03c412308addfd09cd"], GKEY = "gunhana-gift";   // イベントで応援してくれた人のお礼（2026-12-28〜2027-02-28）。一度入れたら、ずっと使える。ゲーム側は window.ghMember.gift() で見る。GH_GIFT（文）を置いたゲームだけ、入口の名前が「合言葉を入れる」になる
  var EVENT = { open: "2026-12-28T20:00:00+09:00", close: "2027-02-28T23:59:59+09:00", page: "https://gunhana.com/event/" };   // 早くしめきる時は close を直す
  function eventOn() { var n = Date.now(); return n >= Date.parse(EVENT.open) && n <= Date.parse(EVENT.close); }
  var KEY = "gunhana-member", GRACE = 7, PRICE = ["", "おやつプラン", "ごはんプラン", "ごちそうプラン"];
  var RULES = "https://gunhana.com/membership.html";
  // ゲーム側の GH_PERKS は金額で書いてある（"月550円" など）。見せる時に、OFUSE でのプランの名前に直す
  function plan(t, head) { return String(t).replace(/月3,300円/g, head ? "ごちそうプラン（月3,300円）" : "ごちそうプラン").replace(/月1,100円/g, head ? "ごはんプラン（月1,100円）" : "ごはんプラン").replace(/月550円/g, head ? "おやつプラン（月550円）" : "おやつプラン"); }

  // ---- メンバーの段（この端末が覚えている分）----
  function until(m) { var p = String(m).split("-"), d = new Date(+p[0], +p[1], 1); d.setDate(d.getDate() + GRACE); return d; }   // 次の月の1日＋7日
  function latest() { return Object.keys(MEMBER_CODES).sort().pop() || ""; }
  function alive(m) { return new Date() < until(m) || m >= latest(); }   // 期限内か、まだ次の月の合言葉が出ていない
  function ym() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2); }
  function saved() { try { var j = JSON.parse(localStorage.getItem(KEY) || "null"); if (j && j.lv >= 1 && j.lv <= 3 && /^\d{4}-\d{2}$/.test(j.m) && alive(j.m)) return j; } catch (e) {} return null; }
  function old() { try { var j = JSON.parse(localStorage.getItem(KEY) || "null"); return !!(j && j.lv >= 1 && !saved()); } catch (e) { return false; } }   // 前に入れた合言葉の期限が切れた
  function level() { var j = saved(); return j ? j.lv : 0; }
  function gift() { try { return GIFT_CODES.indexOf(localStorage.getItem(GKEY)) >= 0; } catch (e) { return false; } }
  function tell() { try { window.dispatchEvent(new Event("gh-member")); } catch (e) {} }
  function sha(s) { return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(function (b) { return [].map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }); }
  function norm(s) { s = String(s).trim().toLowerCase(); return s.normalize ? s.normalize("NFKC") : s; }
  // 合言葉を確かめる。合えば、その段を覚える。答えは {lv, m} か null
  function enter(code) {
    var months = Object.keys(MEMBER_CODES), c = norm(code);
    if (!c || !window.crypto || !crypto.subtle) return Promise.resolve(null);
    return Promise.all(months.map(function (m) { return sha(m + ":" + c); })).then(function (H) {
      var best = null;
      months.forEach(function (m, i) { if (!alive(m)) return; var lv = MEMBER_CODES[m].indexOf(H[i]) + 1; if (lv && (!best || lv > best.lv)) best = { lv: lv, m: m }; });
      if (best) { try { localStorage.setItem(KEY, JSON.stringify(best)); } catch (e) {} tell(); }
      if (best) return best;
      return sha("gift:" + c).then(function (x) { if (GIFT_CODES.indexOf(x) < 0) return null; try { localStorage.setItem(GKEY, x); } catch (e) {} tell(); return { gift: 1 }; });
    });
  }
  window.ghMember = { level: level, enter: enter, gift: gift };

  var css = ""
    + ".gh-support{box-sizing:border-box;width:100%;max-width:340px;margin:10px auto 0;padding:10px 12px;border:0;border-radius:14px;background:#fff;box-shadow:0 2px 10px rgba(20,20,40,.18);color:#3a3b4c;text-align:center;font-size:12px;line-height:1.55;font-weight:400;letter-spacing:0;text-shadow:none;}"
    + ".gh-support *{box-sizing:border-box;}"
    + ".gh-support p{margin:0!important;padding:0!important;font-size:12px!important;line-height:1.55!important;word-break:auto-phrase;}"   // 1文＝1行。幅が足りないときも文節の切れ目で折り返す
    + ".gh-support p.gh-sup-ask{font-size:13px!important;font-weight:700;color:#1f2030;}"
    + ".gh-support .gh-sup-btns{display:flex;justify-content:center;gap:8px;margin:8px 0 0;}"
    + ".gh-support .gh-sup-btn{display:flex;flex:1 1 0;align-items:center;justify-content:center;min-height:42px;padding:0 8px;border:1.5px solid #c42a41;border-radius:10px;background:#c42a41;color:#fff;font-weight:800;font-size:14px;line-height:1.2;text-decoration:none;box-shadow:none;white-space:nowrap;}"
    + ".gh-support .gh-sup-btn.gh-sup-month{border-color:#c9c8d3;background:#fff;color:#3a3b4c;}"
    + ".gh-support .gh-sup-btn:active{transform:translateY(1px);}"
    + ".gh-support .gh-sup-names{margin-top:5px;text-align:center;}"
    + ".gh-support .gh-sup-names b{color:#d4691f;font-size:10px;margin-right:4px;}"
    + ".gh-support .gh-sup-names span{display:inline-block;margin:0 4px;color:#3a332c;font-weight:700;}"
    + ".gh-support details{margin-top:6px;border-top:1px dashed rgba(255,138,61,.45);padding-top:5px;}"
    + ".gh-support summary{cursor:pointer;font-size:12px;font-weight:800;color:#d4691f;list-style:none;padding:3px 0;}"
    + ".gh-support summary::-webkit-details-marker{display:none;}"
    + ".gh-support summary::before{content:'▼ ';font-size:9px;}"
    + ".gh-support details[open] summary::before{content:'▲ ';}"
    + ".gh-support .gh-sup-plan{margin:6px 0 0;padding:6px 8px;border-radius:10px;background:rgba(255,138,61,.09);text-align:left;}"
    + ".gh-support .gh-sup-plan b{display:block;font-size:12px;color:#d4691f;}"
    + ".gh-support .gh-sup-plan p{font-size:11.5px!important;text-align:left!important;}"
    + ".gh-support .gh-sup-note p{margin-top:5px!important;font-size:10.5px!important;color:#8a8076;}"
    + ".gh-support .gh-sup-note a{color:#d4691f;font-weight:800;}"
    + ".gh-support .gh-sup-code{display:flex;gap:6px;margin-top:7px;}"
    + ".gh-support .gh-sup-code input{flex:1;min-width:0;height:34px;padding:0 10px;border:2px solid #f0c9a8;border-radius:999px;background:#fff;color:#3a332c;font-size:16px;font-family:inherit;}"   // 16px より小さいと、iPhone で画面が勝手に拡大される
    + ".gh-support .gh-sup-code button{flex:none;height:34px;padding:0 14px;border:0;border-radius:999px;background:#ff8a3d;color:#fff;font-weight:800;font-size:13px;font-family:inherit;width:auto;min-width:0;margin:0;box-shadow:none;}"
    + ".gh-support .gh-sup-msg p{margin-top:5px!important;font-size:11.5px!important;font-weight:700;color:#d4691f;min-height:0;}"
    + ".gh-support .gh-sup-now p{margin-top:5px!important;font-size:11.5px!important;font-weight:800;color:#d4691f;}"
    // 最初の画面に置く、合言葉の小さな入口
    + ".gh-member{box-sizing:border-box;width:100%;max-width:340px;margin:8px auto 0;color:#5c5248;text-align:center;font-size:12px;line-height:1.55;font-weight:400;letter-spacing:0;text-shadow:none;}"
    + ".gh-member *{box-sizing:border-box;}"
    + ".gh-member p{margin:0!important;padding:0!important;font-size:11.5px!important;line-height:1.55!important;word-break:auto-phrase;}"
    + ".gh-member .gh-mem-now p{font-weight:800;color:#d4691f;}"
    + ".gh-member .gh-mem-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 2px;}"
    + ".gh-member .gh-mem-join{order:-1;display:inline-block;padding:4px 7px;border:1.5px solid #ff8a3d;border-radius:999px;background:#fff;color:#c25a12;font-size:12px;line-height:1.5;font-weight:800;text-decoration:none;text-shadow:none;white-space:nowrap;}"
    + ".gh-member .gh-mem-join[hidden]{display:none;}"
    + ".gh-member .gh-mem-open{display:inline-block;width:auto;min-width:0;height:auto;margin:0;padding:6px 10px;border:0;border-radius:999px;background:none;box-shadow:none;color:#d4691f;font-size:12px;font-weight:800;font-family:inherit;text-decoration:underline;cursor:pointer;}"
    + "@media (max-width:359px){.gh-member .gh-mem-join,.gh-member .gh-mem-row .gh-mem-open{font-size:10.5px!important;}.gh-member .gh-mem-join{padding:4px 7px;}.gh-member .gh-mem-row .gh-mem-open{padding-left:5px!important;padding-right:5px!important;}}"   // 小さいスマホでも、2つを1段に収める
    // イベント中の、最初の画面
    + ".gh-member.gh-ev{max-width:360px;}"
    + ".gh-ev .gh-ev-card{display:block;padding:8px 12px 7px;border-radius:14px 14px 0 0;background:#23243a;color:#f4eee3;text-decoration:none;text-align:center;}"
    + ".gh-ev .gh-ev-card b{display:block;font-size:16px;line-height:1.4;font-weight:800;color:#ffe2a0;}"
    + ".gh-ev .gh-ev-card span{display:block;font-size:12px;line-height:1.5;font-weight:700;color:#f4eee3;}"
    + ".gh-ev .gh-ev-card i{font-style:normal;text-decoration:underline;white-space:nowrap;}"
    + ".gh-ev .gh-mem-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 10px 4px;border-radius:0 0 14px 14px;background:#23243a;}"
    + ".gh-ev .gh-mem-row>a.gh-ev-btn{display:flex;align-items:center;justify-content:center;order:0;min-height:44px;margin:0;padding:4px 6px;border:0;border-radius:12px;background:#ff8a3d;color:#2b1405;font-size:16px;line-height:1.25;font-weight:800;text-decoration:none;text-shadow:none;white-space:nowrap;}"
    + ".gh-ev .gh-mem-row>a.gh-mem-join{background:#fff;color:#a8440a;}"
    + ".gh-ev .gh-mem-row>a.gh-mem-join[hidden]{display:none;} .gh-ev .gh-mem-row.one{grid-template-columns:1fr;}"
    + ".gh-ev .gh-mem-row>.gh-mem-open{grid-column:1/-1;justify-self:center;min-height:30px;padding:4px 12px;color:#ffe2a0;font-size:13px;}"
    + "@media (max-width:359px){.gh-member.gh-ev .gh-mem-row>a.gh-ev-btn{padding:4px 5px;font-size:14px!important;}.gh-member.gh-ev .gh-mem-row>.gh-mem-open{font-size:13px!important;}}"
    // 結果画面の、イベントの広告（画像）
    + ".gh-support a.gh-ev-ad{display:block!important;width:auto;height:auto;margin:-10px -12px 10px!important;padding:0!important;border:0!important;border-radius:12px 12px 0 0!important;overflow:hidden;background:#23243a!important;box-shadow:none;color:#f4eee3!important;text-decoration:none;text-shadow:none;}"
    + ".gh-support a.gh-ev-ad img{display:block!important;width:100%!important;max-width:none!important;height:auto!important;aspect-ratio:1080/371;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;}"
    + ".gh-support a.gh-ev-ad span{display:block;padding:4px 4px 5px;font-size:11px;line-height:1.35;font-weight:700;color:#f4eee3;text-align:center;}"
    + ".gh-support a.gh-ev-ad:focus-visible{outline:3px solid #ff8a3d;outline-offset:2px;}"
    + "body.done a.gh-ev-mini,#stage.done~* a.gh-ev-mini{display:none!important;}"   // 最初の画面と結果画面が同じページのゲームで、案内が2つ並ばないように
    // イベントに出ていないゲームの、小さな案内
    + "a.gh-ev-mini{box-sizing:border-box;display:block!important;width:100%;max-width:340px;height:auto;min-height:0;margin:0 auto 7px!important;padding:6px 5px!important;border:1px solid rgba(255,226,160,.5)!important;border-radius:12px!important;background:#23243a!important;box-shadow:none;color:#f4eee3!important;font-size:11.5px!important;line-height:1.5;font-weight:700;letter-spacing:0;text-align:center;text-decoration:none;text-shadow:none;white-space:normal;word-break:auto-phrase;}"
    + "a.gh-ev-mini b{display:block;margin:0;font-size:14px;line-height:1.4;font-weight:800;color:#ffe2a0;}"
    + "a.gh-ev-mini i{margin-left:7px;font-style:normal;text-decoration:underline;white-space:nowrap;}"
    + "a.gh-ev-mini:focus-visible{outline:3px solid #ffe2a0;outline-offset:2px;}"
    + ":has(>[data-gh-member]>.gh-ev-mini){align-items:center;}"   // となりのボタンが、たてにのびないように
    + "[data-gh-notice]{width:100%;}"
    + "@media (max-height:620px){a.gh-ev-mini{width:fit-content;padding:4px 12px!important;}a.gh-ev-mini b{display:inline;font-size:12px;}a.gh-ev-mini span{display:none;}a.gh-ev-mini b::after{content:'　イベント中';color:#f4eee3;font-size:11px;}}"   // 背の低い画面では、1行だけ
    + ".gh-ev a:focus-visible,.gh-ev button:focus-visible{outline:3px solid #ffe2a0;outline-offset:2px;}"
    + "@media (max-height:620px){.gh-ev .gh-ev-card{padding:5px 10px 5px;}.gh-ev .gh-ev-card b{font-size:15px;}.gh-ev .gh-ev-card span{font-size:11.5px;}.gh-ev .gh-mem-row>a.gh-ev-btn{min-height:38px;font-size:15px;}.gh-ev .gh-mem-row>.gh-mem-open{min-height:26px;padding:2px 12px;}}"
    + ".gh-member .gh-mem-box{margin-top:2px;padding:8px 10px;border:2px dashed rgba(255,138,61,.55);border-radius:14px;background:rgba(255,255,255,.85);}"
    + ".gh-member .gh-mem-box[hidden]{display:none;}"
    + ".gh-member .gh-sup-code{display:flex;gap:6px;margin-top:6px;}"
    + ".gh-member .gh-sup-code input{flex:1;min-width:0;height:34px;padding:0 10px;border:2px solid #f0c9a8;border-radius:999px;background:#fff;color:#3a332c;font-size:16px;font-family:inherit;}"
    + ".gh-member .gh-sup-code button{flex:none;height:34px;padding:0 14px;border:0;border-radius:999px;background:#ff8a3d;color:#fff;font-weight:800;font-size:13px;font-family:inherit;width:auto;min-width:0;margin:0;box-shadow:none;}"
    + ".gh-member .gh-sup-msg p{margin-top:5px!important;font-weight:700;color:#d4691f;}"
    + ".gh-member .gh-sup-note p{margin-top:4px!important;font-size:10.5px!important;color:#8a8076;}"
    + ".gh-member .gh-sup-note a{color:#d4691f;font-weight:800;}"
    // 題名より上に置く、白い札（data-gh-top）。1段目＝イベント、2段目＝ボタンを細い線で区切る。横向きのスマホは1段。ゲームごとの見た目に引っぱられないように !important で決める
    + "[data-gh-member][data-gh-top].gh-member{container-type:inline-size;position:absolute!important;top:0!important;left:0!important;right:0!important;bottom:auto!important;z-index:30;width:auto!important;max-width:none!important;height:auto!important;margin:0!important;padding:8px 10px 4px!important;border:0!important;border-radius:0!important;background:none!important;color:#3a3b4c!important;box-shadow:none!important;transform:none!important;animation:none;font-family:'Hiragino Sans','Hiragino Kaku Gothic ProN','Noto Sans JP','BIZ UDPGothic','Yu Gothic UI',Meiryo,sans-serif!important;pointer-events:none;text-align:center!important;}"
    + "[data-gh-top].gh-member *{font-family:inherit!important;letter-spacing:0!important;text-shadow:none!important;}"
    + "[data-gh-top].gh-member .gh-top-in{display:flex;flex-wrap:wrap;align-items:center;width:100%;max-width:440px;margin:0 auto;border-radius:14px;background:#fff;box-shadow:0 2px 10px rgba(20,20,40,.18);pointer-events:auto;}"
    + ".gh-top-sp{flex:none;grid-column:1/-1;width:1px;height:var(--gh-top,0px);margin:0!important;padding:0!important;border:0!important;background:none!important;visibility:hidden;pointer-events:none;}"
    + "[data-gh-top] a.gh-top-ev{display:flex!important;flex:1 0 auto;max-width:100%;align-items:center;justify-content:space-between;gap:8px;padding:6px 14px 5px!important;border:0!important;background:none!important;text-decoration:none!important;line-height:1.4!important;white-space:nowrap;}"
    + "[data-gh-top] a.gh-top-ev b{display:block!important;margin:0!important;font-size:15px!important;line-height:1.4!important;font-weight:800!important;color:#1f2030!important;}"
    + "[data-gh-top] a.gh-top-ev i{font-style:normal;font-size:12px;font-weight:600;color:#5d5e70!important;} [data-gh-top] a.gh-top-ev i::after{content:' ›';}"
    + "[data-gh-top].gh-member .gh-mem-row{display:flex!important;flex:0 0 100%;flex-wrap:nowrap;gap:0!important;margin:0!important;padding:0!important;background:none!important;}"
    + "[data-gh-top] a.gh-top-ev~.gh-mem-row{border-top:1px solid #e9e8ee!important;}"
    + "[data-gh-top].gh-member .gh-mem-row>a,[data-gh-top].gh-member .gh-mem-row>button{order:0;flex:1 1 auto!important;display:flex!important;align-items:center;justify-content:center;width:auto!important;min-width:0!important;height:34px!important;min-height:0!important;margin:0!important;padding:0 4px!important;border:0!important;border-radius:0!important;background:none!important;color:#3a3b4c!important;box-shadow:none!important;font-size:12px!important;line-height:1.2!important;font-weight:700!important;text-decoration:none!important;white-space:nowrap;cursor:pointer;animation-name:none;}"
    + "[data-gh-top].gh-member .gh-mem-row>a.gh-ev-pay{color:#c42a41!important;}"
    + "[data-gh-top].gh-member .gh-mem-row>button.gh-mem-open{order:1;}"
    + "[data-gh-top].gh-member .gh-mem-row>a~a:not([hidden]),[data-gh-top].gh-member .gh-mem-row>button.gh-mem-open{border-left:1px solid #e9e8ee!important;}"
    + "[data-gh-top].gh-member .gh-mem-row>[hidden]{display:none!important;}"
    + "[data-gh-top].gh-member .gh-mem-now{display:contents;}"
    + "[data-gh-top].gh-member .gh-mem-now p{flex:0 1 auto;width:auto!important;margin:0 auto!important;padding:4px 14px 4px 2px!important;background:none!important;color:#a8560a!important;font-size:12px!important;font-weight:700!important;}"
    + "[data-gh-top].gh-member .gh-mem-now p.gh-new{flex:0 0 100%;padding:0 12px 6px!important;}[data-gh-top].gh-member .gh-mem-now:first-child p.gh-new{padding-top:6px!important;}"
    + "@media (hover:hover){[data-gh-top].gh-member .gh-mem-row>a:hover,[data-gh-top].gh-member .gh-mem-row>button:hover,[data-gh-top] a.gh-top-ev:hover i{text-decoration:underline!important;}}"
    + "[data-gh-top] a:focus-visible,[data-gh-top] button:focus-visible{outline:3px solid #1b4fd1!important;outline-offset:-3px;border-radius:10px!important;}"
    + "@container (max-width:299px){[data-gh-top] a.gh-top-ev{padding:5px 10px 4px!important;gap:4px;}[data-gh-top] a.gh-top-ev b{font-size:13px!important;}[data-gh-top] a.gh-top-ev i{font-size:11px;}[data-gh-top].gh-member .gh-mem-row>a,[data-gh-top].gh-member .gh-mem-row>button{padding:0 2px!important;font-size:10.5px!important;}}"
    + "@container (max-width:239px){[data-gh-top].gh-member .gh-mem-row{flex-wrap:wrap!important;}}"
    + "@media (max-height:480px){@container (min-width:600px){[data-gh-top].gh-member .gh-top-in{flex-wrap:nowrap;max-width:600px;}[data-gh-top] a.gh-top-ev~.gh-mem-row{flex:1 1 auto;border-top:0!important;border-left:1px solid #e9e8ee!important;}}}"
    + "[data-gh-top].gh-member .gh-mem-box{position:absolute!important;top:100%!important;pointer-events:auto;left:50%!important;right:auto!important;bottom:auto!important;transform:translateX(-50%)!important;z-index:31;width:min(340px,calc(100% - 16px))!important;margin:4px 0 0!important;background:#fffaf4!important;color:#5c5248!important;box-shadow:0 6px 20px rgba(0,0,0,.35);}"
    + "html:has([data-gh-top] .gh-mem-box:not([hidden])) :is(#mute,#muteBtn,#bSound){visibility:hidden;}";   // 合言葉の箱を開いている間、音のボタンが箱に重ならないように

  // 堀大輔さんの新春セール（2027年1月31日までの申し込みは半額）の間は、目標が8万2500円。過ぎたら16万6000円に戻る（2027-01-02 ユーザー決定。イベントのページの event.js の sale と同じ日時）
  var EV_SALE = Date.now() <= Date.parse("2027-01-31T23:59:59+09:00"), EV_GOAL = EV_SALE ? "8万2500円" : "16万6000円";
  var MINI = '<a class="gh-ev-mini" href="' + EVENT.page + '" target="_blank" rel="noopener"><b>堀大輔さんに、祝ってもらおう</b><span>支援' + EV_GOAL + 'で、お祝い動画を依頼するイベント<i>詳しく</i></span></a>';   // イベントに出ていないゲームの案内
  var AD = '<a class="gh-ev-ad" href="' + EVENT.page + '" target="_blank" rel="noopener"><img src="https://gunhana.com/img/' + (EV_SALE ? 'event_ad_sale.jpg?v=1' : 'event_ad.jpg?v=1') + '" width="1080" height="371" alt="支援' + EV_GOAL + '突破で、堀大輔が祝う！ イベントを見る"><span>突破したら、本人にお祝い動画を依頼します</span></a>';   // 結果画面の広告
  function esc(s) { return String(s).replace(/[<>&"]/g, ""); }
  // ふだんは日付を出さない。新しい月の合言葉が出ているのに、まだ前の月のまま（＝7日までの間）の時だけ、入れ直しを案内する
  function nowLine() {
    var j = saved(), NEW = "<p>新しい月の合言葉を入れてね。</p><p>OFUSEのメンバー限定の投稿にあります。</p>";
    if (!j) return old() ? NEW : "";
    return "<p>★ " + PRICE[j.lv] + "のおまけが使えます</p>" + (j.m < latest() && j.m < ym() ? NEW : "");
  }

  function topNow() { var h = nowLine(); if (!(Array.isArray(window.GH_PERKS) && window.GH_PERKS.length)) return saved() ? "<p>★ メンバー</p>" : ""; return !h ? "" : h.indexOf("新しい月の") >= 0 ? '<p class="gh-new">新しい月の合言葉を入れてね。</p>' : "<p>★ メンバー</p>"; }   // 上の札では短く。新しい月は、お知らせの1行だけ（くわしい場所は、押すと開く箱に出る）

  function html() {
    var perks = window.GH_PERKS, names = SUPPORTERS.length
      ? '<div class="gh-sup-names"><b>制作サポーター</b>' + SUPPORTERS.map(function (n) { return "<span>" + esc(n) + " さん</span>"; }).join("") + "</div>"
      : "";
    // おまけがあるゲームだけ、表と合言葉の欄を出す（ないものは約束しない）。表は、はじめから開いておく（「こんなのがあるんだ」と見てもらうため）
    var member = Array.isArray(perks) && perks.length
      ? '<div class="gh-sup-now">' + nowLine() + "</div>"
        + "<details open><summary>月額メンバーの、このゲームのおまけ</summary>"
        + perks.map(function (p) { return '<div class="gh-sup-plan"><b>' + esc(plan(p[0], 1)) + "</b>" + p[1].map(function (t) { return "<p>" + esc(plan(t)) + "</p>"; }).join("") + "</div>"; }).join("")
        + '<div class="gh-sup-note"><p>上のプランには、下のプランのおまけが全部ふくまれます。</p><p>その月は、おまけのある全部のゲームで使えます。</p><p><a href="' + RULES + '" target="_blank" rel="noopener">月額メンバーシップの決まり</a></p></div>'
        + '<form class="gh-sup-code"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" placeholder="メンバーの合言葉" aria-label="メンバーの合言葉"><button type="submit">入れる</button></form>'
        + '<div class="gh-sup-msg" aria-live="polite"></div>'
        + "</details>"
      : "";
    // 文章は1文ずつ <p> に分けて、1行ずつ読めるようにする
    return '<p class="gh-sup-ask">おもしろかったら、応援してもらえるとうれしいです</p>'
      + '<div class="gh-sup-btns"><a class="gh-sup-btn" data-t="once" href="' + LETTER + '" target="_blank" rel="noopener">♥ 応援する</a>'
      + '<a class="gh-sup-btn gh-sup-month" data-t="month" href="' + MEMBERSHIP + '" target="_blank" rel="noopener">メンバーになる</a></div>'
      + member + names;
  }

  function render() {
    var spots = document.querySelectorAll("[data-gh-support]");
    if (!spots.length && !document.querySelector("[data-gh-member], [data-gh-notice]")) return;
    if (!document.getElementById("gh-support-css")) {
      var st = document.createElement("style");
      st.id = "gh-support-css"; st.textContent = css;
      document.head.appendChild(st);
    }
    [].forEach.call(spots, function (el) {
      if (el.getAttribute("data-gh-done")) return;
      el.setAttribute("data-gh-done", "1");
      el.classList.add("gh-support");
      el.innerHTML = (eventOn() && !document.getElementById("evAd") ? AD : "") + html();
      var ad = el.querySelector(".gh-ev-ad"); if (ad) ad.addEventListener("click", function (e) { e.stopPropagation(); if (window.ghTrack) window.ghTrack("support", { type: "event_ad" }); });
      // アクセス解析（各ゲームの ghTrack）があれば「応援ボタンが押された」を数える
      [].forEach.call(el.querySelectorAll(".gh-sup-btn"), function (a) {
        a.addEventListener("click", function (e) {
          e.stopPropagation();
          if (window.ghTrack) window.ghTrack("support", { type: a.getAttribute("data-t") });
        });
      });
      bindCode(el);
      quiet(el);
    });
    // イベントの小さな案内を、ゲームが決めた場所に出す
    var note = document.querySelector("[data-gh-notice]:not([data-gh-done])");
    if (note) {
      note.setAttribute("data-gh-done", "1");
      if (eventOn()) { note.innerHTML = MINI; note.firstChild.addEventListener("click", function () { if (window.ghTrack) window.ghTrack("support", { type: "event_title" }); }); quiet(note); }
    }
    // 最初の画面の、合言葉の小さな入口
    [].forEach.call(document.querySelectorAll("[data-gh-member]"), function (el) {
      if (el.getAttribute("data-gh-done")) return;
      el.setAttribute("data-gh-done", "1");
      el.classList.add("gh-member");
      var top = el.hasAttribute("data-gh-top"), perks = Array.isArray(window.GH_PERKS) && window.GH_PERKS.length, on = eventOn(), ev = el.hasAttribute("data-gh-event") && on, mini = on && !document.querySelector("[data-gh-event], [data-gh-notice], [data-gh-top], .gh-ev-mini");
      if (ev) el.classList.add("gh-ev");
      if (top) mini = false;
      var TOP = '<a class="gh-top-ev" href="' + EVENT.page + '" target="_blank" rel="noopener"><b>堀大輔が祝う！</b><i>イベントを見る</i></a>';
      el.innerHTML = (top ? '<div class="gh-top-in">' + (on ? TOP : "") : "") + '<div class="gh-mem-now">' + (top ? topNow() : nowLine()) + "</div>"
        + (top ? "" : ev ? '<a class="gh-ev-card" href="' + EVENT.page + '" target="_blank" rel="noopener"><b>堀大輔さんに、祝ってもらおう</b><span>1位を動画で祝ってもらうイベント開催中　<i>くわしく</i></span></a>' : mini ? MINI : "")
        + '<div class="gh-mem-row' + (ev && saved() ? " one" : "") + '">' + (ev || top ? '<a class="gh-ev-btn gh-ev-pay" href="' + LETTER + '" target="_blank" rel="noopener">♥ 応援する</a>' : "") + (ev ? joinLink(1) : "") + (perks ? '<button type="button" class="gh-mem-open" aria-expanded="false">' + openLabel() + "</button>" : "")
        + (ev ? "" : joinLink(0)) + "</div>" + (top ? "</div>" : "")
        + (!perks ? "" : '<div class="gh-mem-box" hidden>'
        + (window.GH_GIFT ? "<p>合言葉は、OFUSEの限定投稿か、支援した直後の画面にあります。</p>" : "<p>合言葉は、OFUSEの限定投稿にあります。</p>")
        + '<form class="gh-sup-code"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" placeholder="合言葉" aria-label="合言葉"><button type="submit">入れる</button></form>'
        + '<div class="gh-sup-msg" aria-live="polite"></div>'
        + '<div class="gh-sup-note"><p>その月は、全部のゲームで使えます。</p><p><a href="' + RULES + '" target="_blank" rel="noopener">月額メンバーシップの決まり</a></p></div>'
        + "</div>");
      el.querySelector(".gh-mem-join").addEventListener("click", function () { if (window.ghTrack) window.ghTrack("support", { type: "month_title" }); });
      [[".gh-ev-card", "event_title"], [".gh-top-ev", "event_title"], [".gh-ev-mini", "event_title"], [".gh-ev-pay", "once_title"]].forEach(function (k) { var a = el.querySelector(k[0]); if (a) a.addEventListener("click", function () { if (window.ghTrack) window.ghTrack("support", { type: k[1] }); }); });
      quiet(el);
      if (top) { if (!/(^| )gh-top-sp( |$)/.test((el.nextElementSibling || {}).className || "")) { var sp = document.createElement("div"); sp.className = "gh-top-sp"; sp.setAttribute("aria-hidden", "true"); el.parentNode.insertBefore(sp, el.nextSibling); } measure(el); }
      if (!perks) return;
      var btn = el.querySelector(".gh-mem-open"), box = el.querySelector(".gh-mem-box");
      btn.addEventListener("click", function () {
        box.hidden = !box.hidden;
        btn.setAttribute("aria-expanded", box.hidden ? "false" : "true");
        if (!box.hidden && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
      });
      bindCode(el);
    });
  }
  // 上の帯の高さを、ゲームの CSS から var(--gh-top) で使えるようにする。帯がかくれたら 0
  function measure(el) {
    var last = -1;
    function set() { var h = el.isConnected ? Math.ceil(el.getBoundingClientRect().height) : 0; if (h === last) return; last = h; document.documentElement.style.setProperty("--gh-top", h + "px"); try { window.dispatchEvent(new Event("gh-top")); } catch (e) {} }
    set(); if (window.ResizeObserver) new ResizeObserver(set).observe(el);
  }
  function joinLink(ev) { return '<a class="gh-mem-join' + (ev ? " gh-ev-btn" : "") + '" href="' + MEMBERSHIP + '" target="_blank" rel="noopener"' + (saved() ? " hidden" : "") + ">" + (document.querySelector("[data-gh-top]") ? "メンバーになる" : ev ? "★ メンバーになる" : "月額メンバーになる") + "</a>"; }
  function openLabel() { return saved() ? "合言葉を入れ直す" : window.GH_GIFT || document.querySelector(".gh-ev") ? "合言葉を入れる" : "メンバーの方"; }
  // 合言葉の欄：入れたら確かめて、結果を1行で出す
  function bindCode(el) {
    var form = el.querySelector(".gh-sup-code");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var inp = form.querySelector("input"), msg = el.querySelector(".gh-sup-msg");
      if (!norm(inp.value)) return;
      enter(inp.value).then(function (r) {
        msg.innerHTML = r && r.gift ? "<p>応援ありがとうございます！</p><p>" + (window.GH_GIFT || "お礼は、イベントの3つのゲームで使えます。") + "</p>" : r ? "<p>合言葉を確かめました。</p><p>" + PRICE[r.lv] + "のおまけが使えます。</p>" : "<p>合言葉がちがうようです。</p><p>今月の合言葉を確かめてください。</p>";
        if (r) inp.value = "";
      });
    });
  }
  // ボタンを押してもゲームの操作（タップで次へ等）が動かないようにする
  function quiet(el) {
    ["pointerdown", "mousedown", "touchstart", "keydown", "keyup"].forEach(function (t) {
      el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
  }
  // 段が変わったら、「いま使えるおまけ」の1行を書きかえる
  window.addEventListener("gh-member", function () {
    [].forEach.call(document.querySelectorAll(".gh-sup-now, .gh-mem-now"), function (n) { n.innerHTML = n.closest("[data-gh-top]") ? topNow() : nowLine(); });
    [].forEach.call(document.querySelectorAll(".gh-mem-open"), function (b) { b.textContent = openLabel(); });
    [].forEach.call(document.querySelectorAll(".gh-mem-join"), function (a) { a.hidden = !!saved(); if (a.parentNode.parentNode.classList.contains("gh-ev")) a.parentNode.classList.toggle("one", !!saved()); });
  });

  // 入口サイトの「遊んだ」の印のために、開いたゲームを覚えておく（gunhana.com/<ゲーム名>/ のときだけ。中身はゲーム名と日時だけ）
  function stamp() {
    try {
      var m = location.hostname === "gunhana.com" && location.pathname.match(/^\/([a-z0-9-]+)\//);
      if (!m || m[1] === "games") return;
      var k = "gunhana-played", o = JSON.parse(localStorage.getItem(k) || "{}") || {};
      if (!o[m[1]]) { o[m[1]] = Date.now(); localStorage.setItem(k, JSON.stringify(o)); }
    } catch (e) {}
  }

  function start() {
    stamp();
    render();
    // 結果画面をあとから作るゲームのために、目印が増えたらそのつど描く
    new MutationObserver(function () {
      if (document.querySelector("[data-gh-support]:not([data-gh-done]), [data-gh-member]:not([data-gh-done]), [data-gh-notice]:not([data-gh-done])")) render();
    }).observe(document.body, { childList: true, subtree: true });
    tell();   // ゲーム側に「段が読めるようになった」と知らせる
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
