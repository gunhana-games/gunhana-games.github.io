/* ============================================================
   ぐんはなゲームズ 共通の応援欄（OFUSE）
   ・全部のゲームがこの1ファイルを読む（https://gunhana.com/gunhana-support.js）
     → ここを直せば、全ゲームの応援欄が一度に変わる
   ・ゲーム側は、結果画面の出したい場所に <div data-gh-support></div> を置き、
     </body> の前で <script src="https://gunhana.com/gunhana-support.js" defer></script> を読むだけ
   ・SUPPORTERS … 結果画面に載せるニックネーム（550円以上の応援で、レターに「載せてOK」と書いてくれた人だけ。0円のレターは載せない）
   ============================================================ */
(function () {
  var SUPPORTERS = [];   // 例：["ねこまる", "たこやき"]
  var LETTER = "https://ofuse.me/gunhana_games/letter";

  var css = ""
    + ".gh-support{box-sizing:border-box;width:100%;max-width:340px;margin:10px auto 0;padding:8px 10px;border:2px dashed rgba(255,138,61,.55);border-radius:14px;background:rgba(255,255,255,.85);color:#5c5248;text-align:center;font-size:12px;line-height:1.55;font-weight:400;letter-spacing:0;text-shadow:none;}"
    + ".gh-support *{box-sizing:border-box;}"
    + ".gh-support p{margin:0!important;padding:0!important;font-size:12px!important;line-height:1.55!important;word-break:auto-phrase;}"   // 1文＝1行。幅が足りないときも文節の切れ目で折り返す
    + ".gh-support .gh-sup-btn{display:inline-block;margin:6px 0 2px;padding:7px 16px;border-radius:999px;background:#ff8a3d;color:#fff;font-weight:800;font-size:13px;text-decoration:none;box-shadow:0 3px 0 #d4691f;white-space:nowrap;}"
    + ".gh-support .gh-sup-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #d4691f;}"
    + ".gh-support .gh-sup-names{margin-top:5px;text-align:center;}"
    + ".gh-support .gh-sup-names b{color:#d4691f;font-size:10px;margin-right:4px;}"
    + ".gh-support .gh-sup-names span{display:inline-block;margin:0 4px;color:#3a332c;font-weight:700;}"
    + ".gh-support .gh-sup-wish{margin-top:4px;font-size:10.5px;color:#8a8076;}"
    + ".gh-support .gh-sup-wish p{font-size:10.5px!important;}";

  function esc(s) { return String(s).replace(/[<>&"]/g, ""); }

  function html() {
    // 名前が載ったあとも、「550円以上で載ります」の案内は出し続ける
    var names = (SUPPORTERS.length
      ? '<div class="gh-sup-names"><b>制作サポーター</b>' + SUPPORTERS.map(function (n) { return "<span>" + esc(n) + " さん</span>"; }).join("") + "</div>"
      : "")
      + '<div class="gh-sup-wish"><p>550円以上の応援で、お名前を載せます。</p><p>載せてOKの方は、レターに書いてね。</p></div>';
    // 文章は1文ずつ <p> に分けて、1行ずつ読めるようにする
    return '<p>このゲームは無料です。</p><p>応援してもらえると、次のゲームが作れます。</p>'
      + '<a class="gh-sup-btn" href="' + LETTER + '" target="_blank" rel="noopener">♥ 1回応援する</a>'
      + names;
  }

  function render() {
    var spots = document.querySelectorAll("[data-gh-support]");
    if (!spots.length) return;
    if (!document.getElementById("gh-support-css")) {
      var st = document.createElement("style");
      st.id = "gh-support-css"; st.textContent = css;
      document.head.appendChild(st);
    }
    [].forEach.call(spots, function (el) {
      if (el.getAttribute("data-gh-done")) return;
      el.setAttribute("data-gh-done", "1");
      el.classList.add("gh-support");
      el.innerHTML = html();
      // アクセス解析（各ゲームの ghTrack）があれば「応援ボタンが押された」を数える
      el.querySelector(".gh-sup-btn").addEventListener("click", function (e) {
        e.stopPropagation();
        if (window.ghTrack) window.ghTrack("support", { type: "once" });
      });
      // ボタンを押してもゲームの操作（タップで次へ等）が動かないようにする
      ["pointerdown", "mousedown", "touchstart"].forEach(function (t) {
        el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
      });
    });
  }

  function start() {
    render();
    // 結果画面をあとから作るゲームのために、目印が増えたらそのつど描く
    new MutationObserver(function () {
      if (document.querySelector("[data-gh-support]:not([data-gh-done])")) render();
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
