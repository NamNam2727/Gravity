// ==========================================
// router_test.js v12 (2026-12-29)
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
  app.innerHTML =
    '<h1>ルーターテスト v13</h1>' +

    '<div class="sec"><div class="sec-t">① まずこれ（安全な一括テスト）</div>' +
    '<div class="desc">環境情報・使えたSDK API（ユーザー情報・ルーム一覧）・通信・保存の即時確認をまとめて調べるよ。投稿や部屋作成はしない。</div>' +
    btn('b-bulk', '▶ 安全な一括テストを実行') +
    btn('b-copy', '📋 結果ログをコピー（チャットへ貼ってね）', 'sub') +
    btn('b-clear', 'ログを消す', 'sub') +
    btn('b-marker-clear', '保存マーカーを消す（再起動テストのやり直し用）', 'sub') +
    btn('b-proxy', 'Cloudflare中継でWeb API取得（自分のプロフィール＋検索）', 'sub') +
    btn('b-feed-popup', 'ポップアップで投稿一覧（新着／人気／クリエイター）', 'sub') +
    '<div id="log"></div></div>' +

    '<div class="sec"><div class="sec-t">② 保存がアプリ再起動で残るか</div>' +
    '<div class="desc">開くたびに5種類の保存へ時刻を書き込むよ。アプリを完全に閉じて開き直した時、①の結果に出る「前回の保存」で、残った保存方法が分かる。</div></div>' +

    '<div class="sec"><div class="sec-t">③ 個別SDKテスト（使えたもの）</div>' +
    btn('b-room', '非公開ルーム作成→送信→退出（部屋を1つ作ってすぐ出る）', 'warn') +
    btn('b-score', 'スコア送信 gameOver=12345（ランキングに載るかも）', 'warn') +
    '</div>' +

    '<div class="sec"><div class="sec-t">④ 画面を開く（使えたdeep link）</div>' +
    btn('b-profile', 'プロフィール（タブ0）', 'sub') +
    btn('b-profile1', 'プロフィール（タブ1）', 'sub') +
    btn('b-profile2', 'プロフィール（タブ2）', 'sub') +
    btn('b-star', 'AIゲーム工房（惑星）', 'sub') +
    btn('b-feed', 'Fall Grasリリースの投稿', 'sub') +
    btn('b-question', '質問', 'sub') +
    '<textarea id="post-text">ルーターテストからの投稿だよ</textarea>' +
    btn('b-post-text', 'テキスト投稿画面へシェア', 'sub') +
    btn('b-postdetail', '投稿詳細 postdetail（Web版JSで発見）', 'sub') +
    btn('b-staractivity', '星イベント staractivity（Web版JSで発見）', 'sub') +
    btn('b-webview', 'アプリ内WebViewで外部ページを開く webview', 'sub') +
    btn('b-tabbar', 'タブ移動 tabbar-nav.feedc（動くけどゲームは閉じる）', 'sub') +
    '</div>' +

    '<div class="sec"><div class="sec-t">⑤ Web標準機能（使えたもの）</div>' +
    btn('b-beep', '音 WebAudio', 'sub') +
    btn('b-clip', 'クリップボード書き込み→読み取り', 'sub') +
    btn('b-photo', '写真を選ぶ（ファイル選択）', 'sub') +
    '</div>' +

    '<div class="sec"><div class="sec-t">⑥ SDK 1.0.15の新API（未確認）</div>' +
    '<div class="desc">運営ゲーム「おみくじ」が使っていた新しいSDKの保存・ランキング等が、UGCゲームでも使えるか調べるよ。</div>' +
    btn('b-sdk15', 'SDK1.0.15新APIテスト（storage/activity/checkin）', 'warn') +
    '<input type="file" id="file-in" accept="image/*" style="display:none">' +
    '</div>';

  var logEl = document.getElementById('log');
  logEl.textContent = lines.join('\n');
  log('--- ルーターテストv12 起動 ---');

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


  // ---------- ⑥ SDK 1.0.15 ----------
  document.getElementById('b-sdk15').onclick = async function () {
    log('--- SDK1.0.15テスト開始 ---');
    await new Promise(function (resolve) {
      var sc = document.createElement('script');
      sc.src = 'https://cdn.gravity.place/fe/sdk/index-1.0.15.min.js';
      sc.onload = function () { log('SDK1.0.15読み込み成功'); resolve(); };
      sc.onerror = function () { log('SDK1.0.15読み込み失敗'); resolve(); };
      document.head.appendChild(sc);
    });
    var sdk = window.AgentSDK;
    if (!sdk) { log('AgentSDKなし'); return; }
    log('AgentSDKの中身 ' + Object.keys(sdk).join(','));
    if (sdk.storage) {
      await callSdk('storage.setItemWithKey', function () { return sdk.storage.setItemWithKey({ key: 'rt_sdk15', value: 'test-' + Date.now() }); });
      await callSdk('storage.getItemWithKey', function () { return sdk.storage.getItemWithKey({ key: 'rt_sdk15' }); });
    }
    if (sdk.activity) {
      await callSdk('activity.getRankList', function () { return sdk.activity.getRankList({}); });
      await callSdk('activity.getResult', function () { return sdk.activity.getResult({}); });
    }
    if (sdk.checkin) {
      await callSdk('checkin.getOverview', function () { return sdk.checkin.getOverview(); });
    }
    log('--- SDK1.0.15テスト終了 ---');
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
  document.getElementById('b-postdetail').onclick = function () {
    sendToApp('postdetail', { feedId: '9_41721838', s: 'web', b: 'feed', qid: 147853, web_url: 'https://www.gravity.place/detail/9_41721838', text_id: '' });
  };
  document.getElementById('b-staractivity').onclick = function () {
    sendToApp('staractivity', { starId: '17638', s: 'web', b: 'star', starActivityId: '0', web_url: 'https://www.gravity.place/star/17638' });
  };
  document.getElementById('b-webview').onclick = function () {
    sendToApp('webview', { url: 'https://namnam2727.github.io/Gravity/RouterTest.html', webviewType: 'fullScreen', scene: 'test', web_url: 'https://www.gravity.place/', s: 'web', b: 'web' });
  };

  document.getElementById('b-tabbar').onclick = function () {
    var x = encodeURIComponent(JSON.stringify({ selectedIndex: 1, web_url: 'https://www.gravity.place/', b: 'web', s: 'web' }));
    var url = 'slme://tabbar-nav.feedc?0_2=' + encodeURIComponent(x);
    log('scheme送信 tabbar-nav.feedc ' + url);
    try { window.top.location.href = url; } catch (e) { log('scheme失敗 ' + errText(e)); }
  };

  // ---------- ⑤ Web標準機能 ----------
  document.getElementById('b-beep').onclick = function () {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.15;
      o.connect(g); g.connect(ctx.destination);
      if (ctx.resume) ctx.resume(); o.start(); o.stop(ctx.currentTime + 0.4);
      log('WebAudio 鳴らした state=' + ctx.state + ' sampleRate=' + ctx.sampleRate);
    } catch (e) { log('WebAudio 失敗 ' + errText(e)); }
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
  document.getElementById('b-photo').onclick = function () { log('写真選択を開く'); fileIn.click(); };
  fileIn.onchange = function () {
    var f = fileIn.files && fileIn.files[0];
    log(f ? '写真選択できた ' + f.name + ' ' + f.type + ' ' + f.size + 'バイト' : '写真選択なし');
  };
}
)();
