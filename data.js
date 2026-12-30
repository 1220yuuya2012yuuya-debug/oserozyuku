/* ============================================================================
1. DATA LAYER（設定・Step 1レッスン・Step 2カリキュラム・ドリル）
   ============================================================================ */

const EMPTY = 0;
const BLACK = 1;
const WHITE = 2;

const APP_CONFIG = {
  corners: [
    { corner: [0, 0], x: [1, 1], c: [[0, 1], [1, 0]] },
    { corner: [0, 7], x: [1, 6], c: [[0, 6], [1, 7]] },
    { corner: [7, 0], x: [6, 1], c: [[6, 0], [7, 1]] },
    { corner: [7, 7], x: [6, 6], c: [[6, 7], [7, 6]] }
  ],
  posWeights: [
    [120, -25,  15,   5,   5,  15, -25, 120],
    [-25, -45,  -5,  -5,  -5,  -5, -45, -25],
    [ 15,  -5,  12,   3,   3,  12,  -5,  15],
    [  5,  -5,   3,   2,   2,   3,  -5,   5],
    [  5,  -5,   3,   2,   2,   3,  -5,   5],
    [ 15,  -5,  12,   3,   3,  12,  -5,  15],
    [-25, -45,  -5,  -5,  -5,  -5, -45, -25],
    [120, -25,  15,   5,   5,  15, -25, 120]
  ],
  bookWarnSizeBytes: 30 * 1024 * 1024,      // 30MB超で注意表示
  bookMaxPersistBytes: 50 * 1024 * 1024,    // 50MB超はIndexedDB保存をスキップ（メモリ動作）
  bookExtremeSizeBytes: 150 * 1024 * 1024   // 150MB超は読み込み前に確認
};

/* ---------- Step 2：初級者向けカリキュラム（全9ブロック） ---------- */
const STEP2_CURRICULUM = {
  step: 2,
  title: "Step 2：初級者向け（全9ブロック）",
  storageKey: "othello_step2_progress_v1",
  blocks: [
    {
      id: "block-1",
      number: 1,
      title: "中割り（続き）",
      status: "ready",
      description: "むき出しになる悪い中割り・例外・大量取り・多方向返し・開放度理論を学び、実践10問で定着させます。",
      cpuPractice: {
        buttonLabel: "学んだことを試してCPUと対戦する",
        bannerText: "ブロック1目標：むき出しになりにくい中割り・開放度を意識して打ってみよう",
        level: 2,
        showLiberty: true,
        showMobility: true
      },
      units: [
        {
          id: "unit-1-1",
          code: "1-1",
          title: "初心者レベルの中割りを更に磨く、色々な中割り",
          sourceUrl: "https://bassy84.net/othello-nakawari-hatten.html",
          cards: [
            {
              id: "u1-1-c1",
              heading: "導入",
              body: "Step1初心者向けで中割りの基礎を学んだ。Step2でも中割りを続けるのは、「中割りっぽく見えて実は悪手」「たくさん石を取るのに好手」など奥深い打ち方があるから。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u1-1-c2",
              heading: "この章で学ぶ5タイプ",
              body: "",
              bullets: [
                "返した石の一部がむき出しになる、悪い中割り（地中を掘り進むモグラが途中で地表に顔を出すイメージ）",
                "むき出しになっても好手となる中割り（少し先読みが必要になることが多い）",
                "大量取りの中割り（5石取っても綺麗に内部を掘り進んでいれば好手になり得る）",
                "2方向返し（3方向返し）の中割り（ただし多方向返すほど石が大きく増えるので盤面変化に注意）",
                "開放度理論を用いた中割り（見た目ではなく数値で評価する考え方。ざっくり概念だけ押さえればOK）"
              ],
              listType: "ol",
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u1-1-c3",
              heading: "相手の視点・予告",
              body: "「相手に中割りされてはいけない。」こちらが使う中割りは相手も狙ってくる。例：大量取りの中割りの局面で、もし黒番ならc4（d5だけ返す良い中割り）がある。白はe2で中割りすると同時にe6を白に変えることで、黒のc4を打てなくしている（Step3中級編「消去」で詳しく扱う）。今は「へぇーそうだったのか」くらいでOK。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["黒c4", "d5", "e6", "白e2"],
              focusText: "注目: 黒c4、d5、e6、白e2"
            }
          ]
        },
        {
          id: "unit-1-2",
          code: "1-2",
          title: "悪い中割り（むき出し型）",
          sourceUrl: "https://bassy84.net/othello-nakawari-tyuui.html",
          cards: [
            {
              id: "u1-2-c1",
              heading: "前提",
              body: "相手の実力が上がると（例：ネット対人戦で近いレート帯になると）、相手も当然中割りを狙ってくる。だから相手に容易に中割りをされないよう考えて打つ必要がある。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u1-2-c2",
              heading: "例1：黒b3の失敗と「返し戻し」",
              body: "黒がb3で中割りしたつもりが、返した石の一部（右下）が左下側（c6側）にむき出しになり、白にc6で中割りの反撃を許した。このように自分の着手によって相手に中割りできる手を与えてしまうことを「返し戻し」（『現代オセロの最新理論』記載用語）とも言う。もしc6が埋まっていれば反撃を受けず黒b3は好手になる。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["黒b3", "反撃: 白c6"],
              focusText: "注目: 黒b3 → 反撃: 白c6"
            },
            {
              id: "u1-2-c3",
              heading: "例2：f7 vs g6 の比較",
              body: "f7は返したe6・d5の2石とも綺麗に囲まれており好手。一方g6は返したf5・e4のうちe4がf3方向にむき出しになり、次の白がf3に打ててしまうため悪手。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["好手: f7", "悪手: g6", "反撃: 白f3"],
              focusText: "注目: 好手: f7 ／ 悪手: g6 → 反撃: 白f3"
            },
            {
              id: "u1-2-c4",
              heading: "まとめ：なぜ悪手か",
              body: "自分が打つと石が増えて打てる場所が減るのに、相手に返し戻しを許すと相手はあまり自分の石を増やさずに反撃できる。打てる箇所数が多いほど有利なのに、相手へ打てる場所をわざわざ献上することになる。ただし「絶対にむき出しを作ってはいけない」わけではなく、例外を次単元で学ぶ。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            }
          ]
        },
        {
          id: "unit-1-3",
          code: "1-3",
          title: "むき出しでも良い中割り",
          sourceUrl: "https://bassy84.net/othello-nakawari-mukidasiok.html",
          cards: [
            {
              id: "u1-3-c1",
              heading: "例外①：むき出し部分に相手が打てない",
              body: "d5はc6側がむき出しだが、d5〜f3がすべて黒で白が挟む石がないため、白はc6に打てない。すぐには反撃されず良い中割りになり得る。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["黒b3", "返る石: c4・d5", "むき出し先: c6"],
              focusText: "注目: 黒b3（返る石: c4・d5 ／ むき出し先: c6）"
            },
            {
              id: "u1-3-c2",
              heading: "ちょっと応用編：今はさらっと読みでOK",
              body: "即座にc6へ打てない局面でも、白が別の手（例：中割りの好手g4）を打つことで次の番に白c6が可能になるパターンもある。このように別の手経由で反撃を作られるなら黒b3はあまり良くない。この局面では、白の好手g4は黒にとっても中割りなので先に黒がg4を取る方が正解。現段階では「すぐ相手が打てなければとりあえず打ってみよう」くらいの意識でOK。",
              bullets: null,
              listType: null,
              collapsible: true,
              collapsibleTitle: "ちょっと応用編：今はさらっと読みでOK（タップで開閉）",
              turn: BLACK,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["黒b3", "白g4", "白c6"],
              focusText: "注目: 黒b3 → 白g4 → 白c6"
            },
            {
              id: "u1-3-c3",
              heading: "例外②：元々相手が打てる場所だった",
              body: "黒b3によってd5がc6側にむき出しになっても、b3を打つ前からすでに白はc6に打てていた。この場合、相手の手数が増えないので悪い手になりにくい（他の要素もあるので一概に好手とは限らないが、相手の手数を増やすよりは相対的に良い）。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["黒b3", "返る石: c4・d5", "白c6"],
              focusText: "注目: 黒b3（返る石: c4・d5 ／ 白c6）"
            },
            {
              id: "u1-3-c4",
              heading: "まとめ",
              body: "①むき出し箇所に相手が打てないならとりあえずOK、②元々相手が打てる場所だったならそれほど悪くない。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            }
          ]
        },
        {
          id: "unit-1-4",
          code: "1-4",
          title: "着手場所付近が、むき出しになる中割りの良し悪し",
          sourceUrl: "https://bassy84.net/nakawari-nemotomukidasi.html",
          cards: [
            {
              id: "u1-4-c1",
              heading: "よくある疑問・形",
              body: "オセロは「着手した石」と「返す石」がある。特に返した石のうち着手石の隣の石が着手方向にむき出しになる形は実戦でよく起きる。例：白b4でc4・d4を返し、c4が1つ上のb3側にむき出しになる。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["白b4", "返る石: c4・d4", "むき出し先: b3"],
              focusText: "注目: 白b4（返る石: c4・d4 ／ むき出し先: b3）"
            },
            {
              id: "u1-4-c2",
              heading: "良くない中割り",
              body: "元々黒はb3に打てなかったのに、白b4で黒がb3に打てるようになり、しかも黒に中割りで反撃されるパターン。相手の手数を増やし、さらに好手を与えてしまうのでNG。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["白b4", "黒b3"],
              focusText: "注目: 白b4 → 反撃: 黒b3"
            },
            {
              id: "u1-4-c3",
              heading: "良い中割り①：相手がすぐ打てない",
              body: "同じ白b4でも、黒がすぐb3に打てない形なら相手の手数を増やさないので良い中割りになりやすい。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["白b4", "b3"],
              focusText: "注目: 白b4（黒はすぐb3に打てない）"
            },
            {
              id: "u1-4-c4",
              heading: "良い中割り②：打てるが相手にとって悪手",
              body: "同じ白b4で黒がb3に打てるようになっても、黒b3がb列を丸々取る手になる場合。b列が黒一色だとa列の辺に黒から打てなくなり手数が減るため、黒b3は「打てるが悪手（価値の低い手）」。反撃にならないので白b4は良い手。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["白b4", "黒b3", "b列", "a列"],
              focusText: "注目: 白b4 → 黒b3（b列・a列）"
            },
            {
              id: "u1-4-c5",
              heading: "まとめ",
              body: "着手石の隣がむき出しになっても、①相手に好手（中割り等）として打たれるならダメ、②相手が打てないならOK、③相手は打てるが大量に壁を作る悪手ならOK。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            }
          ]
        },
        {
          id: "unit-1-5",
          code: "1-5",
          title: "大量取りの中割り",
          sourceUrl: "https://bassy84.net/othello-nakawari-tairyou.html",
          cards: [
            {
              id: "u1-5-c1",
              heading: "原則と例外",
              body: "初心者の大量取りは手当たり次第で自分の石が増えすぎ、中盤以降に打てる場所がなくなり逆転負けしやすい。しかし「中割りを利用した大量取り」なら好手になり得る。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u1-5-c2",
              heading: "好手の例：黒c7",
              body: "黒c7（右上方向に3石返し）。多く取っても、返した石がすべて内側できれいに囲まれていれば好手になることが結構ある。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["黒c7"],
              focusText: "注目: 黒c7（右上方向に3石返し）"
            },
            {
              id: "u1-5-c3",
              heading: "比較：初心者のNG大量取り",
              body: "同じ3石返しでも、e5・f5・g5 のように返した石の周囲がたくさん空いている手は、中割りではなく相手の打てる数を増やすだけの悪手。打ってはいけない。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["e5", "f5", "g5"],
              focusText: "注目: e5・f5・g5"
            },
            {
              id: "u1-5-c4",
              heading: "一部むき出しの例：白f7",
              body: "白f7（返る石: e6・d5・c4 の3石返し）。c4がb5側にむき出しだが、黒はb5に打てないため白f7自体は悪くない手。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["白f7", "返る石: e6・d5・c4", "むき出し先: b5"],
              focusText: "注目: 白f7（返る石: e6・d5・c4 ／ むき出し先: b5）"
            },
            {
              id: "u1-5-c5",
              heading: "注意点",
              body: "中割りでも何度も大量取りを連発し過ぎるのは良くない。石の壁が分厚くなり、自分の打てる箇所数がどんどん減ってしまう（そもそも好手の大量中割り自体が減ってくる）。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            }
          ]
        },
        {
          id: "unit-1-6",
          code: "1-6",
          title: "2方向返し（3方向返し）の中割り",
          sourceUrl: "https://bassy84.net/othello-2houkounakawari.html",
          cards: [
            {
              id: "u1-6-c1",
              heading: "考え方",
              body: "Step1では1方向返しを基本としたが、2方向・3方向返しでも「返した石が囲まれていれば」好手になり得る。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u1-6-c2",
              heading: "2方向返しの例：白b5",
              body: "白b5（返る石: c4・c5 の2石）。2方向ともきれいに囲まれており、1方向の中割りと同じく好手になりやすい。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["白b5", "返る石: c4・c5"],
              focusText: "注目: 白b5（返る石: c4・c5）"
            },
            {
              id: "u1-6-c3",
              heading: "2方向返し＋大量取りの例",
              body: "上方向: e6・e5・e4、左上方向: d6・c5・b4（計6石返し）。返した石は囲まれている。厳密にはe6がf7方向にむき出しだが、白f7はむき出し過ぎる悪手なのでほぼ気にならない（白d8のような手には黒f8で対応可能）。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["上方向: e6・e5・e4", "左上方向: d6・c5・b4"],
              focusText: "注目: 上方向: e6・e5・e4 ／ 左上方向: d6・c5・b4"
            },
            {
              id: "u1-6-c4",
              heading: "3方向返しの例：黒e7",
              body: "黒e7（返る石: d6・e6・f6 の3石）。e6はf7方向、f6はf7・g7方向にむき出しだが、白f7は良いとは言えない手、g7はX打ち（悪手）なので反撃の心配はしなくて大丈夫。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["黒e7", "返る石: d6・e6・f6"],
              focusText: "注目: 黒e7（返る石: d6・e6・f6）"
            },
            {
              id: "u1-6-c5",
              heading: "注意点",
              body: "1方向＜2方向＜3方向と返す方向が増えるほど基本的には悪手になりやすい。1方向返しと2方向返しの両方打てるなら、例外もあるがまず1方向から検討すること。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            }
          ]
        },
        {
          id: "unit-1-7",
          code: "1-7",
          title: "中割りを数値化して考える「開放度理論」",
          sourceUrl: "https://bassy84.net/othello-kaihoudo.html",
          cards: [
            {
              id: "u1-7-c1",
              heading: "位置づけ",
              body: "返した石の「囲まれている／むき出し」を見た目ではなく数値で判断する理系的な考え方。慣れれば計算せず一瞬で分かるようになるので、参考程度・検証用に押さえればOK（実戦で毎回数える必要はない）。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u1-7-c2",
              heading: "求め方",
              body: "着手によって返した石を1つずつ見て、各石の周囲1マス（8方向）にある空きマスの数を数え、すべて合計した値が「開放度」。最小は0（＝きれいに囲まれている）で、数値が小さいほど好手になりやすく、大きいほど相手に手数を渡す悪手になりやすい。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u1-7-c3",
              heading: "具体例①・②の比較：白番",
              body: "",
              bullets: [
                "① f3：返した石は e4 の1石のみ。e4の周囲の空き＝0 → 開放度 0（最小・最善。きれいに囲まれている）",
                "② e2：返した石は e3・e4 の2石。e3＝2、e4＝1 → 2＋1＝開放度 3"
              ],
              listType: "ul",
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["白f3（e4）", "白e2（e3・e4）"],
              focusText: "注目: 白f3（返る石: e4） vs 白e2（返る石: e3・e4）"
            },
            {
              id: "u1-7-c4",
              heading: "具体例③：初心者の大量取り c1",
              body: "返す石は c2・c3・c4・d2・e3・f4 の6石。周囲の空きは c2:3、c3:1、c4:0、d2:3、e3:3、f4:2 → 合計 開放度 12。返した白石の周りが空きだらけで黒の手数が激増し、自分が不利になる。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: ["白c1", "c2", "c3", "c4", "d2", "e3", "f4"],
              focusText: "注目: 白c1（返る石: c2・c3・c4・d2・e3・f4）"
            }
          ]
        }
      ],
      practice: {
        id: "practice-1",
        title: "初級中割り・実践問題No.1",
        sourceUrl: "https://bassy84.net/nakawarimondai-syokyu1.html",
        questions: [
          {
            id: "p1-1",
            code: "1-1",
            title: "問題 1-1",
            turn: WHITE,
            note: null,
            board: null,
            moves: null,
            highlights: null,
            answer: "g6",
            highlightCoords: ["g6"],
            explanation: "3石返しの中割り。左上方向にズバっと取りますが、返した石はすべて囲まれています。相手に反撃もされない、キレイな中割りです。"
          },
          {
            id: "p1-2",
            code: "1-2",
            title: "問題 1-2",
            turn: BLACK,
            note: null,
            board: null,
            moves: null,
            highlights: null,
            answer: "g4",
            highlightCoords: ["g4", "f4", "g3"],
            explanation: "3石返しの中割り。左方向にズバっと取りますが、返した石はきれいに囲まれています。f4の右上（g3）は空いていますが、ここの白は悪手なので問題ないです。なおこの盤面は定石『縦取り殺され（通称：タテコロ）』にもなっています。"
          },
          {
            id: "p1-3",
            code: "1-3",
            title: "問題 1-3",
            turn: WHITE,
            note: null,
            board: null,
            moves: null,
            highlights: null,
            answer: "e7",
            highlightCoords: ["e7", "e5", "e6", "f6"],
            explanation: "返した石はe5・e6。するとf6が空いていますが、今は黒がここに中割りできません。このような場合e7が好手になります。"
          },
          {
            id: "p1-4",
            code: "1-4",
            title: "問題 1-4",
            turn: WHITE,
            note: "1手進めてから回答（黒がf7に打った後）",
            board: null,
            moves: null,
            highlights: null,
            answer: "c6",
            highlightCoords: ["f7", "d5", "c6"],
            explanation: "黒のf7は一見中割りっぽく見えますが、返したd5の石がc6側にむき出しになっています。ここに白は打てるうえ、きれいな中割りなのでとても良い手です。"
          },
          {
            id: "p1-5",
            code: "1-5",
            title: "問題 1-5",
            turn: WHITE,
            note: null,
            board: null,
            moves: null,
            highlights: null,
            answer: "f2",
            highlightCoords: ["f2", "f3", "e3", "d4", "g2"],
            explanation: "返した石は下方向にf3、左下方向にe3・d4。2方向返しですが囲まれています。f3はg2方向がむき出しですが、ここはX打ち（黒視点で大悪手）なので気にしなくて大丈夫です。"
          },
          {
            id: "p1-6",
            code: "1-6",
            title: "問題 1-6",
            turn: BLACK,
            note: null,
            board: null,
            moves: null,
            highlights: null,
            answer: "c6",
            highlightCoords: ["c6", "c4", "c5", "d5", "e4", "b6"],
            explanation: "返した石は上方向にc4・c5、右上方向にd5・e4。2方向・4石返しの大量取りですが囲まれています。c5はb6方向がむき出しですが、次の白b6は外側に壁を作る悪手なので気にしなくて大丈夫です。"
          },
          {
            id: "p1-7",
            code: "1-7",
            title: "問題 1-7",
            turn: BLACK,
            note: null,
            board: null,
            moves: null,
            highlights: null,
            answer: "g4",
            highlightCoords: ["g4"],
            explanation: "5石返しの中割り。左方向にズバっと取りますが、返した石はすべて囲まれているため白から反撃を受けません。良い手です。"
          },
          {
            id: "p1-8",
            code: "1-8",
            title: "問題 1-8",
            turn: BLACK,
            note: null,
            board: null,
            moves: null,
            highlights: null,
            answer: "b3",
            highlightCoords: ["b3", "c3", "d3", "b2", "a1"],
            explanation: "返す石はc3・d3。c3のb2方向がむき出しで白は打てますが、b2はX打ちです。白が打てば黒はa1の隅を取って上辺をゲットできるため大悪手で、警戒する必要はありません。よって黒b3が好手です。"
          },
          {
            id: "p1-9",
            code: "1-9",
            title: "問題 1-9",
            turn: WHITE,
            note: null,
            board: null,
            moves: null,
            highlights: null,
            answer: "g5",
            highlightCoords: ["g5", "d5", "e5", "f5", "b5"],
            explanation: "返す石はd5・e5・f5の3石で、すべてきれいに囲まれています。もし黒番ならb5が1石返しの中割りになるため、白が先にg5へ打って黒のb5を防いでいるとても良い手です（虎大量定石からの分岐）。"
          },
          {
            id: "p1-10",
            code: "1-10",
            title: "問題 1-10",
            turn: BLACK,
            note: null,
            board: null,
            moves: null,
            highlights: null,
            answer: "f3",
            highlightCoords: ["f3", "f4", "f5", "g3"],
            explanation: "縦方向に2石（f4・f5）取る中割り。f4はg3方向がむき出しで白は打てますが、白g3は大量取りのうえ上方が完全にむき出しになる大悪手なので問題ありません（1-9の続きの定石進行）。"
          }
        ]
      }
    },
    {
      id: "block-2",
      number: 2,
      title: "先に少し終盤について",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-3",
      number: 3,
      title: "辺の打ち方（先に打たれた場合）",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-4",
      number: 4,
      title: "辺の打ち方（先に打つ場合）",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-5",
      number: 5,
      title: "辺の形と作り方",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-6",
      number: 6,
      title: "X打ちの極意1",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-7",
      number: 7,
      title: "X打ちの極意2",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-8",
      number: 8,
      title: "C打ちの極意",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-9",
      number: 9,
      title: "再び終盤、相手を詰め倒すには？",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    }
  ]
};

/* ---------- Step 1 レッスンデータ（互換保持） ---------- */
const LESSONS_DATA = [
  {
    id: "step1-1",
    step: 1,
    title: "1. 序盤は少なく取る",
    summary: "オセロは最後に石が多い方が勝ちですが、序盤にたくさん取りすぎると自分の石が外側に広がり、相手の打てる場所が増えてしまいます。",
    points: [
      "序盤〜中盤は「1〜2枚だけ返す手」を優先するのが基本です。",
      "外側に自分の石の壁（壁石）を作ると、相手に気持ちよく挟まれます。",
      "石を少なく保つと、自分の選択肢が残りやすくなります。"
    ],
    tryText: "緑枠の c3（1枚返し・開放度3）と、赤枠の b4（3枚返し・開放度高）を打ち比べて、次の白の着手可能数の違いを確認しましょう。",
    board: [
      "........",
      "........",
      "...WB...",
      "..WWB...",
      "..WBB...",
      "..BBB...",
      "........",
      "........"
    ],
    turn: BLACK,
    goodMoves: [[2, 2]],
    badMoves: [[3, 1]],
    moveNotes: {
      "2,2": "Good! c3は1枚だけ返すコンパクトな手です。白の着手可能数を抑えながら形を保てます。",
      "3,1": "注意! b4は一気に3枚返して気持ちいいですが、外側に黒の壁ができて白の打てる場所が増えてしまいます。"
    }
  },
  {
    id: "step1-2",
    step: 1,
    title: "2. 着手可能数（打てる場所の数）",
    summary: "勝敗を大きく左右するのは「今の石の数」よりも「自分と相手が打てる場所の数（着手可能数）」です。",
    points: [
      "相手の着手可能数を減らすと、相手は仕方なくXマスやCマスなど悪い手を打つしかなくなります。",
      "自分の石を内側、相手の石を外側に配置するイメージを持つと着手可能数で有利になります。",
      "対局中は常に「この手で相手の打てる場所が増えないか？」を確認しましょう。"
    ],
    tryText: "緑枠の f6（内側を返す手）と、赤枠の d7（外に張り出す手）を試して、白の着手可能数がどう変わるか見比べてください。",
    board: [
      "........",
      "........",
      "..BBBB..",
      "..BWWB..",
      "..WWWB..",
      "...WW...",
      "........",
      "........"
    ],
    turn: BLACK,
    goodMoves: [[5, 5]],
    badMoves: [[6, 3], [4, 1]],
    moveNotes: {
      "5,5": "Good! f6は中側の白を返すことで、白の打てる場所をしっかり絞り込めます。",
      "6,3": "注意! d7は外に大きく張り出すため、白の着手可能数が増えて反撃されやすくなります。",
      "4,1": "注意! b5は3枚一気に外へ返してしまい、白の選択肢を大きく増やします。"
    }
  },
  {
    id: "step1-3",
    step: 1,
    title: "3. 中割り（開放度0の手）",
    summary: "「中割り」とは、周囲8マスがすべて石で埋まっている石だけを裏返す強力な手です。空きマスに面しないため、開放度は0になります。",
    points: [
      "開放度＝裏返した石の周囲にある空きマスの数。これが0なら相手の新規候補手を増やしません。",
      "序盤〜中盤で中割りを見つけたら、最優先で候補に入れましょう。",
      "実戦タブで「開放度」表示をONにすると、0〜2の好手が緑バッジで見つけやすくなります。"
    ],
    tryText: "緑枠の d6（開放度0の完全な中割り）をクリックして、裏返る石が完全に内側に収まる感覚を確かめましょう。",
    board: [
      "........",
      "........",
      "..BBBB..",
      "..BWWB..",
      "..BWBW..",
      "..B.WW..",
      "........",
      "........"
    ],
    turn: BLACK,
    goodMoves: [[5, 3]],
    badMoves: [[4, 6], [6, 4]],
    moveNotes: {
      "5,3": "完璧な中割り! 裏返った石の周囲8マスに空きが一切なく（開放度0）、白に新しい打つ場所を与えません。",
      "4,6": "外側の石を返したため、開放度が高くなり白の手が広がってしまいます。",
      "6,4": "e7は外側の白を返す手です。d6の中割り（開放度0）と開放度を比べてみましょう。"
    }
  },
  {
    id: "step1-4",
    step: 1,
    title: "4. 隅と確定石",
    summary: "四隅（a1, h1, a8, h8）は一度取ると絶対に裏返らない「確定石」になります。隅を起点に辺へ確定石を増やすのが勝ちへの王道です。",
    points: [
      "隅は縦・横・斜めのどの方向からも挟めないため、最後まで自分の色として残ります。",
      "隅を取ると、隣接する辺の石も連鎖的に確定石になりやすくなります。",
      "隅を取れるチャンスが来たら、基本的には逃さず確保しましょう。"
    ],
    tryText: "緑枠の隅 a1 をクリックして、上辺の4石（a1〜d1）が一気に確定石になる様子を確認しましょう。",
    board: [
      ".WWB....",
      ".WW.....",
      "..WB....",
      "..BBB...",
      "..BBW...",
      "........",
      "........",
      "........"
    ],
    turn: BLACK,
    goodMoves: [[0, 0]],
    badMoves: [],
    moveNotes: {
      "0,0": "ナイス隅取り! a1だけでなく b1・c1・d1 まで絶対に裏返らない「確定石」になり、一気に優勢です。"
    }
  },
  {
    id: "step1-5",
    step: 1,
    title: "5. ダメなX・C打ち",
    summary: "隅が空いているときに、隅の斜め隣（Xマス）や辺の隣（Cマス）へ不用意に打つと、次の手で相手に隅を献上してしまいます。",
    points: [
      "Xマス（b2, g2, b7, g7）は特に危険。対角線上に相手の石があると即座に隅を取られます。",
      "Cマス（b1, a2など）も辺のラインを通して隅を取られる原因になります。",
      "ただし「隅がすでに埋まっているとき」はX・Cマスの危険は消えます。"
    ],
    tryText: "あえて赤枠の Xマス（b2）を打ってみてください。次の白番で隅 a1 を取られてしまう危険なラインが出現します。",
    board: [
      "........",
      "........",
      "..WBB...",
      "..WBB...",
      "..WBW...",
      "..BBW...",
      "........",
      "........"
    ],
    turn: BLACK,
    goodMoves: [[2, 1], [3, 1], [4, 5]],
    badMoves: [[1, 1]],
    dangerDemoTarget: [0, 0],
    moveNotes: {
      "1,1": "危険なX打ち! 対角線の奥（e5）に白石があるため、次の手で白に隅 a1（赤枠）を確実に取られてしまいます。",
      "2,1": "Good! Xマスを避けて安全に打てました。",
      "3,1": "Good! Xマスを避けて安全に打てました。",
      "4,5": "Good! 隅周辺に触れず安全に打てました。"
    }
  }
];

/* ---------- 次の一手ドリル（既存機能そのまま維持） ---------- */
const DRILLS_DATA = [
  {
    id: "drill-1",
    step: 1,
    tag: "Step 1｜隅と確定石",
    title: "Q1. 絶対に裏返らない最強の一手は？",
    question: "確定石を一気に作れるチャンスです。黒番の最善手を選んでください。",
    board: [
      "....BWW.",
      "....BWW.",
      "...BBWB.",
      "...BWW..",
      "....BB..",
      "........",
      "........",
      "........"
    ],
    turn: BLACK,
    answers: [[0, 7]],
    hint: "四隅のどこかが空いていて、しかも今すぐ取れる状態になっています。",
    explanation: "正解は h1（右上隅）です。隅を確保すると同時に f1・g1 も確定石となり、盤面の主導権を握れます。"
  },
  {
    id: "drill-2",
    step: 1,
    tag: "Step 1｜中割り",
    title: "Q2. 開放度0の「完全な中割り」を探そう",
    question: "裏返る石がすべて他の石に囲まれていて、空きマスに一切触れない一手（中割り）はどれでしょう？",
    board: [
      "........",
      "........",
      "..BBBB..",
      "..BWWB..",
      "..BWWB..",
      "..B.WW..",
      "...W....",
      "........"
    ],
    turn: BLACK,
    answers: [[5, 3]],
    hint: "外側に飛び出すのではなく、中央のポッカリ空いた1マスに注目してください。",
    explanation: "正解は d6 です。裏返る3石の周囲8マスに空きがまったくない（開放度0）ため、白の着手可能数を増やさずに攻められます。"
  },
  {
    id: "drill-3",
    step: 1,
    tag: "Step 1｜X・C打ちの回避",
    title: "Q3. 隅を取られない安全な一手は？",
    question: "黒が打てる場所は3箇所ありますが、そのうち2つは打つと白に隅 h1 を取られてしまいます。安全な一手を選んでください。",
    board: [
      "WWWWBW..",
      "....BB..",
      "....BB.W",
      "....B..B",
      "....W..W",
      ".......W",
      ".......W",
      ".......W"
    ],
    turn: BLACK,
    answers: [[5, 4]],
    hint: "右上隅（h1）に隣接する2つのCマス（g1・h2）はどちらも罠です。",
    explanation: "正解は e6 です。g1 や h2 のCマスに打つと、直後に白へ隅 h1 を渡してしまいます。"
  },
  {
    id: "drill-4",
    step: 1,
    tag: "Step 1｜序盤は少なく取る",
    title: "Q4. コンパクトに1枚だけ返す好手は？",
    question: "たくさん取る手は外側に壁を作ってしまいます。最も開放度が低く、1枚だけスマートに返せる一手はどれでしょう？",
    board: [
      "........",
      "........",
      "..BBW...",
      "..BBW...",
      "..BWBB..",
      "..BBB...",
      "........",
      "........"
    ],
    turn: BLACK,
    answers: [[3, 5]],
    hint: "f3 は3枚一気に取ってしまい悪手です。1枚だけ返せて周囲が石で埋まっている場所を探しましょう。",
    explanation: "正解は f4 です。内側の e4 だけを1枚返し、開放度もわずか1に抑えられる理想的な手です（f3 は3枚返しで開放度6）。"
  },
  {
    id: "drill-5",
    step: 1,
    tag: "Step 1｜着手可能数",
    title: "Q5. 相手の打てる場所を最小限に封じ込めよう",
    question: "黒は外側にもたくさん打てますが、白の着手可能数をわずか3箇所に抑え込める「内側の急所」が1つだけあります。",
    board: [
      "........",
      "........",
      "..WWWW..",
      "...WBW..",
      ".WBBBW..",
      "..WWWW..",
      "........",
      "........"
    ],
    turn: BLACK,
    answers: [[3, 2]],
    hint: "白に囲まれた内側をキープしたまま、外へ飛び出さずに1枚だけ返せるマスがあります。",
    explanation: "正解は c4 です。内側に収めることで白の着手可能数を3箇所に封じ込めます。外側に飛び出すと白の合法手が倍以上に増えてしまいます。"
  }
];