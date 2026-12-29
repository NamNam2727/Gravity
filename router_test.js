// ==========================================
// router_test.js v8 (2026-12-29)
// GRAVITYで何ができるか総当たり調査用。
// RouterTest.html から読み込まれる本体。更新はこのファイルの差し替えのみ。
// 使い方: ①「安全な一括テスト」を押す ②結果をコピーしてチャットへ貼る
//         ③個別ボタンは1つずつ試して、開いた画面・表示を伝える
// ==========================================
(function () {
  'use strict';

  var style = document.createElement('style');
  style.textContent =
    'body{margin:0;padding:0;background:#1a1a2e;font-family:"Hiragino Sans",sans-serif;color:#ededed}' +
    '#app{max-width:460px;margin:0 auto;padding:16px;box-sizing:border-box}' +
    'h1{font-size:20px;text-align:center;color:#fff;border-bottom:2px solid #e94560;padding-bottom:10px}' +
    '.sec{background:#16213e;border:2px solid #0f3460;border-radius:8px;padding:14px;margin-bottom:14px}' +
    '.sec-t{font-size:13px;color:#9db4d8;margin-bottom:6px;font-weight:bold}' +
    '.desc{font-size:12px;color:#a0a0a0;margin-bottom:10px;line-height:1.6}' +
    '.btn{background:#e94560;color:#fff;border:none;border-radius:4px;padding:12px;font-size:14px;' +
    'font-weight:bold;width:100%;cursor:pointer;margin-bottom:8px;text-align:left}' +
    '.btn.sub{background:#0f3460}.btn.warn{background:#8a5a00}' +
    '.btn:active{transform:scale(.98)}' +
    'textarea{width:100%;height:60px;padding:10px;box-sizing:border-box;background:#0f172a;color:#fff;' +
    'border:1px solid #334155;border-radius:4px;font-size:14px;resize:none;outline:none;margin-bottom:10px}' +
    '#log{font-size:11px;white-space:pre-wrap;word-break:break-all;background:#0f172a;' +
    'border:1px solid #334155;border-radius:4px;padding:10px;min-height:120px;max-height:60vh;overflow-y:auto}';
  document.head.appendChild(style);

  var app = document.getElementById('app');
  app.style.paddingTop = (window.innerHeight >= 812 ? 98 : 74) + 'px';

  // ---------- ログ（画面遷移しても残るよう保存） ----------
  var lines = [];
  try {
    var saved = localStorage.getItem('rt_log');
    if (saved) lines = JSON.parse(saved).slice(-200);
  } catch (e) {}
  function log(msg) {
    var t = new Date();
    var ts = ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ':' + ('0' + t.getSeconds()).slice(-2);
    lines.push('[' + ts + '] ' + msg);
    if (lines.length > 400) lines = lines.slice(-400);
    var el = document.getElementById('log');
    if (el) { el.textContent = lines.join('\n'); el.scrollTop = el.scrollHeight; }
    try { localStorage.setItem('rt_log', JSON.stringify(lines)); } catch (e) {}
  }

  // ---------- 値の要約（全フィールドの形を見る。秘密っぽい値は伏せる） ----------
  function shape(v, depth) {
    depth = depth || 0;
    if (v === null) return 'null';
    if (v === undefined) return 'undefined';
    var ty = typeof v;
    if (ty === 'number' || ty === 'boolean') return String(v);
    if (ty === 'string') return '"' + (v.length > 70 ? v.slice(0, 70) + '…(' + v.length + '文字)' : v) + '"';
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      return '[全' + v.length + '件, 先頭=' + (depth > 2 ? '…' : shape(v[0], depth + 1)) + ']';
    }
    if (ty === 'object') {
      var keys = Object.keys(v);
      if (depth > 2) return '{' + keys.join(',') + '}';
      return '{' + keys.map(function (k) {
        if (/token|password|secret|phone|email|address/i.test(k)) return k + ':***(伏せ)';
        return k + ':' + shape(v[k], depth + 1);
      }).join(', ') + '}';
    }
    return ty;
  }
  function errText(e) { return (e && e.message) ? e.message : String(e); }
  function withTimeout(p, ms) {
    return Promise.race([Promise.resolve(p), new Promise(function (_, rej) {
      setTimeout(function () { rej(new Error('返事なし（' + ms / 1000 + '秒タイムアウト）')); }, ms);
    })]);
  }
  async function callSdk(label, fn) {
    if (!fn) { log(label + ': 関数なし'); return null; }
    try {
      var res = await withTimeout(fn(), 8000);
      log(label + ': 成功 ' + shape(res));
      return res;
    } catch (e) {
      log(label + ': 失敗 ' + errText(e));
      return null;
    }
  }

  // ---------- 画面 ----------
  function btn(id, label, cls) {
    return '<button class="btn ' + (cls || '') + '" id="' + id + '">' + label + '</button>';
  }
  var candidates = [
    ['ugcgamedetail', 'ゲーム詳細の候補1 ugcgamedetail'],
    ['gamedetail', 'ゲーム詳細の候補2 gamedetail'],
    ['gamelist', 'ゲーム一覧の候補 gamelist'],
    ['ugcgamelist', 'ゲーム一覧の候補2 ugcgamelist'],
    ['voiceroomlist', '音声ルーム一覧の候補 voiceroomlist'],
    ['notificationlist', '通知の候補 notificationlist'],
    ['notificationcenter', '通知の候補2 notificationcenter'],
    ['messagelist', 'DM一覧の候補 messagelist'],
    ['chatlist', 'DM一覧の候補2 chatlist'],
    ['search', '検索の候補 search'],
    ['searchcenter', '検索の候補2 searchcenter'],
    ['rankinglist', 'ランキングの候補 rankinglist'],
    ['followlist', 'フォロー一覧の候補 followlist'],
    ['followerlist', 'フォロワー一覧の候補 followerlist'],
    ['mypage', 'マイページの候補 mypage'],
    ['setting', '設定の候補 setting'],
    ['makequestion', '質問投稿の候補 makequestion'],
    ['starlist', '星一覧の候補 starlist'],
    ['feedlist', '投稿一覧の候補 feedlist']
  ];

  app.innerHTML =
    '<h1>ルーターテスト v8</h1>' +

    '<div class="sec"><div class="sec-t">① まずこれ（安全な一括テスト）</div>' +
    '<div class="desc">環境情報・SDKの全API（読み取り系）・通信・保存の即時確認をまとめて調べるよ。投稿や部屋作成はしない。AI生成だけ、もし使えたら実際に生成が始まる可能性がある。</div>' +
    btn('b-bulk', '▶ 安全な一括テストを実行') +
    btn('b-copy', '📋 結果ログをコピー（チャットへ貼ってね）', 'sub') +
    btn('b-clear', 'ログを消す', 'sub') +
    btn('b-marker-clear', '保存マーカーを消す（再起動テストのやり直し用）', 'sub') +
    btn('b-proxy', 'Cloudflare中継でWeb API取得（自分のプロフィール＋検索）', 'sub') +
    btn('b-feed-popup', 'ポップアップで投稿一覧（新着／人気／クリエイター）', 'sub') +
    '<div id="log"></div></div>' +

    '<div class="sec"><div class="sec-t">② 保存がアプリ再起動で残るか</div>' +
    '<div class="desc">開くたびに5種類の保存へ時刻を書き込むよ。アプリを完全に閉じて開き直した時、①の結果に出る「前回の保存」で、残った保存方法が分かる。</div></div>' +

    '<div class="sec"><div class="sec-t">③ 個別SDKテスト（影響があるもの）</div>' +
    btn('b-room', '非公開ルーム作成→送信→退出（部屋を1つ作ってすぐ出る）', 'warn') +
    btn('b-upload', '画像付き投稿テストA（使えたら実際に投稿される）', 'warn') +
    btn('b-score', 'スコア送信 gameOver=12345（ランキングに載るかも）', 'warn') +
    '</div>' +

    '<div class="sec"><div class="sec-t">④ 画面を開く（既知のdeep link）</div>' +
    btn('b-profile', 'プロフィール（タブ0）', 'sub') +
    btn('b-profile1', 'プロフィール（タブ1）', 'sub') +
    btn('b-profile2', 'プロフィール（タブ2）', 'sub') +
    btn('b-star', 'AIゲーム工房（惑星）', 'sub') +
    btn('b-feed', 'Fall Grasリリースの投稿', 'sub') +
    btn('b-question', '質問', 'sub') +
    '<textarea id="post-text">ルーターテストからの投稿だよ</textarea>' +
    btn('b-post-text', 'テキスト投稿画面へシェア', 'sub') +
    btn('b-post-img', '投稿画面へ画像URL付きでシェア（付くか試す）', 'sub') +
    btn('b-postdetail', '投稿詳細 postdetail（Web版JSで発見）', 'sub') +
    btn('b-staractivity', '星イベント staractivity（Web版JSで発見）', 'sub') +
    btn('b-webview', 'アプリ内WebViewで外部ページを開く webview', 'sub') +
    btn('b-tabbar', 'タブ移動 tabbar-nav.feedc', 'sub') +
    btn('b-main-tab', 'メイン画面 main tabParent=0 tabSub=1', 'sub') +
    '</div>' +

    '<div class="sec"><div class="sec-t">⑤ 画面を開く候補の総当たり（未確認）</div>' +
    '<div class="desc">1つずつ押して、何の画面が開いたか（開かなければ「無反応」）を教えてね。押した記録はログに残るよ。</div>' +
    candidates.map(function (c, i) { return btn('b-cand-' + i, c[1], 'sub'); }).join('') +
    '</div>' +

        '<div class="sec"><div class="sec-t">⑦ 遷移コマンド名の試行（ToRanking等）</div>' +
    '<div class="desc">Web版JSで見つけたコマンド名をdeep linkとして送るよ。画面が開いたら教えてね。</div>' +
    ['ToRanking','ToGame','ToMiniGame','ToChatList','ToNotification','ToFollowList','ToMyProfile','ToSearchResultPage'].map(function(c,i){return btn('b-to-'+i, c+' を試す', 'sub');}).join('') +
    '</div>' +
    '<div class="sec"><div class="sec-t">⑥ Web標準機能（ゲームで使えるか）</div>' +
    btn('b-vibrate', '振動 vibrate', 'sub') +
    btn('b-beep', '音 WebAudio', 'sub') +
    btn('b-share', '共有シート navigator.share（キャンセル可）', 'sub') +
    btn('b-clip', 'クリップボード書き込み→読み取り', 'sub') +
    btn('b-full', '全画面表示 fullscreen', 'sub') +
    btn('b-wake', '画面を消さない wakeLock', 'sub') +
    btn('b-photo', '写真を選ぶ（ファイル選択）', 'sub') +
    '<input type="file" id="file-in" accept="image/*" style="display:none">' +
    btn('b-orient', '傾きセンサー許可（iOSの確認が出るかも）', 'warn') +
    btn('b-geo', '位置情報（許可の確認が出る）', 'warn') +
    btn('b-cam', 'カメラ／マイク（許可の確認が出る）', 'warn') +
    btn('b-open', '外部サイトを window.open（画面が離れるかも）', 'warn') +
    '</div>';

  var logEl = document.getElementById('log');
  logEl.textContent = lines.join('\n');
  log('--- ルーターテストv8 起動 ---');

  // 親（アプリ）から来るメッセージを全部記録
  window.addEventListener('message', function (e) {
    var d = e.data;
    var desc = (d && typeof d === 'object')
      ? 'type=' + d.type + ' action=' + d.action + ' keys=' + Object.keys(d).join(',')
      : String(d).slice(0, 80);
    log('親からメッセージ origin=' + e.origin + ' ' + desc);
  });
  ['visibilitychange', 'pagehide', 'pageshow', 'focus', 'blur', 'online', 'offline'].forEach(function (ev) {
    window.addEventListener(ev, function () {
      log('イベント ' + ev + (ev === 'visibilitychange' ? ' state=' + document.visibilityState : ''));
    });
  });

  // ---------- 保存マーカー（前回分を読んでから今回分を書く） ----------
  var prevMarkers = {};
  function readMarkers() {
    try { prevMarkers.localStorage = localStorage.getItem('rt_marker'); } catch (e) { prevMarkers.localStorage = 'エラー:' + errText(e); }
    try { prevMarkers.sessionStorage = sessionStorage.getItem('rt_marker'); } catch (e) { prevMarkers.sessionStorage = 'エラー:' + errText(e); }
    var m = document.cookie.match(/(?:^|; )rt_marker=([^;]*)/);
    prevMarkers.cookie = m ? decodeURIComponent(m[1]) : null;
    return Promise.all([
      new Promise(function (resolve) {
        try {
          var req = indexedDB.open('rt_test', 1);
          req.onupgradeneeded = function () { req.result.createObjectStore('kv'); };
          req.onsuccess = function () {
            try {
              var g = req.result.transaction('kv').objectStore('kv').get('marker');
              g.onsuccess = function () { prevMarkers.indexedDB = g.result || null; resolve(); };
              g.onerror = function () { prevMarkers.indexedDB = 'エラー'; resolve(); };
            } catch (e) { prevMarkers.indexedDB = 'エラー:' + errText(e); resolve(); }
          };
          req.onerror = function () { prevMarkers.indexedDB = 'エラー'; resolve(); };
        } catch (e) { prevMarkers.indexedDB = 'エラー:' + errText(e); resolve(); }
      }),
      (async function () {
        try {
          if (!window.caches) { prevMarkers.cacheAPI = '機能なし'; return; }
          var c = await caches.open('rt-test');
          var r = await c.match('./rt-marker');
          prevMarkers.cacheAPI = r ? await r.text() : null;
        } catch (e) { prevMarkers.cacheAPI = 'エラー:' + errText(e); }
      })()
    ]);
  }
  async function writeMarkers() {
    var now = new Date().toISOString();
    try { localStorage.setItem('rt_marker', now); } catch (e) {}
    try { sessionStorage.setItem('rt_marker', now); } catch (e) {}
    try { document.cookie = 'rt_marker=' + encodeURIComponent(now) + '; max-age=31536000; path=/'; } catch (e) {}
    try {
      var req = indexedDB.open('rt_test', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('kv'); };
      req.onsuccess = function () {
        try { req.result.transaction('kv', 'readwrite').objectStore('kv').put(now, 'marker'); } catch (e) {}
      };
    } catch (e) {}
    try {
      if (window.caches) {
        var c = await caches.open('rt-test');
        await c.put('./rt-marker', new Response(now));
      }
    } catch (e) {}
    return now;
  }
  var markersReady = readMarkers().then(function () {
    log('起動時チェック 前回の保存 ' + shape(prevMarkers));
    var anyPrev = Object.keys(prevMarkers).some(function (k) { return prevMarkers[k] && String(prevMarkers[k]).indexOf('エラー') !== 0; });
    if (!anyPrev) return writeMarkers().then(function (now) { log('保存マーカーを新規書き込み ' + now + '（アプリを完全に閉じて開き直してね）'); });
    log('保存マーカーは既にあるので上書きしないよ');
  });

  // ---------- 環境情報 ----------
  function envInfo() {
    var q = [];
    try {
      new URLSearchParams(location.search).forEach(function (v, k) {
        q.push(k + '=' + (v.length > 40 ? v.slice(0, 12) + '…(' + v.length + '文字)' : v));
      });
    } catch (e) {}
    var feats = {
      share: !!navigator.share, clipboard: !!navigator.clipboard, vibrate: !!navigator.vibrate,
      wakeLock: !!navigator.wakeLock, geolocation: !!navigator.geolocation,
      mediaDevices: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      serviceWorker: !!navigator.serviceWorker, notification: !!window.Notification,
      speechSynthesis: !!window.speechSynthesis,
      speechRecognition: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
      deviceOrientationEvent: !!window.DeviceOrientationEvent,
      indexedDB: !!window.indexedDB, caches: !!window.caches,
      webSocket: !!window.WebSocket, audioContext: !!(window.AudioContext || window.webkitAudioContext),
      gamepad: !!navigator.getGamepads, pointerEvents: !!window.PointerEvent
    };
    log('場所 origin=' + location.origin + ' path=' + location.pathname + ' query=[' + q.join(', ') + '] hash=' + (location.hash ? location.hash.slice(0, 40) : 'なし'));
    log('referrer=' + (document.referrer || 'なし') + ' window.name=' + (window.name || 'なし'));
    var ao = [];
    try { ao = Array.prototype.slice.call(location.ancestorOrigins || []); } catch (e) {}
    log('親フレーム ' + (window.parent === window ? 'なし（最上位）' : 'あり') + ' ancestorOrigins=[' + ao.join(', ') + '] history.length=' + history.length);
    log('画面 inner=' + window.innerWidth + 'x' + window.innerHeight + ' dpr=' + window.devicePixelRatio +
        ' touchPoints=' + navigator.maxTouchPoints + ' lang=' + navigator.language + ' online=' + navigator.onLine);
    log('UA ' + navigator.userAgent);
    log('Web機能 ' + Object.keys(feats).map(function (k) { return k + ':' + (feats[k] ? '○' : '×'); }).join(' '));
    try {
      var gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
      log('WebGL ' + (gl ? gl.getParameter(gl.VERSION) : 'なし'));
    } catch (e) { log('WebGL エラー ' + errText(e)); }
  }

  // ---------- ① 一括テスト ----------
  var myPortrait = null;
  document.getElementById('b-marker-clear').onclick = async function () {
    try { localStorage.removeItem('rt_marker'); } catch (e) {}
    try { sessionStorage.removeItem('rt_marker'); } catch (e) {}
    try { document.cookie = 'rt_marker=; max-age=0; path=/'; } catch (e) {}
    try { indexedDB.deleteDatabase('rt_test'); } catch (e) {}
    try { if (window.caches) await caches.delete('rt-test'); } catch (e) {}
    log('保存マーカーを消したよ。ゲームを開き直すと新規書き込みされる');
  };

  document.getElementById('b-proxy').onclick = async function () {
    var base = 'https://game-save-api.namnam2727.workers.dev/gravity?path=';
    var tests = [
      ['userInfoCenter', '/gravity/h5/user/userInfoCenter&a=1539168218'],
      ['searchFeedByWord', '/gravity/h5/feed/searchFeedByWord&s=0&v=13.9&word=' + encodeURIComponent('ゲーム') + '&w=402&new_last_id=&hot_last_id=']
    ];
    for (var i = 0; i < tests.length; i++) {
      try {
        var r = await fetch(base + tests[i][1]);
        var j = await r.json();
        log('中継 ' + tests[i][0] + ': HTTP ' + r.status + ' ' + shape(j));
      } catch (e) { log('中継 ' + tests[i][0] + ': 失敗 ' + errText(e)); }
    }
  };

  
  // ---------- 投稿一覧ポップアップ ----------
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  document.getElementById('b-feed-popup').onclick = async function () {
    var old = document.getElementById('feed-popup'); if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'feed-popup';
    box.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:flex;align-items:flex-end;justify-content:center';
    box.innerHTML =
      '<div style="background:#16213e;color:#ededed;width:100%;max-width:460px;max-height:86vh;border-radius:16px 16px 0 0;display:flex;flex-direction:column;overflow:hidden">' +
      '<div style="display:flex;align-items:center;gap:8px;padding:12px">' +
      '<input id="fp-word" value="ゲーム" style="flex:1;padding:10px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#fff;font-size:15px">' +
      '<button id="fp-search" style="padding:10px 14px;border:none;border-radius:8px;background:#e94560;color:#fff;font-weight:bold">検索</button>' +
      '<button id="fp-close" style="padding:10px 12px;border:none;border-radius:8px;background:#0f3460;color:#fff">閉じる</button></div>' +
      '<div style="display:flex;gap:6px;padding:0 12px 10px">' +
      ['new:新着投稿', 'hot:人気投稿', 'creators:クリエイター'].map(function (t) {
        var k = t.split(':')[0];
        return '<button data-tab="' + k + '" class="fp-tab" style="flex:1;padding:9px;border:none;border-radius:8px;background:#0f3460;color:#fff;font-weight:bold">' + t.split(':')[1] + '</button>';
      }).join('') + '</div>' +
      '<div id="fp-body" style="overflow-y:auto;padding:0 12px 16px;font-size:13px;line-height:1.5">読み込み中…</div></div>';
    document.body.appendChild(box);
    var data = null, tab = 'new';
    function feedCard(item) {
      var f = item.content_feed || item, u = f.user || {};
      var when = f.time ? new Date(f.time * 1000).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      return '<div style="background:#0f172a;border:1px solid #1e3a5f;border-radius:10px;padding:10px;margin-bottom:8px">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' +
        (u.portrait ? '<img src="' + esc(u.portrait) + '" style="width:32px;height:32px;border-radius:50%;object-fit:cover">' : '') +
        '<b>' + esc(u.name || '名無し') + '</b><span style="color:#8aa;font-size:11px">' + esc(when) + '</span></div>' +
        (f.title ? '<div style="font-weight:bold">' + esc(f.title) + '</div>' : '') +
        '<div style="white-space:pre-wrap;word-break:break-word">' + esc((f.desc || '').slice(0, 200)) + '</div>' +
        '<div style="color:#9db4d8;font-size:12px;margin-top:6px">♥ ' + (f.vote_count || 0) + '　💬 ' + (f.comment_count || 0) + (f.tags && f.tags.length ? '　#' + f.tags.map(esc).join(' #') : '') + '</div></div>';
    }
    function creatorCard(u) {
      return '<div style="background:#0f172a;border:1px solid #1e3a5f;border-radius:10px;padding:10px;margin-bottom:8px;display:flex;gap:10px">' +
        (u.portrait ? '<img src="' + esc(u.portrait) + '" style="width:48px;height:48px;border-radius:50%;object-fit:cover">' : '') +
        '<div style="flex:1;min-width:0"><b>' + esc(u.name || '名無し') + '</b>' +
        '<div style="color:#9db4d8;font-size:12px">フォロワー ' + (u.fans_count || 0) + '　投稿 ' + (u.feed_count || 0) + '</div>' +
        '<div style="white-space:pre-wrap;word-break:break-word;color:#ccc">' + esc((u.profile || '').slice(0, 120)) + '</div></div></div>';
    }
    function render() {
      box.querySelectorAll('.fp-tab').forEach(function (b) { b.style.background = b.dataset.tab === tab ? '#e94560' : '#0f3460'; });
      var body = document.getElementById('fp-body');
      if (!data) { body.textContent = '読み込み中…'; return; }
      var list = tab === 'new' ? (data.new_feed_list || []) : tab === 'hot' ? (data.hot_feed_list || []) : (data.creators || []);
      if (!list.length) { body.textContent = '何もなかったよ'; return; }
      body.innerHTML = list.map(tab === 'creators' ? creatorCard : feedCard).join('');
    }
    async function load() {
      data = null; render();
      var word = document.getElementById('fp-word').value.trim() || 'ゲーム';
      try {
        var url = 'https://game-save-api.namnam2727.workers.dev/gravity?path=/gravity/h5/feed/searchFeedByWord&s=0&v=13.9&word=' + encodeURIComponent(word) + '&w=402&new_last_id=&hot_last_id=';
        var j = await (await fetch(url)).json();
        if (j.errno !== 0) throw new Error(j.errmsg || ('errno ' + j.errno));
        data = j.data;
        log('投稿一覧ポップアップ取得成功 word=' + word + ' 新着' + (data.new_feed_list || []).length + ' 人気' + (data.hot_feed_list || []).length + ' クリエイター' + (data.creators || []).length);
      } catch (e) {
        document.getElementById('fp-body').textContent = '取得に失敗したよ: ' + errText(e);
        log('投稿一覧ポップアップ失敗 ' + errText(e));
        return;
      }
      render();
    }
    box.querySelectorAll('.fp-tab').forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; render(); }; });
    document.getElementById('fp-close').onclick = function () { box.remove(); };
    document.getElementById('fp-search').onclick = load;
    box.onclick = function (e) { if (e.target === box) box.remove(); };
    load();
  };

  document.getElementById('b-bulk').onclick = async function () {
    log('===== 一括テスト開始 =====');
    envInfo();
    await markersReady;
    log('前回の保存（アプリ再起動で残ったか） ' + shape(prevMarkers));

    var sdk = window.AgentSDK;
    if (!sdk) { log('AgentSDK: なし'); }
    else {
      var tree = Object.keys(sdk).map(function (k) {
        var v = sdk[k];
        return k + '(' + (v && typeof v === 'object' ? Object.keys(v).join(',') : typeof v) + ')';
      }).join(' ');
      log('AgentSDKの中身 ' + tree);

      var info = await callSdk('user.getMyUserInfo', sdk.user && function () { return sdk.user.getMyUserInfo(); });
      if (info && info.data) myPortrait = info.data.portrait || info.data.compress_portrait || null;
      await callSdk('room.getRoomId', sdk.room && function () { return sdk.room.getRoomId(); });
      await callSdk('room.getPublicRoomList', sdk.room && function () { return sdk.room.getPublicRoomList(); });
      await callSdk('feed.getMyFeedList', sdk.feed && function () { return sdk.feed.getMyFeedList(); });
      await callSdk('ai.getResult', sdk.ai && function () { return sdk.ai.getResult(); });

      // 検索・AI生成は、API not found でなければ引数の形を変えて試す
      var variants = [
        ['search.image', sdk.search && sdk.search.image,
          [{ keyword: '猫' }, { query: '猫' }, { prompt: '猫' }, { text: '猫' }]],
        ['ai.generate', sdk.ai && sdk.ai.generate,
          [{ prompt: '猫の絵' }, { text: '猫の絵' }, { content: '猫の絵' }]]
      ];
      for (var i = 0; i < variants.length; i++) {
        var name = variants[i][0], fn = variants[i][1], payloads = variants[i][2];
        if (!fn) { log(name + ': 関数なし'); continue; }
        for (var j = 0; j < payloads.length; j++) {
          try {
            var res = await withTimeout(fn(payloads[j]), 8000);
            log(name + ' ' + JSON.stringify(payloads[j]) + ': 成功 ' + shape(res));
            break;
          } catch (e) {
            log(name + ' ' + JSON.stringify(payloads[j]) + ': 失敗 ' + errText(e));
            if (/not found/i.test(errText(e))) break;
          }
        }
      }
    }

    // 通信まわり
    async function fetchTest(label, url) {
      try {
        var r = await withTimeout(fetch(url), 8000);
        var txt = await r.text();
        log(label + ': HTTP ' + r.status + ' ' + txt.length + '文字 先頭=' + txt.slice(0, 60).replace(/\s+/g, ' '));
      } catch (e) { log(label + ': 失敗 ' + errText(e)); }
    }
    await fetchTest('fetch GitHub Pages', 'https://namnam2727.github.io/Gravity/router_test.js');
    await fetchTest('fetch www.gravity.place プロフィール', 'https://www.gravity.place/user/1539168218');
    if (myPortrait) await fetchTest('fetch 自分のアイコン画像', myPortrait);

    // Web版GRAVITYのAPI（公開ページが使っている読み取り系）をゲーム内から呼べるか
    var apiTests = [
      ['userInfoCenter', '/gravity/h5/user/userInfoCenter?a=1539168218'],
      ['personalFeedList', '/gravity/h5/user/personalFeedList?a=1539168218&v=13.9'],
      ['feedDetailV2', '/gravity/h5/feed/feedDetailV2?v=13.9&b=9_41721838'],
      ['starDetail', '/gravity/web/star/detail?star_id=17638'],
      ['questionList', '/gravity/web/question/listByPage?page=1&page_size=5&tab=0'],
      ['searchFeedByWord', '/gravity/h5/feed/searchFeedByWord?s=0&v=13.9&word=' + encodeURIComponent('猫') + '&w=' + window.innerWidth]
    ];
    for (var ai = 0; ai < apiTests.length; ai++) {
      await fetchTest('WebAPI api.gravity.place ' + apiTests[ai][0], 'https://api.gravity.place' + apiTests[ai][1]);
      await fetchTest('WebAPI www.gravity.place ' + apiTests[ai][0], 'https://www.gravity.place' + apiTests[ai][1]);
    }

    log('===== 一括テスト終了。結果をコピーして貼ってね =====');
  };

  document.getElementById('b-copy').onclick = async function () {
    var text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      log('コピーできたよ（' + text.length + '文字）');
    } catch (e) {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) {}
      ta.remove();
      log(ok ? 'コピーできたよ（旧方式）' : 'コピー失敗。ログを長押しで選んでコピーしてね');
    }
  };
  document.getElementById('b-clear').onclick = function () {
    lines = [];
    try { localStorage.removeItem('rt_log'); } catch (e) {}
    log('ログを消したよ');
  };

  // ---------- ③ 個別SDK ----------
  document.getElementById('b-room').onclick = async function () {
    var sdk = window.AgentSDK;
    if (!sdk || !sdk.room) { log('room系: SDKなし'); return; }
    log('--- ルームテスト開始 ---');
    try {
      sdk.room.receiveMessage(function (payload) { log('room受信 ' + shape(payload)); });
      log('room.receiveMessage: 登録した');
    } catch (e) { log('room.receiveMessage: 失敗 ' + errText(e)); }
    var created = await callSdk('room.create(非公開,max2)', function () {
      return sdk.room.create({ max_players: 2, room_permission: 1 });
    });
    if (!created) return;
    await callSdk('room.getRoomId(作成後)', function () { return sdk.room.getRoomId(); });
    await callSdk('room.sendMessage', function () {
      return sdk.room.sendMessage({ message: JSON.stringify({ type: 'rt_test', text: 'hello' }) });
    });
    await new Promise(function (r) { setTimeout(r, 2000); });
    await callSdk('room.exit', function () { return sdk.room.exit(); });
    log('--- ルームテスト終了 ---');
  };

  function makeTestImage() {
    var c = document.createElement('canvas'); c.width = 720; c.height = 720;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, 720);
    grad.addColorStop(0, '#2b1055'); grad.addColorStop(1, '#f7b267');
    g.fillStyle = grad; g.fillRect(0, 0, 720, 720);
    g.textAlign = 'center'; g.fillStyle = '#fff';
    g.font = '900 64px sans-serif'; g.fillText('ルーターテスト', 360, 360);
    return c.toDataURL('image/png');
  }
  document.getElementById('b-upload').onclick = function () {
    var sdk = window.AgentSDK;
    if (!sdk || !sdk.feed) { log('uploadFeed: SDKなし'); return; }
    callSdk('feed.uploadFeed A', function () {
      return sdk.feed.uploadFeed({ content: document.getElementById('post-text').value, image: makeTestImage() });
    });
  };
  document.getElementById('b-score').onclick = function () {
    try {
      window.parent.postMessage({ type: 'gameOver', score: 12345 }, '*');
      log('gameOver score=12345 を親へ送った（反応は画面で確認してね）');
    } catch (e) { log('gameOver送信失敗 ' + errText(e)); }
  };

  // ---------- deep link ----------
  function sendToApp(command, paramObj) {
    log('deep link送信 ' + command + ' ' + JSON.stringify(paramObj));
    var innerUrl = command + '?0=' + encodeURIComponent(JSON.stringify(paramObj));
    var deepLink = 'slme://internal?type=5&ani=1&url=' + encodeURIComponent(innerUrl);
    try {
      window.top.location.href = deepLink;
    } catch (e) {
      var i = document.createElement('iframe');
      i.style.cssText = 'position:absolute;width:0;height:0;opacity:0';
      i.src = deepLink;
      document.body.appendChild(i);
      setTimeout(function () { i.remove(); }, 5000);
    }
  }
  function profile(tab) {
    sendToApp('usercenter', { uid: 1539168218, selectedIndex: tab, web_url: 'https://www.gravity.place/user/1539168218', s: 'web', b: 'user' });
  }
  document.getElementById('b-profile').onclick = function () { profile(0); };
  document.getElementById('b-profile1').onclick = function () { profile(1); };
  document.getElementById('b-profile2').onclick = function () { profile(2); };
  document.getElementById('b-star').onclick = function () {
    sendToApp('stardetail', { starId: 17638, s: 'web', b: 'star', web_url: 'https://www.gravity.place/star/17638' });
  };
  document.getElementById('b-feed').onclick = function () {
    sendToApp('feeddetail', { id: '9_41721838', s: 'web', b: 'feed', web_url: 'https://www.gravity.place/detail/9_41721838' });
  };
  document.getElementById('b-question').onclick = function () {
    sendToApp('hotquestiondetail', { qid: '147853', s: 'web', b: 'ask_feed', selectedIndex: 0, web_url: 'https://www.gravity.place/ask-feed/147853' });
  };
  document.getElementById('b-post-text').onclick = function () {
    sendToApp('makefeed', {
      s: 'web', b: 'makefeed', text: document.getElementById('post-text').value,
      url: 'https://www.gravity.place/share/ugcGame?id=43660',
      link: 'https://www.gravity.place/share/ugcGame?id=43660',
      shareUrl: 'https://www.gravity.place/share/ugcGame?id=43660',
      ugcGameId: '43660'
    });
  };
  document.getElementById('b-post-img').onclick = async function () {
    // 画像URLを色々なキー名で渡して、投稿画面に画像が付くか見る
    if (!myPortrait && window.AgentSDK && window.AgentSDK.user) {
      var info = await callSdk('user.getMyUserInfo(画像URL取得用)', function () { return window.AgentSDK.user.getMyUserInfo(); });
      if (info && info.data) myPortrait = info.data.portrait || info.data.compress_portrait || null;
    }
    var img = myPortrait || 'https://namnam2727.github.io/Gravity/router_test.js';
    log('makefeed画像URLテスト 画像=' + img);
    sendToApp('makefeed', {
      s: 'web', b: 'makefeed', text: document.getElementById('post-text').value,
      image: img, imageUrl: img, image_url: img, images: [img], photo: img, pic: img,
      url: 'https://www.gravity.place/share/ugcGame?id=43660',
      ugcGameId: '43660'
    });
  };
  document.getElementById('b-postdetail').onclick = function () {
    sendToApp('postdetail', { feedId: '9_41721838', s: 'web', b: 'feed', qid: 147853, web_url: 'https://www.gravity.place/detail/9_41721838', text_id: '' });
  };
  document.getElementById('b-staractivity').onclick = function () {
    sendToApp('staractivity', { starId: '17638', s: 'web', b: 'star', starActivityId: '0', web_url: 'https://www.gravity.place/star/17638' });
  };
  document.getElementById('b-webview').onclick = function () {
    sendToApp('webview', { url: 'https://namnam2727.github.io/Gravity/RouterTest.html', webviewType: 'fullScreen', scene: 'test', web_url: 'https://www.gravity.place/', s: 'web', b: 'web' });
  };
  function rawScheme(label, url) {
    log('scheme送信 ' + label + ' ' + url);
    try { window.top.location.href = url; } catch (e) { log('scheme失敗 ' + errText(e)); }
  }
  document.getElementById('b-tabbar').onclick = function () {
    var x = encodeURIComponent(JSON.stringify({ selectedIndex: 1, web_url: 'https://www.gravity.place/', b: 'web', s: 'web' }));
    rawScheme('tabbar-nav.feedc', 'slme://tabbar-nav.feedc?0_2=' + encodeURIComponent(x));
  };
  document.getElementById('b-main-tab').onclick = function () {
    rawScheme('main', 'slme://gravity.creativeappnow.com/main?tabParent=0&tabSub=1');
  };
  candidates.forEach(function (c, i) {
    document.getElementById('b-cand-' + i).onclick = function () {
      sendToApp(c[0], {
        s: 'web', b: c[0], uid: 1539168218, id: '43660', ugcGameId: '43660',
        web_url: 'https://www.gravity.place/share/ugcGame?id=43660'
      });
    };
  });


  ['ToRanking','ToGame','ToMiniGame','ToChatList','ToNotification','ToFollowList','ToMyProfile','ToSearchResultPage'].forEach(function (c, i) {
    document.getElementById('b-to-' + i).onclick = function () {
      sendToApp(c, { s: 'web', b: c, uid: 1539168218, id: '43660', ugcGameId: '43660', gameId: '43660', web_url: 'https://www.gravity.place/share/ugcGame?id=43660' });
    };
  });

  // ---------- ⑥ Web標準機能 ----------
  document.getElementById('b-vibrate').onclick = function () {
    try { log('vibrate 結果=' + navigator.vibrate([200, 100, 200])); }
    catch (e) { log('vibrate 失敗 ' + errText(e)); }
  };
  document.getElementById('b-beep').onclick = function () {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.15;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.4);
      log('WebAudio 鳴らした state=' + ctx.state + ' sampleRate=' + ctx.sampleRate);
    } catch (e) { log('WebAudio 失敗 ' + errText(e)); }
  };
  document.getElementById('b-share').onclick = async function () {
    if (!navigator.share) { log('navigator.share: 機能なし'); return; }
    try {
      await navigator.share({ title: 'ルーターテスト', text: '共有テスト', url: 'https://www.gravity.place/share/ugcGame?id=43660' });
      log('navigator.share: 完了');
    } catch (e) { log('navigator.share: ' + errText(e)); }
  };
  document.getElementById('b-clip').onclick = async function () {
    if (!navigator.clipboard) { log('clipboard: 機能なし'); return; }
    try {
      await navigator.clipboard.writeText('ルーターテスト clipboard');
      log('clipboard 書き込み成功');
      var t = await navigator.clipboard.readText();
      log('clipboard 読み取り成功: ' + t);
    } catch (e) { log('clipboard 失敗 ' + errText(e)); }
  };
  document.getElementById('b-full').onclick = async function () {
    try {
      await document.documentElement.requestFullscreen();
      log('fullscreen 成功');
    } catch (e) { log('fullscreen 失敗 ' + errText(e)); }
  };
  document.getElementById('b-wake').onclick = async function () {
    if (!navigator.wakeLock) { log('wakeLock: 機能なし'); return; }
    try {
      var lock = await navigator.wakeLock.request('screen');
      log('wakeLock 成功 released=' + lock.released);
    } catch (e) { log('wakeLock 失敗 ' + errText(e)); }
  };
  var fileIn = document.getElementById('file-in');
  document.getElementById('b-photo').onclick = function () { log('写真選択を開く'); fileIn.click(); };
  fileIn.onchange = function () {
    var f = fileIn.files && fileIn.files[0];
    log(f ? '写真選択できた ' + f.name + ' ' + f.type + ' ' + f.size + 'バイト' : '写真選択なし');
  };
  document.getElementById('b-orient').onclick = async function () {
    try {
      if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) {
        log('傾き許可 結果=' + await DeviceOrientationEvent.requestPermission());
      } else log('傾き許可: 許可手続きなし（そのまま使える形）');
      var got = false;
      var handler = function (e) {
        if (!got && e.alpha !== null) { got = true; log('傾き値 alpha=' + e.alpha + ' beta=' + e.beta + ' gamma=' + e.gamma); }
      };
      window.addEventListener('deviceorientation', handler);
      setTimeout(function () { if (!got) log('傾き値: 3秒待っても来なかった'); }, 3000);
    } catch (e) { log('傾き 失敗 ' + errText(e)); }
  };
  document.getElementById('b-geo').onclick = function () {
    if (!navigator.geolocation) { log('位置情報: 機能なし'); return; }
    navigator.geolocation.getCurrentPosition(
      function (p) { log('位置情報 成功 精度=' + Math.round(p.coords.accuracy) + 'm（座標は伏せる）'); },
      function (e) { log('位置情報 失敗 code=' + e.code + ' ' + e.message); },
      { timeout: 10000 }
    );
  };
  document.getElementById('b-cam').onclick = async function () {
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { log('カメラ/マイク: 機能なし'); return; }
    try {
      var stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      log('カメラ/マイク 成功 tracks=' + stream.getTracks().map(function (t) { return t.kind; }).join(','));
      stream.getTracks().forEach(function (t) { t.stop(); });
      log('カメラ/マイク すぐ停止した');
    } catch (e) { log('カメラ/マイク 失敗 ' + errText(e)); }
  };
  document.getElementById('b-open').onclick = function () {
    log('window.open を試す');
    var w = window.open('https://example.com/', '_blank');
    log('window.open 結果=' + (w ? '開いた' : 'null（ブロック）'));
  };
})();
