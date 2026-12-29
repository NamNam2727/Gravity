// ==========================================
// router_test.js
// GRAVITYルーター／SDK動作テスト用モジュール
// RouterTest.html から読み込まれる本体。今後の更新はこのファイルだけ差し替える。
// ==========================================
(function () {
  'use strict';

  var style = document.createElement('style');
  style.textContent =
    'body{margin:0;padding:0;background:#1a1a2e;font-family:"Hiragino Sans",sans-serif;color:#ededed}' +
    '#app{max-width:420px;margin:0 auto;padding:20px;box-sizing:border-box}' +
    'h1{font-size:20px;text-align:center;color:#fff;border-bottom:2px solid #e94560;padding-bottom:10px}' +
    '.sec{background:#16213e;border:2px solid #0f3460;border-radius:8px;padding:15px;margin-bottom:15px}' +
    '.sec-t{font-size:13px;color:#a0a0a0;margin-bottom:10px}' +
    '.btn{background:#e94560;color:#fff;border:none;border-radius:4px;padding:12px;font-size:14px;' +
    'font-weight:bold;width:100%;cursor:pointer;margin-bottom:8px}' +
    '.btn:last-child{margin-bottom:0}' +
    '.btn:active{transform:scale(.97)}' +
    'textarea{width:100%;height:70px;padding:10px;box-sizing:border-box;background:#0f172a;color:#fff;' +
    'border:1px solid #334155;border-radius:4px;font-size:14px;resize:none;outline:none;margin-bottom:10px}' +
    '#note{font-size:11px;white-space:pre-wrap;word-break:break-all;background:#0f172a;' +
    'border:1px solid #334155;border-radius:4px;padding:10px;min-height:40px}';
  document.head.appendChild(style);

  var app = document.getElementById('app');
  var topPad = window.innerHeight >= 812 ? 98 : 74;
  app.style.paddingTop = topPad + 'px';
  app.innerHTML =
    '<h1>ルーターテスト</h1>' +
    '<div class="sec"><div class="sec-t">SDK・ユーザー情報</div>' +
      '<button class="btn" id="b-userinfo">自分のユーザー情報を取る</button></div>' +
    '<div class="sec"><div class="sec-t">画面を開く（deep link）</div>' +
      '<button class="btn" id="b-profile">なむぴょんのプロフィールを開く</button>' +
      '<button class="btn" id="b-star">AIゲーム工房（惑星）を開く</button>' +
      '<button class="btn" id="b-feed">Fall Grasリリースの投稿を開く</button>' +
      '<button class="btn" id="b-question">テスト用に投稿した質問を開く</button></div>' +
    '<div class="sec"><div class="sec-t">テキスト投稿（deep link）</div>' +
      '<textarea id="post-text">ルーターテストからの投稿だよ</textarea>' +
      '<button class="btn" id="b-post-text">投稿画面へシェア</button></div>' +
    '<div class="sec"><div class="sec-t">画像付き投稿テスト（SDK 1.0.9）Aから1つずつ試して、成功したら止めてね</div>' +
      '<button class="btn" id="b-feed-a">テストA（content＋画像dataURL）</button>' +
      '<button class="btn" id="b-feed-b">テストB（text＋画像base64のみ）</button>' +
      '<button class="btn" id="b-feed-c">テストC（text＋画像リスト）</button>' +
      '<button class="btn" id="b-feed-list">自分の投稿一覧を取る</button></div>' +
    '<div class="sec"><div class="sec-t">結果表示</div><div id="note">ここに結果が出るよ</div></div>';

  function note(msg) { document.getElementById('note').textContent = msg; }
  function show(label, value) {
    var s;
    try { s = JSON.stringify(value); } catch (e) { s = String(value); }
    note(label + ': ' + String(s).slice(0, 800));
  }
  function withTimeout(p, ms) {
    return Promise.race([p, new Promise(function (_, rej) {
      setTimeout(function () { rej(new Error('返事なし（' + ms / 1000 + '秒タイムアウト）')); }, ms);
    })]);
  }

  // ---- deep link（gravity_router.js と同じ方式） ----
  function sendToApp(command, paramObj) {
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
  document.getElementById('b-profile').onclick = function () {
    sendToApp('usercenter', { uid: 1539168218, selectedIndex: 0, web_url: 'https://www.gravity.place/user/1539168218', s: 'web', b: 'user' });
  };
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
    var text = document.getElementById('post-text').value;
    sendToApp('makefeed', {
      s: 'web', b: 'makefeed', text: String(text),
      url: 'https://www.gravity.place/share/ugcGame?id=43660',
      link: 'https://www.gravity.place/share/ugcGame?id=43660',
      shareUrl: 'https://www.gravity.place/share/ugcGame?id=43660',
      ugcGameId: '43660'
    });
  };

  // ---- SDK ----
  document.getElementById('b-userinfo').onclick = function () {
    if (!(window.AgentSDK && window.AgentSDK.user)) { note('SDKが読み込まれてないよ'); return; }
    note('取得中…');
    withTimeout(window.AgentSDK.user.getMyUserInfo(), 10000)
      .then(function (res) { show('ユーザー情報', res); })
      .catch(function (e) { note('失敗: ' + e.message); });
  };

  function makeTestImage() {
    var c = document.createElement('canvas'); c.width = 720; c.height = 720;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, 720);
    grad.addColorStop(0, '#2b1055'); grad.addColorStop(1, '#f7b267');
    g.fillStyle = grad; g.fillRect(0, 0, 720, 720);
    g.textAlign = 'center'; g.fillStyle = '#ffffff';
    g.font = '900 64px sans-serif';
    g.fillText('ルーターテスト', 360, 320);
    g.font = '700 40px sans-serif';
    g.fillText('画像投稿テスト中', 360, 400);
    return c.toDataURL('image/jpeg', 0.85);
  }
  function tryUpload(label, makePayload) {
    if (!(window.AgentSDK && window.AgentSDK.feed && window.AgentSDK.feed.uploadFeed)) {
      note('投稿機能が使えないよ（SDK 1.0.9が必要）'); return;
    }
    note(label + ' 送信中…');
    var text = document.getElementById('post-text').value;
    var dataUrl = makeTestImage();
    withTimeout(window.AgentSDK.feed.uploadFeed(makePayload(text, dataUrl)), 10000)
      .then(function (res) { show(label + ' 返事', res); })
      .catch(function (e) { note(label + ' 失敗: ' + e.message); });
  }
  document.getElementById('b-feed-a').onclick = function () {
    tryUpload('テストA', function (t, d) { return { content: t, image: d }; });
  };
  document.getElementById('b-feed-b').onclick = function () {
    tryUpload('テストB', function (t, d) { return { text: t, image: d.split(',')[1] }; });
  };
  document.getElementById('b-feed-c').onclick = function () {
    tryUpload('テストC', function (t, d) { return { text: t, images: [d] }; });
  };
  document.getElementById('b-feed-list').onclick = function () {
    if (!(window.AgentSDK && window.AgentSDK.feed && window.AgentSDK.feed.getMyFeedList)) {
      note('投稿一覧機能が使えないよ（SDK 1.0.9が必要）'); return;
    }
    note('投稿一覧 取得中…');
    withTimeout(window.AgentSDK.feed.getMyFeedList(), 10000)
      .then(function (res) { show('投稿一覧 返事', res); })
      .catch(function (e) { note('投稿一覧 失敗: ' + e.message); });
  };
})();
