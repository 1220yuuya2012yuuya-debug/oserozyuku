/* ============================================================================
1. DATA LAYER（設定・Step1初心者〜Step2初級カリキュラム全12ブロック・ドリル）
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
/* ---------- 用語辞書（カリキュラム全体で初出1回のみポップアップ表示） ---------- */
const GLOSSARY_DATA = {
  "隅": "盤面の四隅（a1・h1・a8・h8）のマス。一度取ると最後まで絶対にひっくり返されない強い場所です。",
  "辺": "盤面の一番外側の列や行（隅をのぞく端のマス）。序盤から取りすぎると不利になりやすい場所です。",
  "全滅（全消し）": "試合の途中で自分の石が盤面から0個になり、その場で負けが決まってしまうことです。",
  "貫通": "自分の石の列の両端に相手の石がない状態のこと。相手が1手で全部消せなくなるため全滅を防げます。",
  "着手可能数": "自分が石を置ける場所（合法手）の数。オセロでは石の数より、この数が多いほど有利になります。",
  "中割り": "返した石のまわりがすべて石で囲まれている手。相手が置ける場所を増やしにくい最強の基本手筋です。",
  "X打ち": "隅の斜め1つ内側のマス（b2・g2・b7・g7）に打つこと。不用意に打つと相手に隅を取られやすくなります。",
  "C打ち": "隅の真隣の辺のマス（b1・a2など）に打つこと。単独で打つと相手に隅と辺をまとめて取られやすくなります。",
  "対角線": "隅から斜め45度に伸びるライン。相手の色1色で通っていると隅を挟めないため、途中で切る工夫が必要です。",
  "確定石": "隅から連続して並び、終局まで絶対にひっくり返されない自分の石。33個以上作れば勝利が確定します。",
  "返し戻し": "自分の手で返した石の一部がむき出しになり、直後に相手から中割りで反撃されてしまうことです。",
  "開放度": "返した石の周囲8マスにある空きマスの合計数。0に近いほど良い手になりやすく、大きいほど悪手になりやすい目安です。",
  "縦取り殺され": "序盤に縦方向へ石を並べて取りすぎた側が、相手に外側から囲まれて動けなくなる有名な定石パターン（通称：タテコロ）です。",
  "手止まり": "終盤の隅周辺などにできた最後の1マス空きを、自分の番で埋めること。実質2手分の手得と確定石の確保につながります。",
  "余裕手": "相手は打てず自分だけが打てる空きマス。急いで打たずに温存すると、終盤の主導権を握りやすくなります。",
  "偶数理論": "奇数空き（主に3マス空き）に自分から打ち、相手に偶数空きを打たせて最後の手止まりを取る終盤戦術です（主に白番で強力）。",
  "逆偶数理論（奇数理論）": "主に黒番の終盤戦術。白が打てない奇数空きを最後まで温存し、白をパスさせて手止まりを奪う考え方です。",
  "カウンティング": "残り2〜4マス空きなどの最終盤で、手筋に頼らず最終的な石数を実際に数えて最善手を選ぶことです。"
};

/* ---------- カリキュラム（Step1 初心者：ブロック1〜3 ／ Step2 初級：ブロック4〜12） ---------- */
const STEP2_CURRICULUM = {
  step: 1,
  title: "オセロ学習カリキュラム（全12ブロック）",
  storageKey: "othello_curriculum_progress_v2",
  legacyStorageKey: "othello_step2_progress_v1",
  blocks: [
    /* ==================== ブロック1：最初から石を取り過ぎない（Step1 初心者） ==================== */
    {
      id: "block-1",
      number: 1,
      step: 1,
      stepLabel: "Step1 初心者",
      title: "最初から石を取り過ぎない",
      status: "ready",
      description: "初心者が陥りがちな誤解を解き、序盤は少なく取る基本と全滅（全消し）回避のコツを学びます。",
      cpuPractice: {
        buttonLabel: "学んだことを試してCPUと対戦する",
        bannerText: "ブロック1目標：序盤はできるだけ少なく取ることを意識して打ってみよう（全滅には注意！）",
        level: 1,
        showLiberty: false,
        showMobility: true,
        showDanger: false
      },
      units: [
        {
          id: "unit-1-1",
          code: "1-1",
          title: "まずは間違った知識を捨てよう：序盤からたくさん取ると勝てない？",
          sourceUrl: "https://bassy84.net/othello-matigai-tisiki.html",
          cards: [
            {
              id: "u1-1-c1",
              heading: "導入：初心者が信じがちな4つの誤解",
              body: "",
              dialogues: [
                { speaker: "shota", text: "オセロって簡単っしょ！ ①角を取れば絶対勝ち ②序盤からいっぱい取る ③端の列を取れば有利 ④最初は真ん中16マスだけに打つ！ 完璧じゃね？" },
                { speaker: "teruaki", text: "おいおい、それ全部『初心者が負ける4大誤解』だぞ…" },
                { speaker: "shota", text: "えっ、4つ全部！？ ウソだろ！？" },
                { speaker: "teruaki", text: "マジ。どれも絶対の正解じゃないし、むしろ負けパターン一直線なんだ。1つずつ盤面で確かめていくぞ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u1-1-c2",
              heading: "隅と石数の真実",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "まず角は正しくは『[[隅]]（スミ）』って呼ぶ。4隅全部取っても負けることはあるし、価値は『もう返らない石をどれだけ増やせるか』次第だ。" },
                { speaker: "shota", text: "でもさ、石が多いほうが勝ちなんだから、序盤からガンガン取ったほうが有利じゃないの？" },
                { speaker: "teruaki", text: "この盤面を見てみろ。黒は石だらけだけど、下の『置ける場所』は0（パス）だぞ。" },
                { speaker: "shota", text: "うわっ、黒めっちゃ多いのに1個も打てないじゃん！" },
                { speaker: "teruaki", text: "勝負は『最後の石数』で決まる。序盤に取りすぎると動けなくなって、白に好き放題されて負けるんだよ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "..BBBB..",
                ".BBBBBB.",
                ".BBWWBB.",
                ".BBWWBB.",
                ".BBBBBB.",
                "..BBBB..",
                "........"
              ],
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: "注目: 黒は石だらけだが打てる場所が0（パス）。白に好き放題される"
            },
            {
              id: "u1-1-c3",
              heading: "辺・中辺・真ん中16マス",
              body: "",
              dialogues: [
                { speaker: "shota", text: "じゃあ端の列（[[辺]]）なら端っこだし安全でしょ？" },
                { speaker: "teruaki", text: "試しに盤面の白 a1 をタップしてみろよ。" },
                { speaker: "shota", text: "ぎゃあ！！ 黒が頑張って取った上辺4石が、一瞬で全部白になっちゃった！" },
                { speaker: "teruaki", text: "だろ？ 隣の隅を取られたら辺ごと相手の石になる。むしろ辺は相手に取らせるくらいでいいし、真ん中16マスにこだわる必要もないんだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                ".BBBBW..",
                "..WWWW..",
                "..WBBW..",
                "..WBBW..",
                "..WWWW..",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["a1"] },
              highlightCoords: ["白a1"],
              focusText: "注目: 白a1で上辺の黒4石が一気に白の確定石になる",
              checks: [
                { coord: "a1", player: WHITE, legal: true, flips: 4 }
              ]
            }
          ]
        },
        {
          id: "unit-1-2",
          code: "1-2",
          title: "オセロ初心者の特徴とは",
          sourceUrl: "https://bassy84.net/syosinsya-tokutyou.html",
          cards: [
            {
              id: "u1-2-c1",
              heading: "特徴①：序盤からたくさん取る",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "初心者が負けやすい特徴その1は『序盤から大量に取る』こと。この盤面、黒番でどこに打てるか見てみろ。" },
                { speaker: "shota", text: "えっと…黒だらけなのに、打てるのが b2 の1箇所しかない！？" },
                { speaker: "teruaki", text: "しかも b2 をタップして打ったら、次に白に左上の隅を取られる最悪の場所だ。" },
                { speaker: "shota", text: "うわ、石はこんなに多いのに詰んでるじゃん…" },
                { speaker: "teruaki", text: "相手が数石しかなくても、全部消さない限りここから余裕で逆転されるんだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "..BBBB..",
                ".BWBBBB.",
                ".BBBBBB.",
                ".BBWWBB.",
                ".BBBBBB.",
                "..BBBB..",
                "........"
              ],
              moves: null,
              highlights: { bad: ["b2"] },
              highlightCoords: ["黒b2（X打ち）"],
              focusText: "注目: 黒は石だらけだが打てる場所がX打ち（b2）の1箇所のみ",
              checks: [
                { coord: "b2", player: BLACK, legal: true, flips: 1 }
              ]
            },
            {
              id: "u1-2-c2",
              heading: "特徴②：辺をやたらと取りたがる",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "特徴その2は『辺をやたらと取りたがる』こと。隅を取られると危ないだけじゃないんだ。" },
                { speaker: "teruaki", text: "盤面の上辺を黒が確保してるせいで何が起きるか、黒 c6 をタップしてみろ。" },
                { speaker: "shota", text: "うわっ、c6 に打っただけで一気に5石も返っちゃった！" },
                { speaker: "teruaki", text: "そう。辺を押さえると別の手まで大量取りになっちまって、結局自分の置ける場所が減るんだよ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                ".BBBB...",
                "..WWWW..",
                "..WBBW..",
                "..WWBW..",
                "..WWWW..",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { bad: ["c6"] },
              highlightCoords: ["黒c6"],
              focusText: "注目: 上辺を確保したせいで黒c6が5石もの大量取りになる",
              checks: [
                { coord: "c6", player: BLACK, legal: true, flips: 5 }
              ]
            },
            {
              id: "u1-2-c3",
              heading: "序盤の全滅狙いは基本無理",
              body: "",
              dialogues: [
                { speaker: "shota", text: "でもさ、序盤からガンガン取って相手の石を全部消しちゃえば勝ちじゃね？" },
                { speaker: "teruaki", text: "それが基本ムリなんだよ。相手も逃げるからまず決まらないし、失敗して自分の置ける場所がなくなって負ける。" },
                { speaker: "shota", text: "じゃあどうすればいいんだよ〜！" },
                { speaker: "teruaki", text: "答えは真逆。『序盤は少なく取る』ことだ。次の単元で実際に打ち比べてみようぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          title: "最初から石を取り過ぎない",
          sourceUrl: "https://bassy84.net/othello-sukunakutoru.html",
          cards: [
            {
              id: "u1-3-c1",
              heading: "実践のコツ",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "序盤はなるべく1個だけ返すみたいに、少なく取るのを意識するんだ。" },
                { speaker: "teruaki", text: "盤面の c3 と b4 をタップして、『← 戻る』で打ち比べてみろよ。" },
                { speaker: "shota", text: "ほんとだ！ b4 は3石返るけど、c3 は1石だけで済むな！" },
                { speaker: "teruaki", text: "c3 みたいに少なく取ると相手の石の層が分厚くなって、中盤にこっちの置ける場所が圧倒的に増えるんだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "...WB...",
                "..WWB...",
                "..WBW...",
                "...BB...",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["c3"], bad: ["b4"] },
              highlightCoords: ["好手: 黒c3（1石返し）", "悪手: 黒b4（3石返し）"],
              focusText: "注目: c3（1石返し）とb4（3石返し）を打ち比べてみよう",
              checks: [
                { coord: "c3", player: BLACK, legal: true, flips: 1 },
                { coord: "b4", player: BLACK, legal: true, flips: 3 }
              ]
            },
            {
              id: "u1-3-c2",
              heading: "注意点と例外",
              body: "",
              dialogues: [
                { speaker: "shota", text: "なるほど！ じゃあ最初から最後までずっと1石返しだけ狙えば最強だな！" },
                { speaker: "teruaki", text: "まあ待て、これは『とりあえずの第一歩』だ。大量取りでも好手の例外はあるし、うまい相手だと1石返しだけでは勝てない。" },
                { speaker: "teruaki", text: "ただ初心者の大量取りはほぼ悪手だから、まずは少なく取る練習をして、石を全部消されないことだけ気をつけよう。" },
                { speaker: "shota", text: "おっ、たしかに少なくしすぎて全部消されたらヤバいな！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          title: "全滅には一応注意（序盤から全滅狙われたらどうする？）",
          sourceUrl: "https://bassy84.net/othello-zenmetukaihi.html",
          cards: [
            {
              id: "u1-4-c1",
              heading: "全滅＝全消し",
              body: "",
              dialogues: [
                { speaker: "shota", text: "輝明！ 少なく取る練習をしてたら、相手に全部消されて即負けしそうで怖いんだけど！" },
                { speaker: "teruaki", text: "途中で自分の石が0になると即負けの『[[全滅（全消し）]]』だな。大量取り型の相手だと最初はビビりやすい。" },
                { speaker: "shota", text: "だよな！？ どうやって防げばいいんだよ！" },
                { speaker: "teruaki", text: "めっちゃ簡単な防ぎ方があるから、次の盤面でやってみようぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u1-4-c2",
              heading: "対処法①：自分の石を貫通させる",
              body: "",
              dialogues: [
                { speaker: "shota", text: "うわ、黒が e4 の1個だけじゃん！ ヤバいよこれ！" },
                { speaker: "teruaki", text: "落ち着いて盤面の黒 b4 をタップしてみろ。" },
                { speaker: "shota", text: "おっ、b4〜e4 が横一列に黒になった！ 両端に白石がないぞ！" },
                { speaker: "teruaki", text: "これが『[[貫通]]』だ。両端に相手の石がない状態を作れば、相手は1手で全部消せなくなる。怖くなった時だけ使えばOKだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "..WWW...",
                "..WWB...",
                "..WWW...",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["b4"] },
              highlightCoords: ["黒b4（貫通）"],
              focusText: "注目: 黒b4で横一列に貫通させると1手で全滅されない",
              checks: [
                { coord: "b4", player: BLACK, legal: true, flips: 2 }
              ]
            },
            {
              id: "u1-4-c3",
              heading: "対処法②：1辺だけ確保／③：2方向返し",
              body: "",
              dialogues: [
                { speaker: "shota", text: "貫通ができないときはどうすればいいの？" },
                { speaker: "teruaki", text: "中盤なら『1辺だけ確保する』か『2方向返しで石を残す』のもアリだぞ。消すのに最低2手かかるから全滅しにくい。" },
                { speaker: "shota", text: "じゃあ辺も2方向返しもバンバン使っていいんだな！" },
                { speaker: "teruaki", text: "いや乱用すると石が増えすぎるからダメ！ あくまで『ヤバい！』って時だけ使って、落ち着いたらまた少なく取るんだぞ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          title: "偉そうに語ってるけど、実は管理人も昔は弱かった",
          sourceUrl: "https://bassy84.net/kanrinin-yowakatta.html",
          cards: [
            {
              id: "u1-5-c1",
              heading: "マインドセット",
              body: "",
              dialogues: [
                { speaker: "shota", text: "うーん、覚えることいっぱいで俺なんかでも強くなれるかなぁ…" },
                { speaker: "teruaki", text: "大丈夫だって。オセロはセンスや頭の良さじゃなくて、『勝ち方（手筋）を知って実戦で積み重ねる』だけで誰でも強くなれる。" },
                { speaker: "shota", text: "マジで？ 輝明も最初は弱かったの？" },
                { speaker: "teruaki", text: "もちろん。最初は勝てなくて当たり前だから、1つずつ手筋を覚えていこうぜ！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            }
          ]
        }
      ],
      practice: {
        id: "practice-1",
        title: "ブロック1確認クイズ",
        sourceUrl: "https://bassy84.net/othello-sukunakutoru.html",
        questions: [
          {
            id: "p1-1",
            code: "1-1",
            title: "問題 1-1",
            type: "choice",
            noBoard: true,
            turn: null,
            note: null,
            question: "初心者が負けやすい2大特徴として当てはまるものはどれでしょう？",
            choices: [
              "序盤から石を大量に取り、辺をやたらと確保する",
              "序盤は1〜2石ずつ少なく取り、中盤まで辺を避ける",
              "四隅をすべて取って確定石を増やす"
            ],
            answerIndex: 0,
            board: null,
            moves: null,
            highlights: null,
            highlightCoords: [],
            explanation: "序盤から大量に取って辺も占拠すると、自分の打てる場所が減って指定打ちになり、隅を取られて一気に逆転負けしやすくなります。"
          },
          {
            id: "p1-2",
            code: "1-2",
            title: "問題 1-2",
            type: "board",
            turn: BLACK,
            note: "全滅の危機がある黒番です。石を貫通させて全滅を防げる手を選んでください。",
            board: [
              "........",
              "........",
              "..WWW...",
              "..WWB...",
              "..WWW...",
              "........",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "b4",
            highlightCoords: ["b4"],
            explanation: "b4に打つとb4〜e4の4石が貫通し、両端に白石がない状態になるため、白は1手で黒を全滅させることができなくなります。",
            checks: [
              { coord: "b4", player: BLACK, legal: true, flips: 2 }
            ]
          },
          {
            id: "p1-3",
            code: "1-3",
            title: "問題 1-3",
            type: "choice",
            noBoard: true,
            turn: null,
            note: null,
            question: "序盤に石を少なく取る一番の目的は何でしょう？",
            choices: [
              "相手の石を増やして、中〜終盤に自分の打てる場所を多く残すため",
              "序盤のうちに相手を全滅させて早く勝つため",
              "自分の石を盤面の外側に広げて壁を作るため"
            ],
            answerIndex: 0,
            board: null,
            moves: null,
            highlights: null,
            highlightCoords: [],
            explanation: "序盤に少なく取ることで相手の石の層が分厚くなり、中〜終盤に自分の打てる場所を圧倒的に多く残せるようになります。"
          }
        ]
      }
    },

    /* ==================== ブロック2：序〜中盤の基本（Step1 初心者） ==================== */
    {
      id: "block-2",
      number: 2,
      step: 1,
      stepLabel: "Step1 初心者",
      title: "序〜中盤の基本",
      status: "ready",
      description: "1方向返し・打てる箇所数の重要性・最強の基本手筋「中割り」を学び、練習問題10問で身につけます。",
      cpuPractice: {
        buttonLabel: "学んだことを試してCPUと対戦する",
        bannerText: "ブロック2目標：1方向返しと中割りを意識して、自分の打てる箇所数を相手より多く保とう",
        level: 1,
        showLiberty: false,
        showMobility: true,
        showDanger: false
      },
      units: [
        {
          id: "unit-2-1",
          code: "2-1",
          title: "一方向返しを身につけよう",
          sourceUrl: "https://bassy84.net/syosin-itihoukougaesi.html",
          cards: [
            {
              id: "u2-1-c1",
              heading: "考え方",
              body: "",
              dialogues: [
                { speaker: "shota", text: "序盤は少なく取るのがいいのは分かったけど、毎回どれが少ないか探すのムズくない？" },
                { speaker: "teruaki", text: "そこで便利なのが『1方向だけ返す手』を探すことなんだよ。" },
                { speaker: "shota", text: "1方向だけ？ 2方向とか3方向にズバッと返せるほうが気持ちいいのに！" },
                { speaker: "teruaki", text: "返す方向が増えるほど石も増えやすいからな。迷ったらまず1方向返しを選ぶのが鉄則だぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u2-1-c2",
              heading: "比較盤面：1方向返し vs 2方向返し",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "白番だぞ。盤面の f3 と g5 をタップして、『← 戻る』で打ち比べてみろよ。" },
                { speaker: "shota", text: "おっ、f3 は2方向に3石も返るな！ g5 は1方向で1石だけか。" },
                { speaker: "teruaki", text: "だろ？ f3 みたいに2方向返すと白石が一気に広がっちまう。迷ったら g5 みたいに1方向でコンパクトに返すんだ。" },
                { speaker: "shota", text: "たしかに g5 のほうがスッキリして見えるわ！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "........",
                "..WBB...",
                "..BBBW..",
                "..BWWB..",
                "..WBB...",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["g5"], bad: ["f3"] },
              highlightCoords: ["好手: 白g5（1方向・1石）", "悪手: 白f3（2方向・3石）"],
              focusText: "注目: 白g5（1方向返し）と白f3（2方向返し）の比較",
              checks: [
                { coord: "g5", player: WHITE, legal: true, flips: 1 },
                { coord: "f3", player: WHITE, legal: true, flips: 3 }
              ]
            },
            {
              id: "u2-1-c3",
              heading: "例外",
              body: "",
              dialogues: [
                { speaker: "shota", text: "じゃあ2方向返しとか3方向返しは、一生打っちゃダメってこと？" },
                { speaker: "teruaki", text: "いや、2方向・3方向返しが好手になる例外もちゃんとあるぞ。" },
                { speaker: "teruaki", text: "ただ初心者のうちは『たくさん取りたい』だけの悪手になりがちだから、まずは1方向返しの癖をつけるのが近道だな。" },
                { speaker: "shota", text: "オッケー！ まずは1方向返しを徹底してみるぜ！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-2-2",
          code: "2-2",
          title: "打てる箇所数がものすごく重要",
          sourceUrl: "https://bassy84.net/othello-uterukasyo.html",
          cards: [
            {
              id: "u2-2-c1",
              heading: "最重要な呪文",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "翔太、オセロで一番大事な呪文を教えてやる。絶対覚えろよ。" },
                { speaker: "shota", text: "おっ、必殺技か！？ なんだなんだ！" },
                { speaker: "teruaki", text: "『オセロは置ける場所の数（[[着手可能数]]）が多いほど有利！』これだ。" },
                { speaker: "shota", text: "石の数じゃなくて、置ける場所の数か！ 初心者からプロまで共通なの？" },
                { speaker: "teruaki", text: "そう。有段者でも例外なく当てはまる大原則だぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u2-2-c2",
              heading: "少なく取ったのに負ける理由",
              body: "",
              dialogues: [
                { speaker: "shota", text: "なあ輝明、少なく取るようにしたのに負けるときがあるんだけど、なんで？" },
                { speaker: "teruaki", text: "この盤面を見てみろよ。白は黒より石が少ないのに、下の『置ける場所』は白0で黒が大量だろ？" },
                { speaker: "shota", text: "うわっホントだ！ 白が外側をぐるっと囲んじゃってるじゃん！" },
                { speaker: "teruaki", text: "そう。少なく取っても自分の石で外側に壁を作ると、自分の置ける場所がなくなって負けるんだよ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "..WWWW..",
                ".WBBBBW.",
                ".WBBBBW.",
                ".WBBBBW.",
                ".WBBBBW.",
                "..WWWW..",
                "........"
              ],
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: "注目: 白は外側に壁を作って着手可能数0、黒は大量に打てる"
            },
            {
              id: "u2-2-c3",
              heading: "逆に囲まれる打ち方＝中割り",
              body: "",
              dialogues: [
                { speaker: "shota", text: "じゃあ外側に壁を作らないようにするには、どう打てばいいんだよ？" },
                { speaker: "teruaki", text: "逆に相手に外側から囲まれるように、石の内部を掘り進むんだ。これを『[[中割り]]』っていう。" },
                { speaker: "teruaki", text: "盤面の黒 d6 をタップしてみろよ。内側の白だけをキレイに返せるだろ？" },
                { speaker: "shota", text: "おおっ、2石返しだけど外側に全然はみ出ない！ これが中割りか！" },
                { speaker: "teruaki", text: "1石返しでも外に壁を作るくらいなら、ちょっと多めでも中割りするほうが強いんだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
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
              moves: null,
              highlights: { good: ["d6"] },
              highlightCoords: ["黒d6（中割り）"],
              focusText: "注目: 黒d6は内部の石だけを返す中割り（開放度0）",
              checks: [
                { coord: "d6", player: BLACK, legal: true, flips: 2, liberty: 0 }
              ]
            }
          ]
        },
        {
          id: "unit-2-3",
          code: "2-3",
          title: "中割りをマスターする。【重要】",
          sourceUrl: "https://bassy84.net/othello-nakawari.html",
          cards: [
            {
              id: "u2-3-c1",
              heading: "中割りとは",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "中割りは『返した石のまわり1マスが全部石に囲まれてる手』のこと。ドリルで内部を掘るイメージだな。" },
                { speaker: "teruaki", text: "盤面で d6 と e7 をタップして、『← 戻る』で打ち比べてみろよ。" },
                { speaker: "shota", text: "e7 は1石しか返らないけど、返した石のまわりが空きマスだらけだな…" },
                { speaker: "teruaki", text: "そう。d6 は2石返すけど全部内側に収まってる。e7 みたいに外側を返すと少なく取っても悪手になりやすいんだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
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
              moves: null,
              highlights: { good: ["d6"], bad: ["e7"] },
              highlightCoords: ["好手: 黒d6（開放度0）", "悪手: 黒e7（開放度4）"],
              focusText: "注目: d6（中割り）とe7（外側返し）を打ち比べてみよう",
              checks: [
                { coord: "d6", player: BLACK, legal: true, flips: 2, liberty: 0 },
                { coord: "e7", player: BLACK, legal: true, flips: 1, liberty: 4 }
              ]
            },
            {
              id: "u2-3-c2",
              heading: "なぜ強力か・手数の変化",
              body: "",
              dialogues: [
                { speaker: "shota", text: "中割りが強いのは分かったけど、どれくらい有利になるの？" },
                { speaker: "teruaki", text: "盤面下の『置ける場所 黒／白』の数字を見ながら、d6 をタップしてみろ。" },
                { speaker: "shota", text: "うおっ！ 黒の置ける場所は減らずに、白の置ける場所がガクッと減ったぞ！" },
                { speaker: "teruaki", text: "だろ？ 普通に打つと自分の手数が減りがちだけど、中割りなら『自分の手数を保って相手の手数を減らす』ことができるんだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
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
              moves: null,
              highlights: { good: ["d6"] },
              highlightCoords: ["黒d6"],
              focusText: "注目: d6を打つ前後で下の「着手可能数」の変化を確認",
              checks: [
                { coord: "d6", player: BLACK, legal: true, flips: 2, liberty: 0 }
              ]
            },
            {
              id: "u2-3-c3",
              heading: "注意点とコツ",
              body: "",
              dialogues: [
                { speaker: "shota", text: "よっしゃ、じゃあ毎回『置ける場所の数』を全部数えて中割りすれば無敵じゃん！" },
                { speaker: "teruaki", text: "いや、実戦で1つずつ数える必要はないぞ。中割りしても相手の手数が少し増える例外もあるしな。" },
                { speaker: "teruaki", text: "大事なのは『外側に分厚い壁を作らず、内側を掘るイメージ』を癖にすることだ。" },
                { speaker: "shota", text: "なるほどな！ 次の練習問題で中割りを見つける目を鍛えてくるぜ！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            }
          ]
        }
      ],
      practice: {
        id: "practice-2",
        title: "中割り練習問題No.1",
        sourceUrl: "https://bassy84.net/nakawarimondai-syosin1.html",
        footerNote: "※さらに練習したい場合は、元記事の中割り練習問題No.2〜No.10も参照できます",
        footerUrl: "https://bassy84.net/nakawarimondai-syosin1.html",
        questions: [
          {
            id: "p2-1",
            code: "2-1",
            title: "問題 2-1",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              "........",
              "..WBBB..",
              "..WBWB..",
              "..BBW...",
              "...BBB..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "f5",
            highlightCoords: ["f5", "e5"],
            explanation: "序盤、e5の1石だけを返す周囲が囲まれたきれいな中割り（開放度0）です。",
            checks: [
              { coord: "f5", player: BLACK, legal: true, flips: 1, liberty: 0 }
            ]
          },
          {
            id: "p2-2",
            code: "2-2",
            title: "問題 2-2",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              "........",
              "..BBBB..",
              "...WBB..",
              "..BBWB..",
              "..WWWW..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "c4",
            highlightCoords: ["c4", "d4"],
            explanation: "d4の1石返しで周囲8マスが完全に囲まれている一択レベルの中割り（開放度0）です。",
            checks: [
              { coord: "c4", player: BLACK, legal: true, flips: 1, liberty: 0 }
            ]
          },
          {
            id: "p2-3",
            code: "2-3",
            title: "問題 2-3",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              "...BBB..",
              "..BB.B..",
              "..BBWB..",
              "..BWBB..",
              "...WWW..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "e3",
            highlightCoords: ["e3", "e4"],
            explanation: "e4の1石返しのきれいな中割り（開放度0）です。※元記事ではウサギ定石の有名な形が題材になっています。",
            checks: [
              { coord: "e3", player: BLACK, legal: true, flips: 1, liberty: 0 }
            ]
          },
          {
            id: "p2-4",
            code: "2-4",
            title: "問題 2-4",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              "........",
              "..WWWW..",
              "..BBBB..",
              "..BWBW..",
              "..B.BB..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "d6",
            highlightCoords: ["d6", "d5"],
            explanation: "d5の1石返しで周囲がきれいに囲まれた中割り（開放度0）です。",
            checks: [
              { coord: "d6", player: BLACK, legal: true, flips: 1, liberty: 0 }
            ]
          },
          {
            id: "p2-5",
            code: "2-5",
            title: "問題 2-5",
            type: "board",
            turn: WHITE,
            note: null,
            board: [
              "........",
              "........",
              "..WWWW..",
              "..WWB...",
              "..WBBW..",
              "..BBBB..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "f4",
            highlightCoords: ["f4", "e4"],
            explanation: "e4の1石返しのきれいな中割り（開放度0）です。他にも渋い手がありますが、まずは分かりやすい中割りを選べればOKです。",
            checks: [
              { coord: "f4", player: WHITE, legal: true, flips: 1, liberty: 0 }
            ]
          },
          {
            id: "p2-6",
            code: "2-6",
            title: "問題 2-6",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              "........",
              "..WWWW..",
              "..BBBB..",
              "...WBB..",
              "..BBBB..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "c5",
            highlightCoords: ["c5", "d5"],
            explanation: "d5の1石返しで周囲がきれいに囲まれた中割り（開放度0）です。1個配置が違うだけで最善は変わるので都度確認しましょう。",
            checks: [
              { coord: "c5", player: BLACK, legal: true, flips: 1, liberty: 0 }
            ]
          },
          {
            id: "p2-7",
            code: "2-7",
            title: "問題 2-7",
            type: "board",
            turn: WHITE,
            note: null,
            board: [
              "........",
              "........",
              "..BWWW..",
              "..BWBW..",
              "..WWB...",
              "...WWW..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "f5",
            highlightCoords: ["f5", "e5"],
            explanation: "e5の1石返しのきれいな中割り（開放度0）です。一見中割りっぽい手でも、返した石がむき出しになって直後に相手から中割りでやり返される（返し戻し）悪手には注意しましょう。",
            checks: [
              { coord: "f5", player: WHITE, legal: true, flips: 1, liberty: 0 }
            ]
          },
          {
            id: "p2-8",
            code: "2-8",
            title: "問題 2-8",
            type: "board",
            turn: WHITE,
            note: null,
            board: [
              "........",
              "...WWW..",
              "..WW.WW.",
              "..WBBB..",
              "..WWWWWW",
              "...BBB..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "e3",
            highlightCoords: ["e3", "g4"],
            explanation: "e4の1石返しのきれいな中割り（開放度0）です。g4も3石返しのきれいな中割りですが、取りすぎを避けて1石返しのe3を選びます。",
            checks: [
              { coord: "e3", player: WHITE, legal: true, flips: 1, liberty: 0 },
              { coord: "g4", player: WHITE, legal: true, flips: 3, liberty: 0 }
            ]
          },
          {
            id: "p2-9",
            code: "2-9",
            title: "問題 2-9",
            type: "board",
            turn: WHITE,
            note: null,
            board: [
              "........",
              "........",
              "..BBBB..",
              "..WWWW..",
              "..WBWB..",
              "..W.WW..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "d6",
            highlightCoords: ["d6", "d5"],
            explanation: "d5の1石返しで周囲がきれいに囲まれた中割り（開放度0）です。",
            checks: [
              { coord: "d6", player: WHITE, legal: true, flips: 1, liberty: 0 }
            ]
          },
          {
            id: "p2-10",
            code: "2-10",
            title: "問題 2-10",
            type: "board",
            turn: WHITE,
            note: null,
            board: [
              "........",
              "........",
              "..WWWW..",
              "...BWW..",
              "..WWBW..",
              "..BBBB..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "c4",
            highlightCoords: ["c4", "d4"],
            explanation: "d4の1石返しで周囲がきれいに囲まれた中割り（開放度0）です。",
            checks: [
              { coord: "c4", player: WHITE, legal: true, flips: 1, liberty: 0 }
            ]
          }
        ]
      }
    },
    /* ==================== ブロック3：中〜終盤の基本（Step1 初心者） ==================== */
    {
      id: "block-3",
      number: 3,
      step: 1,
      stepLabel: "Step1 初心者",
      title: "中〜終盤の基本",
      status: "ready",
      description: "隅の狙い方・確定石の数え方・辺の注意点・X/C打ち回避・寄せ（詰めオセロ）の基本を学び、10問で定着させます。",
      cpuPractice: {
        buttonLabel: "学んだことを試してCPUと対戦する",
        bannerText: "ブロック3目標：辺を取りすぎず、理由のないX・C打ちを避けて隅と確定石を狙おう！",
        level: 2,
        showLiberty: true,
        showMobility: true,
        showDanger: true
      },
      units: [
        {
          id: "unit-3-1",
          code: "3-1",
          title: "隅（角）を狙おう",
          sourceUrl: "https://bassy84.net/sumi-nerau.html",
          cards: [
            {
              id: "u3-1-c1",
              heading: "隅を取る条件",
              body: "相手の石を挟むルール上、隅を取るには相手が[[X打ち]]または[[C打ち]]している必要がある。まずは相手がX・C打ちしたら隅を取るチャンスと覚える。",              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u3-1-c2",
              heading: "X打ちに対する隅取りと対角線",
              body: "相手がX打ちしたら隅を取れるが、相手の斜めライン（[[対角線]]）が1色で通っていると挟めずすぐ取れない。その場合はまず「対角線を切る」手（例：黒e3でe4を黒に変える）を打ってから次の番で隅（h1）を狙う（切り返されないよう注意）。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "......W.",
                ".....W..",
                "...BW...",
                "...WB...",
                "...B....",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["e3"], threat: ["h1"] },
              highlightCoords: ["黒e3（対角線を切る）", "次の狙い: 黒h1"],
              focusText: "注目: まず黒e3で対角線を切ると、次に黒h1が打てるようになる",
              checks: [
                { coord: "h1", player: BLACK, legal: false },
                { coord: "e3", player: BLACK, legal: true, flips: 1 },
                { after: [{ coord: "e3", player: BLACK }], coord: "h1", player: BLACK, legal: true, flips: 2 }
              ]
            },
            {
              id: "u3-1-c3",
              heading: "C打ちに対する隅取りと注意点",
              body: "相手が単独でC打ち（例：白b1）したら隅（a1）を取って辺をもうひっくり返されない石にできる。しかも取らずに放置すると反対側の隅まで取られるので「取らなければいけない」ことが多い。一方、相手が辺を確保して繋げるC打ちの場合は隅を取れない。また4隅取っても絶対勝てるわけではなく「取らされる隅」は危険だが、現段階は取れる時に取る方針でOK。",              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                ".WBB....",
                "..BB....",
                "..BBB...",
                "...WB...",
                "...BW...",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["a1"] },
              highlightCoords: ["黒a1（隅取り）"],
              focusText: "注目: 白の単独C打ち（b1）に対して黒a1で隅を確保",
              checks: [
                { coord: "a1", player: BLACK, legal: true, flips: 1 }
              ]
            }
          ]
        },
        {
          id: "unit-3-2",
          code: "3-2",
          title: "確定石とは何ですか？",
          sourceUrl: "https://bassy84.net/othello-kakuteiseki1.html",
          cards: [
            {
              id: "u3-2-c1",
              heading: "基本の数え方",
              body: "隅を取ると、そこから連続して並んでいる辺上の自分の石は二度と返らない「[[確定石]]」になる。",              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "BBBB....",
                "..WW....",
                "..WB....",
                "...WB...",
                "...BW...",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["a1", "b1", "c1", "d1"] },
              highlightCoords: ["確定石: a1〜d1"],
              focusText: "注目: 隅a1から連続するa1・b1・c1・d1は二度と返らない確定石"
            },
            {
              id: "u3-2-c2",
              heading: "内側への広がり",
              body: "隅から2辺を連続して自分の色にした場合、さらにその内側の段（階段を降りるように囲った内側すべてが自分の色の範囲）も確定石になる。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "BBBB....",
                "BBB.....",
                "BBWW....",
                "B.WWB...",
                "...BW...",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["a1", "b1", "c1", "d1", "a2", "b2", "c2", "a3", "b3", "a4"] },
              highlightCoords: ["確定石: 左上階段状の10石"],
              focusText: "注目: 緑枠の10石はすべて二度と返らない確定石"
            },
            {
              id: "u3-2-c3",
              heading: "注意点と目標",
              body: "その範囲や辺の途中に相手の石が1個でも混じっていると確定石ではなくなる（例：隅を取った直後に隣へ入り込まれて残されるケース）。終局までに確定石を33個作れば石数で勝利が確定する。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-3-3",
          code: "3-3",
          title: "辺は取り過ぎない方が良い",
          sourceUrl: "https://bassy84.net/othello-hen-1.html",
          cards: [
            {
              id: "u3-3-c1",
              heading: "初心者の辺取りと落とし穴",
              body: "辺に打てるとすぐ取り、取り返されないよう3〜4マス確保したがる人が多いが、隣の隅を相手に取られると辺ごと相手の確定石にされてしまう。辺を取っても終局まで確定石として残るわけではない。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                ".BBBBW..",
                "..WWWW..",
                "..WBBW..",
                "..WBBW..",
                "..WWWW..",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["a1"] },
              highlightCoords: ["白a1"],
              focusText: "注目: 黒が確保した上辺も、白a1で一気に白の確定石になる",
              checks: [
                { coord: "a1", player: WHITE, legal: true, flips: 4 }
              ]
            },
            {
              id: "u3-3-c2",
              heading: "隣の辺への悪影響",
              body: "上辺など1つの辺を自分が確保していると、隣の辺（右辺h4など）に打つときに1方向返しで済まず2方向以上返してしまいがちになる（盤面の黒h4は上辺e1と繋がって2方向・4石返しになる）。結果として石を取りすぎて不利になる。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "..BBBB..",
                ".....W..",
                "......W.",
                "...BBWW.",
                "...BW...",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { bad: ["h4"] },
              highlightCoords: ["黒h4（2方向・4石返し）"],
              focusText: "注目: 上辺が黒のせいでh4が2方向・4石返しになってしまう",
              checks: [
                { coord: "h4", player: BLACK, legal: true, flips: 4 }
              ]
            }
          ]
        },
        {
          id: "unit-3-4",
          code: "3-4",
          title: "理由もなくX打ちしてはいけない",
          sourceUrl: "https://bassy84.net/riyunasi-x.html",
          cards: [
            {
              id: "u3-4-c1",
              heading: "X打ちの危険性",
              body: "Xとは隅の斜め1つ内側の4マス（b2, g2, b7, g7）。理由もなく打つと簡単に隅（例：黒a1）を取られて2辺が相手の確定石になり大悪手。他に中割りなど打てる場所があるなら絶対そちらを選ぶ。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                ".W......",
                "..W.....",
                "...BB...",
                "...BW...",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["a1"], threat: ["b2", "g2", "b7", "g7"] },
              highlightCoords: ["黒a1（白b2のX打ちを咎める）"],
              focusText: "注目: 白がb2にX打ちした直後。黒a1で簡単に隅を取れる",
              checks: [
                { coord: "a1", player: BLACK, legal: true, flips: 2 }
              ]
            },
            {
              id: "u3-4-c2",
              heading: "理由のあるX打ちの予告",
              body: "追い詰められて仕方なく打つ場合は別として、中〜上級者になると「ウイング狙い」「けん制」「勝利確定のトドメ」など意味のあるX打ちも登場する（Step2初級編以降で学習）。今はまず打たないようにする。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-3-5",
          code: "3-5",
          title: "相手に隅を献上するだけの、C打ちはダメ",
          sourceUrl: "https://bassy84.net/riyunasi-c.html",
          cards: [
            {
              id: "u3-5-c1",
              heading: "無謀なC打ち",
              body: "初心者が辺を奪おうとして単独でC打ち（隅の真隣：b1など）をすることがあるが、相手に隅（a1）を取られて辺全体が相手の確定石になる大悪手。原則打ってはいけない。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                ".WWB....",
                "..BW....",
                "..BB....",
                "...WB...",
                "...BW...",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["a1"], threat: ["b1"] },
              highlightCoords: ["黒a1（白b1のC打ちを咎める）"],
              focusText: "注目: 白b1の単独C打ちに対して黒a1で上辺が確定石になる",
              checks: [
                { coord: "a1", player: BLACK, legal: true, flips: 2 }
              ]
            },
            {
              id: "u3-5-c2",
              heading: "取る側のマストと今後の例外",
              body: "相手が単独C打ちしてきたら、放置すると逆の隅を取られるため隅を取るのは半ば強制（マスト）。ただしStep2以降は「隅を取ったら相手にも隅を取られる」攻防のC打ちも登場する。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-3-6",
          code: "3-6",
          title: "初心者をぶっ倒すためには？",
          sourceUrl: "https://bassy84.net/syosinsya-taosu1.html",
          cards: [
            {
              id: "u3-6-c1",
              heading: "寄せ・詰めオセロの導入",
              body: "中割りを続けて相手の打てる場所を減らしたら、最後は「辺のやり取りで相手をX打ちへ誘導し、隅を取って勝つ」のが基本の寄せ（詰めオセロ）。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u3-6-c2",
              heading: "定番の誘導パターン①：1マス空けて打つ",
              body: "相手が辺に2〜3マスと内側の中辺を取っている形に対し、1マス空けて辺（例：黒f1）に打つことで相手の打てる場所をX打ちだけに追い込める。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "..WW....",
                "..WWW...",
                "...BB...",
                "...WB...",
                "...BW...",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["f1"] },
              highlightCoords: ["黒f1（1マス空けて辺に打つ）"],
              focusText: "注目: 白の上辺（c1・d1）から1マス空けて黒f1に打つ",
              checks: [
                { coord: "f1", player: BLACK, legal: true, flips: 1 }
              ]
            },
            {
              id: "u3-6-c3",
              heading: "定番の誘導パターン②：長方形型の隣に打つ→内側に潜る",
              body: "相手が辺と中辺を長方形のように確保している形の隣に打ち、相手に取らせたあと内側へ潜ることでX打ちへ誘導できる（内側の支え石が必要になる点にも注意）。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-3-7",
          code: "3-7",
          title: "これにてStep1・初心者修了！",
          sourceUrl: "https://bassy84.net/othello-syosin-syuryou.html",
          cards: [
            {
              id: "u3-7-c1",
              heading: "Step1の4本柱の総復習",
              body: "①石を多く取り過ぎない ②辺を取りすぎない ③中割りを意識して打つ（最重要） ④隅は狙う・意味なくX/C打ちしない。そして中割りで追い込んだら最後はX打ちへ誘導して仕留める。ここまで身につけば友人対戦でも互角以上！次はStep2（ブロック4以降）へ進もう。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            }
          ]
        }
      ],
      practice: {
        id: "practice-3",
        title: "初心者向け・中盤の練習問題No.1",
        sourceUrl: "https://bassy84.net/tyuban-mondai-syosin1.html",
        questions: [
          {
            id: "p3-1",
            code: "3-1",
            title: "問題 3-1",
            type: "board",
            turn: BLACK,
            note: "白が直前にg2へX打ちした後の黒番です（緑ドットが直前の手）。",
            initialLastMove: "g2",
            board: [
              "........",
              "......W.",
              ".....W..",
              "...BB...",
              "...BW...",
              "........",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "h1",
            highlightCoords: ["h1", "g2"],
            explanation: "白がg2にX打ちしたので、黒はh1の隅を取って確定石を作り、安全に優位を築けます。",
            checks: [
              { coord: "h1", player: BLACK, legal: true, flips: 2 }
            ]
          },
          {
            id: "p3-2",
            code: "3-2",
            title: "問題 3-2",
            type: "choice",
            turn: WHITE,
            note: "白番の局面です。黒と白のどちらが優勢でしょう？",
            question: "石数は白が圧倒的に多いですが、どちらが優勢でしょう？",
            choices: ["黒優勢", "白優勢"],
            answerIndex: 0,
            board: [
              "........",
              "..WWWW..",
              ".WWBWWW.",
              ".WWBWWW.",
              ".WWBWWW.",
              ".WWWWWW.",
              "..WWWW..",
              "........"
            ],
            moves: null,
            highlights: null,
            highlightCoords: [],
            explanation: "白の石が圧倒的に多いですが、白は打てる場所がほとんどなく隅を献上する手しか残りません。一方、黒は周囲に多数打てるため「黒優勢」です。"
          },
          {
            id: "p3-3",
            code: "3-3",
            title: "問題 3-3",
            type: "choice",
            turn: BLACK,
            note: "黒番の局面です。黒と白のどちらが優勢でしょう？",
            question: "石数は白が多いですが、どちらが優勢でしょう？",
            choices: ["黒優勢", "白優勢"],
            answerIndex: 0,
            board: [
              "........",
              "..WWWW..",
              ".WBBBBW.",
              ".WBBBBW.",
              ".WBBBBW.",
              ".WBBBBW.",
              "..WWWW..",
              "........"
            ],
            moves: null,
            highlights: null,
            highlightCoords: [],
            explanation: "白は外側に壁を作ってしまっており、有効な打てる箇所数は黒が圧倒的に多いため「黒優勢」です。"
          },
          {
            id: "p3-4",
            code: "3-4",
            title: "問題 3-4",
            type: "board",
            turn: BLACK,
            note: "他の手はC打ちになってしまう局面です。唯一の安全な辺の手を選んでください。",
            board: [
              "........",
              "........",
              "..BBBB..",
              "..BBBB..",
              "..BWWB..",
              "..BBBB..",
              ".BWBBB..",
              "...B...."
            ],
            moves: null,
            highlights: null,
            answer: "c8",
            highlightCoords: ["c8", "b8"],
            explanation: "b8はC打ちで危険ですが、c8は唯一の安全な辺の手です。ここを打って相手にX・C打ちを強制しましょう。",
            checks: [
              { coord: "c8", player: BLACK, legal: true, flips: 1 },
              { coord: "b8", player: BLACK, legal: true, flips: 1 }
            ]
          },
          {
            id: "p3-5",
            code: "3-5",
            title: "問題 3-5",
            type: "board",
            turn: WHITE,
            note: "黒が直前にb2へX打ちした後の白番です（緑ドットが直前の手）。",
            initialLastMove: "b2",
            board: [
              "........",
              ".B......",
              "..B.....",
              "...WW...",
              "...WB...",
              "........",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "a1",
            highlightCoords: ["a1", "b2"],
            explanation: "黒がb2にX打ちした直後なので、白はa1の隅を取って縦辺・上辺の確定石を狙えます。",
            checks: [
              { coord: "a1", player: WHITE, legal: true, flips: 2 }
            ]
          },
          {
            id: "p3-6",
            code: "3-6",
            title: "問題 3-6",
            type: "choice",
            turn: WHITE,
            note: null,
            question: "この盤面で、白の「確定石（二度と返らない石）」はいくつあるでしょう？",
            choices: [
              "4個（a1〜d1の上辺4石）",
              "6個（a1〜d1とa2・b2）",
              "0個（まだ確定石はない）"
            ],
            answerIndex: 0,
            board: [
              "WWWW....",
              "..BB....",
              "..BW....",
              "...WB...",
              "...BW...",
              "........",
              "........",
              "........"
            ],
            moves: null,
            highlights: { good: ["a1", "b1", "c1", "d1"] },
            highlightCoords: ["a1〜d1"],
            explanation: "左上隅a1から上辺に連続して並んでいるa1・b1・c1・d1の4石が白の確定石です。"
          },
          {
            id: "p3-7",
            code: "3-7",
            title: "問題 3-7",
            type: "choice",
            turn: WHITE,
            note: null,
            question: "左右の辺を白が押さえています。白の「確定石」はいくつあるでしょう？",
            choices: [
              "0個（隅を取っていないため確定石はなし）",
              "6個（左右の辺の白石すべて）",
              "3個（左辺の白石だけ）"
            ],
            answerIndex: 0,
            board: [
              "........",
              "........",
              "W.BBBB.W",
              "W.BWWB.W",
              "W.BWWB.W",
              "..BBBB..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            highlightCoords: [],
            explanation: "ひっかけ問題です！左右の辺を押さえていても、隅を取っていないため白の確定石は「0個（なし）」です。"
          },
          {
            id: "p3-8",
            code: "3-8",
            title: "問題 3-8",
            type: "choice",
            turn: BLACK,
            note: "黒番で同じ右辺「h4」に打つとき、1方向返しで済む（取りすぎない）のは盤面A・盤面Bのどちらでしょう？",
            question: "黒が h4 に打つとき、1方向返し（2石）で済むのはどちらの盤面？",
            choices: ["盤面A（上辺が黒）", "盤面B（上辺が白）"],
            answerIndex: 1,
            board: [
              "..BBBB..",
              ".....W..",
              "......W.",
              "...BBWW.",
              "...BW...",
              "........",
              "........",
              "........"
            ],
            boardB: [
              "..WWWW..",
              ".....W..",
              "......W.",
              "...BBWW.",
              "...BW...",
              "........",
              "........",
              "........"
            ],
            boardLabels: ["盤面A（上辺が黒）", "盤面B（上辺が白）"],
            moves: null,
            highlights: { threat: ["h4"] },
            highlightCoords: ["h4"],
            explanation: "同じh4に打つとき、上辺を自分が押さえている盤面Aでは2方向返し（4石）になってしまいますが、相手が押さえている盤面Bでは1方向返し（2石）で済むため「盤面B」が正解です。",
            checks: [
              { coord: "h4", player: BLACK, legal: true, flips: 4 }
            ]
          },
          {
            id: "p3-9",
            code: "3-9",
            title: "問題 3-9",
            type: "board",
            turn: BLACK,
            note: "序盤に白の大量取りを受けた直後の黒番です。貫通の手を選んで全滅を防ぎましょう。",
            board: [
              "........",
              "...W....",
              "........",
              "...WWW..",
              "...BWW..",
              "...WWW..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "f7",
            highlightCoords: ["f7", "e6", "d5"],
            explanation: "f7に打つとd5・e6・f7の斜めラインが両端に白石のない「貫通」状態になり、白は1手で黒を全滅させることができなくなります。",
            checks: [
              { coord: "f7", player: BLACK, legal: true, flips: 1 }
            ]
          },
          {
            id: "p3-10",
            code: "3-10",
            title: "問題 3-10",
            type: "choice",
            turn: WHITE,
            note: "白番の局面です。黒と白のどちらが優勢でしょう？",
            question: "石数は黒が多いですが、どちらが優勢でしょう？",
            choices: ["黒優勢", "白優勢"],
            answerIndex: 0,
            board: [
              "........",
              "..BBBB..",
              ".BWWBWW.",
              ".BWBBWB.",
              ".BWWWWB.",
              ".BBBBBB.",
              "..BBBB..",
              "........"
            ],
            moves: null,
            highlights: null,
            highlightCoords: [],
            explanation: "白はX打ち（b2・g2）など危険な手しか打てないのに対し、黒は周囲に多数の有効打が残っているため「黒優勢」です。"
          }
        ]
      }
    },

    /* ==================== ブロック4：中割り（続き）（Step2 初級・旧ブロック1） ==================== */
    {
      id: "block-4",
      number: 4,
      step: 2,
      stepLabel: "Step2 初級",
      title: "中割り（続き）",
      status: "ready",
      description: "むき出しになる悪い中割り・例外・大量取り・多方向返し・開放度理論を学び、実践10問で定着させます。",
      cpuPractice: {
        buttonLabel: "学んだことを試してCPUと対戦する",
        bannerText: "ブロック4目標：むき出しになりにくい中割り・開放度を意識して打ってみよう",
        level: 2,
        showLiberty: true,
        showMobility: true,
        showDanger: true
      },
      units: [
        {
          id: "unit-4-1",
          code: "4-1",
          title: "初心者レベルの中割りを更に磨く、色々な中割り",
          sourceUrl: "https://bassy84.net/othello-nakawari-hatten.html",
          cards: [
            {
              id: "u4-1-c1",
              heading: "導入",
              body: "",
              dialogues: [
                { speaker: "shota", text: "よっしゃStep2初級編だ！ え、また中割り？ Step1でもう覚えたじゃん！" },
                { speaker: "teruaki", text: "甘いな翔太。中割りには『中割りっぽく見えて実は悪手』とか『たくさん取るのに好手』みたいな奥深さがあるんだ。" },
                { speaker: "shota", text: "マジかよ！ じゃあここをマスターすれば一気に強くなれるってこと？" },
                { speaker: "teruaki", text: "そういうこと。初心者レベルから一段階レベルアップするぞ！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u4-1-c2",
              heading: "この章で学ぶ5タイプ",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "このブロックで学ぶのは5タイプだ。①むき出しになる悪い中割り ②むき出しでもOKな例外 ③大量取りの中割り。" },
                { speaker: "teruaki", text: "それに ④2〜3方向返しの中割り、⑤数値で考える開放度理論、の5つだな。" },
                { speaker: "shota", text: "おお、大量取りの中割りとか2方向返しってカッコよさそう！ 開放度理論ってのは難しそうだけど…" },
                { speaker: "teruaki", text: "開放度はざっくり概念だけ分かればOKだから安心しろ。順番に盤面で見ていこうぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u4-1-c3",
              heading: "相手の視点・予告",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "もう1つ大事な視点。『相手に中割りさせない』ってことだ。この白番、もし黒番なら c4 がキレイな中割りなんだよ。" },
                { speaker: "teruaki", text: "試しに白 e2 をタップしてみろよ。" },
                { speaker: "shota", text: "おっ、4石も返ったのにキレイな中割りだ！ あれ、しかも次の黒は c4 に打てなくなってる！？" },
                { speaker: "teruaki", text: "e6 を白に変えたから黒の c4 が消えたんだ。Step3で『消去』として詳しくやるから、今は『へぇ〜すごい』くらいでOKだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "...W.W..",
                "...BBW..",
                "...BBW..",
                "..BWBW..",
                "..WWBW..",
                "...WWW..",
                "........"
              ],
              moves: null,
              highlights: { good: ["e2"], threat: ["c4"] },
              highlightCoords: ["黒c4", "d5", "e6", "白e2"],
              focusText: "注目: 黒c4、d5、e6、白e2",
              checks: [
                { coord: "c4", player: BLACK, legal: true, flips: 1, liberty: 0 },
                { coord: "e2", player: WHITE, legal: true, flips: 4, liberty: 0 },
                { after: [{ coord: "e2", player: WHITE }], coord: "c4", player: BLACK, legal: false }
              ]
            }
          ]
        },
        {
          id: "unit-4-2",
          code: "4-2",
          title: "悪い中割り（むき出し型）",
          sourceUrl: "https://bassy84.net/othello-nakawari-tyuui.html",
          cards: [
            {
              id: "u4-2-c1",
              heading: "前提",
              body: "",
              dialogues: [
                { speaker: "shota", text: "中割りっぽい手を見つけたら、迷わずバンバン打っちゃえばいいんだろ？" },
                { speaker: "teruaki", text: "それがな、相手も強くなってくると当然中割りを狙ってくるんだよ。" },
                { speaker: "teruaki", text: "だから『自分が打ったせいで相手に中割りで反撃されないか』を確認するのが超大事なんだ。" },
                { speaker: "shota", text: "なるほど、自分の番だけじゃなくて相手の反撃も見ろってことか！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u4-2-c2",
              heading: "例1：黒b3の失敗と「返し戻し」",
              body: "",
              dialogues: [
                { speaker: "shota", text: "この盤面、黒 b3 が中割りっぽく見えるな！ タップしてみよっと。" },
                { speaker: "teruaki", text: "あー、打ったな。返った d5 の左下、c6 が空いてるだろ？ 次の白で c6 をタップしてみろ。" },
                { speaker: "shota", text: "うわっ！ 白に c6 でキレイな中割りやり返された！" },
                { speaker: "teruaki", text: "これを『[[返し戻し]]』っていうんだ。返した石の一部がむき出しだと反撃を食らう。もし c6 が埋まってれば黒 b3 は好手だったのにな。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "..BBB...",
                ".BWBWW..",
                ".BWWBB..",
                "...WBB..",
                "........",
                "........"
              ],
              moves: null,
              highlights: { bad: ["b3"], threat: ["c6"] },
              highlightCoords: ["黒b3", "反撃: 白c6"],
              focusText: "注目: 黒b3 → 反撃: 白c6",
              checks: [
                { coord: "b3", player: BLACK, legal: true, flips: 2, liberty: 1 },
                { coord: "c6", player: WHITE, legal: false },
                { after: [{ coord: "b3", player: BLACK }], coord: "c6", player: WHITE, legal: true, flips: 1, liberty: 0 }
              ]
            },
            {
              id: "u4-2-c3",
              heading: "例2：f7 vs g6 の比較",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "次は盤面で黒 f7 と黒 g6 を、『← 戻る』を使って打ち比べてみろ。" },
                { speaker: "shota", text: "どっちも斜めに2石返す手じゃん。何が違うんだ？" },
                { speaker: "teruaki", text: "g6 を打つと返った e4 が f3 側にむき出しになって、次の白に f3 で中割り反撃されるだろ？" },
                { speaker: "shota", text: "ホントだ！ でも f7 なら返った e6・d5 がどっちも囲まれてて反撃されないな！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "...BW...",
                "..BBWWW.",
                "..BWBWB.",
                "..BBWB..",
                "...BB...",
                "........"
              ],
              moves: null,
              highlights: { good: ["f7"], bad: ["g6"], threat: ["f3"] },
              highlightCoords: ["好手: f7", "悪手: g6", "反撃: 白f3"],
              focusText: "注目: 好手: f7 ／ 悪手: g6 → 反撃: 白f3",
              checks: [
                { coord: "f7", player: BLACK, legal: true, flips: 2, liberty: 0 },
                { coord: "g6", player: BLACK, legal: true, flips: 2, liberty: 1 },
                { coord: "f3", player: WHITE, legal: false },
                { after: [{ coord: "g6", player: BLACK }], coord: "f3", player: WHITE, legal: true, flips: 1, liberty: 0 }
              ]
            },
            {
              id: "u4-2-c4",
              heading: "まとめ：なぜ悪手か",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "返し戻しを許すと、相手は石を増やさずに気持ちよく反撃できるから、わざわざ相手に打てる場所を献上してるのと同じなんだ。" },
                { speaker: "shota", text: "うわ、それは絶対ダメだな！ じゃあむき出しになる手は100%打っちゃダメってこと？" },
                { speaker: "teruaki", text: "いや、実は『むき出しでもOKな例外』もあるんだ。次の単元で見ていこうぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-4-3",
          code: "4-3",
          title: "むき出しでも良い中割り",
          sourceUrl: "https://bassy84.net/othello-nakawari-mukidasiok.html",
          cards: [
            {
              id: "u4-3-c1",
              heading: "例外①：むき出し部分に相手が打てない",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "例外その1だ。この盤面で黒 b3 をタップしてみろ。さっきと同じで d5 が c6 側にむき出しになるよな？" },
                { speaker: "shota", text: "おっ、でも次の白番を見てみると…白は c6 に打てないじゃん！" },
                { speaker: "teruaki", text: "d5〜f3 が全部黒で、白が挟む石がないからな。すぐ反撃されないなら、むき出しでも良い中割りになり得るんだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "..BBBB..",
                ".BWBBW..",
                ".BWWBB..",
                "...WBB..",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["b3"], threat: ["c6"] },
              highlightCoords: ["黒b3", "返る石: c4・d5", "むき出し先: c6"],
              focusText: "注目: 黒b3（返る石: c4・d5 ／ むき出し先: c6）",
              checks: [
                { coord: "b3", player: BLACK, legal: true, flips: 2, liberty: 1 },
                { after: [{ coord: "b3", player: BLACK }], coord: "c6", player: WHITE, legal: false }
              ]
            },
            {
              id: "u4-3-c2",
              heading: "ちょっと応用編：今はさらっと読みでOK",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "ちょっとだけ応用な。黒 b3 を打つとすぐには白 c6 に打てないけど、次に白が g4 を打つと…その次で白 c6 が打てるようになっちまう。" },
                { speaker: "shota", text: "うわっ、1手あとで反撃ルートを作られちゃうのか！" },
                { speaker: "teruaki", text: "だからこの局面は先に黒が g4 を取るのが正解。まあ今は『すぐ相手が打てなければとりあえず打ってみよう』くらいの意識でOKだぞ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: true,
              collapsibleTitle: "ちょっと応用編：今はさらっと読みでOK（タップで開閉）",
              turn: BLACK,
              board: [
                "........",
                "........",
                "..BBBBB.",
                ".BWWBB..",
                ".BWWBWB.",
                "...WBBB.",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["g4"], bad: ["b3"], threat: ["c6"] },
              highlightCoords: ["黒b3", "白g4", "白c6"],
              focusText: "注目: 黒b3 → 白g4 → 白c6（黒は先にg4が好手）",
              checks: [
                { coord: "g4", player: BLACK, legal: true, flips: 1, liberty: 0 },
                { coord: "b3", player: BLACK, legal: true, flips: 2, liberty: 1 },
                { after: [{ coord: "b3", player: BLACK }], coord: "c6", player: WHITE, legal: false },
                { after: [{ coord: "b3", player: BLACK }], coord: "g4", player: WHITE, legal: true, flips: 2, liberty: 0 },
                { after: [{ coord: "b3", player: BLACK }, { coord: "g4", player: WHITE }], coord: "c6", player: WHITE, legal: true, flips: 1, liberty: 0 }
              ]
            },
            {
              id: "u4-3-c3",
              heading: "例外②：元々相手が打てる場所だった",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "例外その2だ。この盤面で黒 b3 をタップすると、やっぱり白が c6 に打てるよな？" },
                { speaker: "shota", text: "あれ、でもよく見たら黒 b3 を打つ前から、白は f6 を使って c6 に打ててたじゃん！" },
                { speaker: "teruaki", text: "そう！ 元から相手が打てる場所なら相手の手数が増えないから、それほど悪い手にはなりにくいんだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "..BBB...",
                ".BWBWW..",
                ".BWWBB..",
                "...BBW..",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["b3"], threat: ["c6"] },
              highlightCoords: ["黒b3", "返る石: c4・d5", "白c6"],
              focusText: "注目: 黒b3（返る石: c4・d5 ／ 元から白c6は合法手）",
              checks: [
                { coord: "b3", player: BLACK, legal: true, flips: 2, liberty: 1 },
                { coord: "c6", player: WHITE, legal: true },
                { after: [{ coord: "b3", player: BLACK }], coord: "c6", player: WHITE, legal: true }
              ]
            },
            {
              id: "u4-3-c4",
              heading: "まとめ",
              body: "",
              dialogues: [
                { speaker: "shota", text: "おっ、スッキリ整理できた！ むき出しでもOKなのは『①相手が打てないとき』『②元々打ててたとき』の2つだな！" },
                { speaker: "teruaki", text: "完璧！ 相手の手数を新しく増やさなければ大丈夫って覚えておけばOKだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-4-6",
          code: "4-6",
          title: "2方向返し（3方向返し）の中割り",
          sourceUrl: "https://bassy84.net/othello-2houkounakawari.html",
          cards: [
            {
              id: "u4-6-c1",
              heading: "考え方",
              body: "",
              dialogues: [
                { speaker: "shota", text: "そういえばStep1では『まず1方向返し』って習ったけど、2方向・3方向返しの中割りもあるの？" },
                { speaker: "teruaki", text: "あるぞ。2方向でも3方向でも、『返した石がちゃんと囲まれていれば』立派な好手になり得るんだ。" },
                { speaker: "shota", text: "へぇ〜！ 実際の盤面で見てみたい！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u4-6-c2",
              heading: "2方向返しの例：白b5",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "白番だ。盤面の白 b5 をタップしてみろよ。" },
                { speaker: "shota", text: "おおっ、右上と右の2方向で c4・c5 の2石が返った！ しかもどっちも完全に囲まれてる！" },
                { speaker: "teruaki", text: "だろ？ こうやって2方向とも空きマスに触れなければ、1方向の中割りと同じく超いい手になるんだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "........",
                ".BBW....",
                ".WBBW...",
                "..BWB...",
                ".WWB....",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["b5"] },
              highlightCoords: ["白b5", "返る石: c4・c5"],
              focusText: "注目: 白b5（返る石: c4・c5 ／ 開放度0）",
              checks: [
                { coord: "b5", player: WHITE, legal: true, flips: 2, liberty: 0 }
              ]
            },
            {
              id: "u4-6-c3",
              heading: "2方向返し＋大量取りの例",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "次はちょっと豪快な例。黒 e7 をタップしてみろ。" },
                { speaker: "shota", text: "うおっ、上と左上に合計6石も返った！ でも e6 が f7 側にむき出しじゃない？" },
                { speaker: "teruaki", text: "次の白で f7 を打ってみろ。f列を大量に取って外側に壁を作る悪手になるだろ？ だから怖がらずに黒 e7 を打ってOKなんだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "BBBBBW..",
                "BWBBWB..",
                "BBWBWB..",
                ".BBWWB..",
                "..BB....",
                "........"
              ],
              moves: null,
              highlights: { good: ["e7"], threat: ["f7"] },
              highlightCoords: ["黒e7", "上方向: e6・e5・e4", "左上方向: d6・c5・b4"],
              focusText: "注目: 黒e7（上: e6・e5・e4 ／ 左上: d6・c5・b4）",
              checks: [
                { coord: "e7", player: BLACK, legal: true, flips: 6, liberty: 1 },
                { after: [{ coord: "e7", player: BLACK }], coord: "f7", player: WHITE, legal: true, flips: 3, liberty: 9 }
              ]
            },
            {
              id: "u4-6-c4",
              heading: "3方向返しの例：黒e7",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "さらに3方向返しの例だ。黒 e7 をタップしてみろ。" },
                { speaker: "shota", text: "d6・e6・f6 の3方向が返ったな。あれ、白に g7 とか打たれない？" },
                { speaker: "teruaki", text: "g7 はX打ちの大悪手だし、f7 も微妙な手だから反撃の心配はいらないぞ。こういう3方向中割りもアリなんだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "........",
                "..BWWW..",
                "..BBBBB.",
                "..BWWWB.",
                "..BB....",
                "........"
              ],
              moves: null,
              highlights: { good: ["e7"], threat: ["g7"] },
              highlightCoords: ["黒e7", "返る石: d6・e6・f6"],
              focusText: "注目: 黒e7（返る石: d6・e6・f6 ／ g7はX打ち）",
              checks: [
                { coord: "e7", player: BLACK, legal: true, flips: 3, liberty: 3 },
                { after: [{ coord: "e7", player: BLACK }], coord: "g7", player: WHITE, legal: true }
              ]
            },
            {
              id: "u4-6-c5",
              heading: "注意点",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "ただし基本は『1方向 ＜ 2方向 ＜ 3方向』と方向が増えるほど悪手になりやすいからな。" },
                { speaker: "shota", text: "1方向返しと2方向返しの両方があるなら、まずは1方向から考えろってことだな！" },
                { speaker: "teruaki", text: "その通り！ 迷ったら1方向ベース、それで良い2〜3方向を見つけたら使う感じだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-4-7",
          code: "4-7",
          title: "中割りを数値化して考える「開放度理論」",
          sourceUrl: "https://bassy84.net/othello-kaihoudo.html",
          cards: [
            {
              id: "u4-7-c1",
              heading: "位置づけ",
              body: "",
              dialogues: [
                { speaker: "shota", text: "うわっ、『開放度理論』とか急に数学っぽくてムズそう…" },
                { speaker: "teruaki", text: "ビビるなって！ 返した石が『囲まれてる／むき出し』を数字で見るだけの理系っぽい考え方だよ。" },
                { speaker: "teruaki", text: "慣れれば一瞬で分かるようになるし、実戦で毎回数える必要はない。検証用の目安として知っとくだけでOKだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u4-7-c2",
              heading: "求め方",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "盤面のマスに数字（バッジ）が出てるだろ？ これが『[[開放度]]』だ。" },
                { speaker: "shota", text: "f3 が 0 で、e2 が 3 で、c1 が 12 って書いてあるな。どうやって計算してるの？" },
                { speaker: "teruaki", text: "返した石のまわり8マスにある空きマスの数を全部足した合計だ。0に近いほど好手、大きいほど相手に手数を渡す悪手になりやすいぞ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "..BB....",
                ".BBBB...",
                ".BBBBBW.",
                ".BWWWBW.",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["f3"], bad: ["c1"] },
              highlightCoords: ["白f3", "白e2", "白c1"],
              focusText: "注目: 返した石ごとの空きマス数を合計する",
              checks: [
                { coord: "f3", player: WHITE, legal: true, flips: 1, liberty: 0 },
                { coord: "e2", player: WHITE, legal: true, flips: 2, liberty: 3 },
                { coord: "c1", player: WHITE, legal: true, flips: 6, liberty: 12 }
              ]
            },
            {
              id: "u4-7-c3",
              heading: "具体例①・②の比較：白番",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "盤面で白 f3 と白 e2 を、『← 戻る』で打ち比べてみろ。" },
                { speaker: "shota", text: "f3 は e4 の1石だけ返して、e4 のまわりは空き0だから開放度 0 か！" },
                { speaker: "teruaki", text: "そう。e2 は e3・e4 の2石を返して、e3 の空きが2、e4 の空きが1で合計『開放度 3』。だから f3 のほうが断然キレイな中割りなんだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "..BB....",
                ".BBBB...",
                ".BBBBBW.",
                ".BWWWBW.",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["f3"], bad: ["e2"] },
              highlightCoords: ["白f3（e4）", "白e2（e3・e4）"],
              focusText: "注目: 白f3（返る石: e4） vs 白e2（返る石: e3・e4）",
              checks: [
                { coord: "f3", player: WHITE, legal: true, flips: 1, liberty: 0 },
                { coord: "e2", player: WHITE, legal: true, flips: 2, liberty: 3 }
              ]
            },
            {
              id: "u4-7-c4",
              heading: "具体例③：初心者の大量取り c1",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "最後にヤバい例。白 c1 をタップしてみろよ。" },
                { speaker: "shota", text: "ぎゃあ！ 6石も返って『開放度 12』！？ 下の『置ける場所』も黒がめっちゃ増えた！" },
                { speaker: "teruaki", text: "返した白石のまわりが空きだらけだからな。数字で見ると、初心者の大量取りがどれだけ危険か一発で分かるだろ？" },
                { speaker: "shota", text: "よく分かった！ 次の実践問題10問で中割りマスターしてくるぜ！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "..BB....",
                ".BBBB...",
                ".BBBBBW.",
                ".BWWWBW.",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["f3"], bad: ["c1"] },
              highlightCoords: ["白c1", "c2", "c3", "c4", "d2", "e3", "f4"],
              focusText: "注目: 白c1（返る石: c2・c3・c4・d2・e3・f4 ／ 開放度12）",
              checks: [
                { coord: "f3", player: WHITE, legal: true, flips: 1, liberty: 0 },
                { coord: "c1", player: WHITE, legal: true, flips: 6, liberty: 12 }
              ]
            }
          ]
        },
        {
          id: "unit-4-6",
          code: "4-6",
          title: "2方向返し（3方向返し）の中割り",
          sourceUrl: "https://bassy84.net/othello-2houkounakawari.html",
          cards: [
            {
              id: "u4-6-c1",
              heading: "考え方",
              body: "",
              dialogues: [
                { speaker: "shota", text: "そういえばStep1では『まず1方向返し』って習ったけど、2方向・3方向返しの中割りもあるの？" },
                { speaker: "teruaki", text: "あるぞ。2方向でも3方向でも、『返した石がちゃんと囲まれていれば』立派な好手になり得るんだ。" },
                { speaker: "shota", text: "へぇ〜！ 実際の盤面で見てみたい！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u4-6-c2",
              heading: "2方向返しの例：白b5",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "白番だ。盤面の白 b5 をタップしてみろよ。" },
                { speaker: "shota", text: "おおっ、右上と右の2方向で c4・c5 の2石が返った！ しかもどっちも完全に囲まれてる！" },
                { speaker: "teruaki", text: "だろ？ こうやって2方向とも空きマスに触れなければ、1方向の中割りと同じく超いい手になるんだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "........",
                ".BBW....",
                ".WBBW...",
                "..BWB...",
                ".WWB....",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["b5"] },
              highlightCoords: ["白b5", "返る石: c4・c5"],
              focusText: "注目: 白b5（返る石: c4・c5 ／ 開放度0）",
              checks: [
                { coord: "b5", player: WHITE, legal: true, flips: 2, liberty: 0 }
              ]
            },
            {
              id: "u4-6-c3",
              heading: "2方向返し＋大量取りの例",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "次はちょっと豪快な例。黒 e7 をタップしてみろ。" },
                { speaker: "shota", text: "うおっ、上と左上に合計6石も返った！ でも e6 が f7 側にむき出しじゃない？" },
                { speaker: "teruaki", text: "次の白で f7 を打ってみろ。f列を大量に取って外側に壁を作る悪手になるだろ？ だから怖がらずに黒 e7 を打ってOKなんだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "BBBBBW..",
                "BWBBWB..",
                "BBWBWB..",
                ".BBWWB..",
                "..BB....",
                "........"
              ],
              moves: null,
              highlights: { good: ["e7"], threat: ["f7"] },
              highlightCoords: ["黒e7", "上方向: e6・e5・e4", "左上方向: d6・c5・b4"],
              focusText: "注目: 黒e7（上: e6・e5・e4 ／ 左上: d6・c5・b4）",
              checks: [
                { coord: "e7", player: BLACK, legal: true, flips: 6, liberty: 1 },
                { after: [{ coord: "e7", player: BLACK }], coord: "f7", player: WHITE, legal: true, flips: 3, liberty: 9 }
              ]
            },
            {
              id: "u4-6-c4",
              heading: "3方向返しの例：黒e7",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "さらに3方向返しの例だ。黒 e7 をタップしてみろ。" },
                { speaker: "shota", text: "d6・e6・f6 の3方向が返ったな。あれ、白に g7 とか打たれない？" },
                { speaker: "teruaki", text: "g7 はX打ちの大悪手だし、f7 も微妙な手だから反撃の心配はいらないぞ。こういう3方向中割りもアリなんだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "........",
                "........",
                "........",
                "..BWWW..",
                "..BBBBB.",
                "..BWWWB.",
                "..BB....",
                "........"
              ],
              moves: null,
              highlights: { good: ["e7"], threat: ["g7"] },
              highlightCoords: ["黒e7", "返る石: d6・e6・f6"],
              focusText: "注目: 黒e7（返る石: d6・e6・f6 ／ g7はX打ち）",
              checks: [
                { coord: "e7", player: BLACK, legal: true, flips: 3, liberty: 3 },
                { after: [{ coord: "e7", player: BLACK }], coord: "g7", player: WHITE, legal: true }
              ]
            },
            {
              id: "u4-6-c5",
              heading: "注意点",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "ただし基本は『1方向 ＜ 2方向 ＜ 3方向』と方向が増えるほど悪手になりやすいからな。" },
                { speaker: "shota", text: "1方向返しと2方向返しの両方があるなら、まずは1方向から考えろってことだな！" },
                { speaker: "teruaki", text: "その通り！ 迷ったら1方向ベース、それで良い2〜3方向を見つけたら使う感じだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-4-7",
          code: "4-7",
          title: "中割りを数値化して考える「開放度理論」",
          sourceUrl: "https://bassy84.net/othello-kaihoudo.html",
          cards: [
            {
              id: "u4-7-c1",
              heading: "位置づけ",
              body: "",
              dialogues: [
                { speaker: "shota", text: "うわっ、『開放度理論』とか急に数学っぽくてムズそう…" },
                { speaker: "teruaki", text: "ビビるなって！ 返した石が『囲まれてる／むき出し』を数字で見るだけの理系っぽい考え方だよ。" },
                { speaker: "teruaki", text: "慣れれば一瞬で分かるようになるし、実戦で毎回数える必要はない。検証用の目安として知っとくだけでOKだぜ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u4-7-c2",
              heading: "求め方",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "盤面のマスに数字（バッジ）が出てるだろ？ これが『[[開放度]]』だ。" },
                { speaker: "shota", text: "f3 が 0 で、e2 が 3 で、c1 が 12 って書いてあるな。どうやって計算してるの？" },
                { speaker: "teruaki", text: "返した石のまわり8マスにある空きマスの数を全部足した合計だ。0に近いほど好手、大きいほど相手に手数を渡す悪手になりやすいぞ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "..BB....",
                ".BBBB...",
                ".BBBBBW.",
                ".BWWWBW.",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["f3"], bad: ["c1"] },
              highlightCoords: ["白f3", "白e2", "白c1"],
              focusText: "注目: 返した石ごとの空きマス数を合計する",
              checks: [
                { coord: "f3", player: WHITE, legal: true, flips: 1, liberty: 0 },
                { coord: "e2", player: WHITE, legal: true, flips: 2, liberty: 3 },
                { coord: "c1", player: WHITE, legal: true, flips: 6, liberty: 12 }
              ]
            },
            {
              id: "u4-7-c3",
              heading: "具体例①・②の比較：白番",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "盤面で白 f3 と白 e2 を、『← 戻る』で打ち比べてみろ。" },
                { speaker: "shota", text: "f3 は e4 の1石だけ返して、e4 のまわりは空き0だから開放度 0 か！" },
                { speaker: "teruaki", text: "そう。e2 は e3・e4 の2石を返して、e3 の空きが2、e4 の空きが1で合計『開放度 3』。だから f3 のほうが断然キレイな中割りなんだ。" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "..BB....",
                ".BBBB...",
                ".BBBBBW.",
                ".BWWWBW.",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["f3"], bad: ["e2"] },
              highlightCoords: ["白f3（e4）", "白e2（e3・e4）"],
              focusText: "注目: 白f3（返る石: e4） vs 白e2（返る石: e3・e4）",
              checks: [
                { coord: "f3", player: WHITE, legal: true, flips: 1, liberty: 0 },
                { coord: "e2", player: WHITE, legal: true, flips: 2, liberty: 3 }
              ]
            },
            {
              id: "u4-7-c4",
              heading: "具体例③：初心者の大量取り c1",
              body: "",
              dialogues: [
                { speaker: "teruaki", text: "最後にヤバい例。白 c1 をタップしてみろよ。" },
                { speaker: "shota", text: "ぎゃあ！ 6石も返って『開放度 12』！？ 下の『置ける場所』も黒がめっちゃ増えた！" },
                { speaker: "teruaki", text: "返した白石のまわりが空きだらけだからな。数字で見ると、初心者の大量取りがどれだけ危険か一発で分かるだろ？" },
                { speaker: "shota", text: "よく分かった！ 次の実践問題10問で中割りマスターしてくるぜ！" }
              ],
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "........",
                "..BB....",
                ".BBBB...",
                ".BBBBBW.",
                ".BWWWBW.",
                "........",
                "........",
                "........"
              ],
              moves: null,
              highlights: { good: ["f3"], bad: ["c1"] },
              highlightCoords: ["白c1", "c2", "c3", "c4", "d2", "e3", "f4"],
              focusText: "注目: 白c1（返る石: c2・c3・c4・d2・e3・f4 ／ 開放度12）",
              checks: [
                { coord: "f3", player: WHITE, legal: true, flips: 1, liberty: 0 },
                { coord: "c1", player: WHITE, legal: true, flips: 6, liberty: 12 }
              ]
            }
          ]
        }
      ],
      practice: {
        id: "practice-4",
        title: "初級中割り・実践問題No.1",
        sourceUrl: "https://bassy84.net/nakawarimondai-syokyu1.html",
        questions: [
          {
            id: "p4-1",
            code: "4-1",
            title: "問題 4-1",
            type: "board",
            turn: WHITE,
            note: null,
            board: [
              "........",
              "..WWB...",
              "..WBBW..",
              "..WWBBW.",
              "...WWBW.",
              "....WW..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "g6",
            highlightCoords: ["g6", "f5", "e4", "d3"],
            explanation: "3石返し（f5・e4・d3）の中割り。左上方向にズバっと取りますが、返した石はすべて囲まれています（開放度0）。相手に反撃もされない、キレイな中割りです。",
            checks: [
              { coord: "g6", player: WHITE, legal: true, flips: 3, liberty: 0 }
            ]
          },
          {
            id: "p4-2",
            code: "4-2",
            title: "問題 4-2",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              "........",
              "..BBBB..",
              "..BWWW..",
              "..BBBBB.",
              "...WW...",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "g4",
            highlightCoords: ["g4", "f4", "g3"],
            explanation: "3石返し（f4・e4・d4）の中割り。左方向にズバっと取りますが、返した石はきれいに囲まれています。f4の右上（g3）は空いていますが、ここの白は悪手なので問題ないです。※この局面は定石『[[縦取り殺され]]（通称：タテコロ）』の形が題材になっています。",
            checks: [
              { coord: "g4", player: BLACK, legal: true, flips: 3, liberty: 1 }
            ]
          },
          {
            id: "p4-3",
            code: "4-3",
            title: "問題 4-3",
            type: "board",
            turn: WHITE,
            note: null,
            board: [
              "........",
              "........",
              "........",
              "..BWWW..",
              "..BWBW..",
              "...WB...",
              "...W.W..",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "e7",
            highlightCoords: ["e7", "e5", "e6", "f6"],
            explanation: "返した石はe5・e6。するとf6が空いていますが、今は黒がここに中割りできません。このような場合e7が好手になります。",
            checks: [
              { coord: "e7", player: WHITE, legal: true, flips: 2, liberty: 2 },
              { after: [{ coord: "e7", player: WHITE }], coord: "f6", player: BLACK, legal: false }
            ]
          },
          {
            id: "p4-4",
            code: "4-4",
            title: "問題 4-4",
            type: "board",
            turn: WHITE,
            note: "黒が直前にf7へ打った後の盤面（緑ドットが直前の手）",
            initialLastMove: "f7",
            board: [
              "........",
              "........",
              "........",
              "..WWWB..",
              "..WBWW..",
              "...WBW..",
              ".....B..",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "c6",
            highlightCoords: ["f7", "d5", "c6"],
            explanation: "黒のf7は一見中割りっぽく見えますが、返したd5の石がc6側にむき出しになっています。ここに白は打てるうえ、きれいな中割り（開放度0の返し戻し）なのでとても良い手です。",
            checks: [
              { coord: "c6", player: WHITE, legal: true, flips: 1, liberty: 0 }
            ]
          },
          {
            id: "p4-5",
            code: "4-5",
            title: "問題 4-5",
            type: "board",
            turn: WHITE,
            note: null,
            board: [
              "........",
              "...WW...",
              "..WWBBW.",
              "..WBWWW.",
              "..WWBB..",
              "........",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "f2",
            highlightCoords: ["f2", "f3", "e3", "d4", "g2"],
            explanation: "返した石は下方向にf3、左下方向にe3・d4。2方向返しですが囲まれています。f3はg2方向がむき出しですが、ここはX打ち（黒視点で大悪手）なので気にしなくて大丈夫です。",
            checks: [
              { coord: "f2", player: WHITE, legal: true, flips: 3, liberty: 1 }
            ]
          },
          {
            id: "p4-6",
            code: "4-6",
            title: "問題 4-6",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              ".W......",
              ".BBBBBW.",
              ".BWBWBW.",
              ".BWWBB..",
              "...BBB..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "c6",
            highlightCoords: ["c6", "c4", "c5", "d5", "e4", "b6"],
            explanation: "返した石は上方向にc4・c5、右上方向にd5・e4。2方向・4石返しの大量取りですが囲まれています。c5はb6方向がむき出しですが、次の白b6は外側に壁を作る悪手（3石返し・開放度9）なので気にしなくて大丈夫です。",
            checks: [
              { coord: "c6", player: BLACK, legal: true, flips: 4, liberty: 1 },
              { after: [{ coord: "c6", player: BLACK }], coord: "b6", player: WHITE, legal: true, flips: 3, liberty: 9 }
            ]
          },
          {
            id: "p4-7",
            code: "4-7",
            title: "問題 4-7",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              "........",
              "BBBBBBB.",
              "BWWWWW..",
              "BBBBBBB.",
              "...WW...",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "g4",
            highlightCoords: ["g4", "f4", "e4", "d4", "c4", "b4"],
            explanation: "5石返し（f4・e4・d4・c4・b4）の中割り。左方向にズバっと取りますが、返した石はすべて囲まれている（開放度0）ため白から反撃を受けません。良い手です。",
            checks: [
              { coord: "g4", player: BLACK, legal: true, flips: 5, liberty: 0 }
            ]
          },
          {
            id: "p4-8",
            code: "4-8",
            title: "問題 4-8",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              "..BBB...",
              "..WWB...",
              ".BBBB...",
              "...BWW..",
              ".....B..",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "b3",
            highlightCoords: ["b3", "c3", "d3", "b2", "a1"],
            explanation: "返す石はc3・d3。c3のb2方向がむき出しで白は打てますが、b2はX打ちです。白が打てば黒はa1の隅を取れるため大悪手で、警戒する必要はありません。よって黒b3が好手です。",
            checks: [
              { coord: "b3", player: BLACK, legal: true, flips: 2, liberty: 1 },
              { after: [{ coord: "b3", player: BLACK }], coord: "b2", player: WHITE, legal: true },
              { after: [{ coord: "b3", player: BLACK }, { coord: "b2", player: WHITE }], coord: "a1", player: BLACK, legal: true }
            ]
          },
          {
            id: "p4-9",
            code: "4-9",
            title: "問題 4-9",
            type: "board",
            turn: WHITE,
            note: null,
            board: [
              "........",
              "........",
              "........",
              ".WWWWWW.",
              "..WBBB..",
              ".WWWWWW.",
              "...BB...",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "g5",
            highlightCoords: ["g5", "d5", "e5", "f5", "b5"],
            explanation: "返す石はd5・e5・f5の3石で、すべてきれいに囲まれています（開放度0）。もし黒番ならb5が1石返しの中割りになるため、白が先にg5へ打って黒のb5を防いでいるとても良い手です。※元記事ではこのテーマの例として虎大量定石からの分岐が使われています。",
            checks: [
              { coord: "b5", player: BLACK, legal: true, flips: 1, liberty: 0 },
              { coord: "g5", player: WHITE, legal: true, flips: 3, liberty: 0 },
              { after: [{ coord: "g5", player: WHITE }], coord: "b5", player: BLACK, legal: false }
            ]
          },
          {
            id: "p4-10",
            code: "4-10",
            title: "問題 4-10",
            type: "board",
            turn: BLACK,
            note: null,
            board: [
              "........",
              "........",
              "..WBB...",
              "..WBBWB.",
              "...BBWB.",
              "...WBBB.",
              "........",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "f3",
            highlightCoords: ["f3", "f4", "f5", "g3"],
            explanation: "縦方向に2石（f4・f5）取る中割り。f4はg3方向がむき出しで白は打てますが、白g3は5石もの大量取りのうえ上方が完全にむき出しになる大悪手なので問題ありません。※元記事では4-9の続きの定石進行が使われています。",
            checks: [
              { coord: "f3", player: BLACK, legal: true, flips: 2, liberty: 1 },
              { after: [{ coord: "f3", player: BLACK }], coord: "g3", player: WHITE, legal: true, flips: 5 }
            ]
          }
        ]
      }
    },

    /* ==================== ブロック5：先に少し終盤について（Step2 初級） ==================== */
    {
      id: "block-5",
      number: 5,
      step: 2,
      stepLabel: "Step2 初級",
      title: "先に少し終盤について",
      status: "ready",
      description: "手止まり・偶数理論・逆偶数理論・カウンティングなど、初級でもすぐ勝率が上がる終盤の基本戦術を学び、演習10問で定着させます。",
      cpuPractice: {
        buttonLabel: "学んだことを試してCPUと対戦する",
        bannerText: "ブロック5目標：1マス空きの手止まり・3マス空き（偶数理論）・最終盤のカウンティングを意識して勝ち切ろう！",
        level: 2,
        showLiberty: false,
        showMobility: true,
        showDanger: false
      },
      units: [
        {
          id: "unit-5-1",
          code: "5-1",
          title: "オセロの終盤って意外に簡単？？",
          sourceUrl: "https://bassy84.net/othello-syuban-kantan.html",
          cards: [
            {
              id: "u5-1-c1",
              heading: "終盤の全体像：空きマスは四隅の周辺に残りやすい",
              body: "中盤まで互角に進んでいても、最後の10手前後（終盤）の打ち方を知っているだけで勝敗は大きく変わる。終盤は四隅の周辺に1〜3マス程度の空き領域が残ることが多く、いくつかの基本原則を押さえるだけで一気に勝ち切れるようになる。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u5-1-c2",
              heading: "このブロックで学ぶ終盤の4本柱",
              body: "初級段階でまずは次の4つを押さえよう。これだけでも終盤の逆転勝ち・逃げ切りが一気に増える。",
              bullets: [
                "最後の1マスを埋める（手止まりを打つ）",
                "奇数空きに打つ（偶数理論・逆偶数理論）",
                "相手に隅を取られても手止まりを打つ",
                "残り2〜4マス空きになったら地道に数える（カウンティング）"
              ],
              listType: "ol",
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u5-1-c3",
              heading: "具体例：1マス空き（g2）を埋める威力",
              body: "黒番（初期：黒33−白29、残り2マス）。右上の1マス空き g2 を黒が埋めれば7石返して黒40−白24で圧勝する。逆に a8 に打って白に g2（4石返し）を譲ると黒31−白33で逆転負けしてしまう。終盤の1手の重みを盤面で確かめよう。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "BBBBBBBB",
                "BWBBBB.B",
                "BWWWWWWB",
                "BWWWWWWB",
                "BWWBBWWB",
                "BWWWWWWB",
                "BBWWWWWB",
                ".WBBBBBB"
              ],
              moves: null,
              highlights: { good: ["g2"], bad: ["a8"] },
              highlightCoords: ["好手: 黒g2（7石返し）", "悪手: 黒a8（白g2で逆転）"],
              focusText: "注目: 黒g2なら黒40−白24で勝ち、黒a8だと白g2で黒31−白33の逆転負け",
              checks: [
                { coord: "g2", player: BLACK, legal: true, flips: 7 },
                { coord: "a8", player: BLACK, legal: true, flips: 1 },
                { after: [{ coord: "g2", player: BLACK }], coord: "a8", player: WHITE, legal: true, flips: 1 },
                { after: [{ coord: "a8", player: BLACK }], coord: "g2", player: WHITE, legal: true, flips: 4 }
              ]
            }
          ]
        },
        {
          id: "unit-5-2",
          code: "5-2",
          title: "最後の1マスを埋める（手止まりを打つ）",
          sourceUrl: "https://bassy84.net/othello-tedomari-utukoto.html",
          cards: [
            {
              id: "u5-2-c1",
              heading: "手止まりとは？なぜ重要なのか",
              body: "終盤の隅周辺などにポツンとできた最後の1マス空きを自分の番で埋めることを「[[手止まり]]」と呼ぶ。自分が埋めればその領域の確定石を増やせて、しかも相手に別の場所を打たせられる。逆に放置して相手に埋められると、実質2手分の損になるうえ周辺の確定石まで失いやすい。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u5-2-c2",
              heading: "具体盤面：1マス空き（h2）を確実に埋める",
              body: "右上に1マス空き（h2）、左下に2マス空き（a8・b8）がある黒番。ここで黒は迷わず h2 の手止まりを打とう（4石返しで右辺がすべて黒の確定石になる）。もし左下の b8 に手を出すと、直後に白に h2（5石返し）を埋められて大きく損をする。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "WWWWWWWB",
                "WWBBBBB.",
                "WWBWWBWW",
                "WWBWWBWW",
                "WWBBBWWW",
                "WWBWWBWB",
                "BBWWWWBB",
                "..WWWWBB"
              ],
              moves: null,
              highlights: { good: ["h2"], bad: ["b8"] },
              highlightCoords: ["好手: 黒h2（手止まり）", "悪手: 黒b8（白h2を許す）"],
              focusText: "注目: 黒h2で右辺を確定石にしつつ手止まりを確保",
              checks: [
                { coord: "h2", player: BLACK, legal: true, flips: 4 },
                { coord: "b8", player: BLACK, legal: true, flips: 6 },
                { after: [{ coord: "b8", player: BLACK }], coord: "h2", player: WHITE, legal: true, flips: 5 }
              ]
            },
            {
              id: "u5-2-c3",
              heading: "例外：2箇所の1マス空きと「余裕手」",
              body: "a1 と h8 の2箇所に1マス空きがある黒番。h8 は白からは打てない「[[余裕手]]」なので後回しにし、白も打てる a1 から先に埋めよう。黒 a1 のあと白は h8 に打てずパスになり、黒が連打で h8 も独り占めできる。先に h8 を打つと白に a1 の隅を奪われてしまう。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                ".WBBBBBB",
                "BWWBBBBB",
                "WWBBBBBB",
                "WWWWBBBB",
                "WWWWBBBB",
                "WWWWBBBB",
                "WWWWBBWW",
                "WWWWBBW."
              ],
              moves: null,
              highlights: { good: ["a1"], bad: ["h8"] },
              highlightCoords: ["好手: 黒a1（白も打てる方から埋める）", "余裕手: h8（白は打てない）"],
              focusText: "注目: 白はh8に打てないため、黒a1→白パス→黒h8の連打になる",
              checks: [
                { coord: "a1", player: BLACK, legal: true, flips: 2 },
                { coord: "a1", player: WHITE, legal: true, flips: 1 },
                { coord: "h8", player: BLACK, legal: true, flips: 3 },
                { coord: "h8", player: WHITE, legal: false },
                { after: [{ coord: "a1", player: BLACK }], coord: "h8", player: WHITE, legal: false },
                { after: [{ coord: "h8", player: BLACK }], coord: "a1", player: WHITE, legal: true, flips: 1 }
              ]
            }
          ]
        },
        {
          id: "unit-5-3",
          code: "5-3",
          title: "偶数理論とは何か？（3マス空きを狙う）",
          sourceUrl: "https://bassy84.net/othello-guusuu.html",
          cards: [
            {
              id: "u5-3-c1",
              heading: "基本：2マス空きは後から打つ方が得",
              body: "隅の周辺にできた2マス空きは、先に打った側が直後に相手へ「手止まり（残り1マス）」を献上する形になりやすい。そのため2マス空きには極力自分から手を出さず、相手に先に打たせて自分が手止まりを取る方が圧倒的に石を残しやすい。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u5-3-c2",
              heading: "具体盤面：3マス空きに先着する「偶数理論」",
              body: "左上に2マス空き（a1・b1）、右下に3マス空き（h7・g8・h8）がある白番。ここで白は3マス空きの g8 に先着しよう。すると「2マス空き×2」の状態で黒に手番を渡せるため、黒がどちらに打っても白が両方の手止まり（a1 と h8）を回収できる。これが「[[偶数理論]]」だ。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: WHITE,
              board: [
                "..WBBBBB",
                "WWBBBBBB",
                "WBBBBBBB",
                "WWBWWBBB",
                "WWBBWBBB",
                "WWBBBWWW",
                "WWBBBWW.",
                "WWBBBB.."
              ],
              moves: null,
              highlights: { good: ["g8"], bad: ["b1"] },
              highlightCoords: ["好手: 白g8（3マス空きに先着）", "悪手: 白b1（2マス空きに先着）"],
              focusText: "注目: 白g8で「2マス空き×2」にして黒に渡すと、白が両方の手止まりを取れる",
              checks: [
                { coord: "g8", player: WHITE, legal: true, flips: 4 },
                { coord: "b1", player: WHITE, legal: true, flips: 2 },
                { coord: "a1", player: WHITE, legal: false },
                { coord: "h7", player: WHITE, legal: false },
                { coord: "h8", player: WHITE, legal: false },
                { after: [{ coord: "g8", player: WHITE }, { coord: "b1", player: BLACK }], coord: "a1", player: WHITE, legal: true, flips: 2 },
                { after: [{ coord: "g8", player: WHITE }, { coord: "h7", player: BLACK }], coord: "h8", player: WHITE, legal: true, flips: 1 }
              ]
            },
            {
              id: "u5-3-c3",
              heading: "5・7マス空き／隅取りの罠／白番有利の理由",
              body: "3マス空きだけでなく、5マス空きや7マス空きといった「奇数空き」でも考え方は同じ（自分から打って偶数空きに変えて渡す）。また2マス空きにある隅を欲張って先に取ると、手止まりを奪われて逆に負けるケースも多い。オセロは60手制なので途中パスがなければ白番のときに奇数空きが残りやすく、偶数理論は特に白番で強力な武器になる（黒番の対抗策は次単元で学ぶ）。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-5-4",
          code: "5-4",
          title: "逆偶数理論（＝奇数理論）とは？",
          sourceUrl: "https://bassy84.net/othello-kisuriron.html",
          cards: [
            {
              id: "u5-4-c1",
              heading: "黒番の切り札：逆偶数理論（奇数理論）",
              body: "パスがなければ白番が偶数理論を使いやすいが、黒番にも強力な対抗戦術がある。それが「[[逆偶数理論（奇数理論）]]」。白が打てない奇数空き（3マス空きや中盤の1マス空き）ができたら、黒は自分から手を出さず最後まで温存する。すると最後に白が打てる場所を失ってパスになり、黒が手止まりと連打を奪える。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u5-4-c2",
              heading: "具体盤面：白が打てない3マス空きを温存する",
              body: "左上に1マス空き（a1）、右下に3マス空き（h7・g8・h8）がある黒番。右下の3マスはどれも白からは打てない。ここで黒が a1 を打って右下を温存すると、次の白番は打てる場所がなくパスになり、黒が右下3マス空きに先着して手止まりまで奪える。先に g8 へ手を出してしまうとパス誘発が消えて大損する。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                ".WBBBBBB",
                "BWWBBBBB",
                "WWBBBBBB",
                "WWBBBBBB",
                "WWBBBBBB",
                "WWBBBBWW",
                "WWBBBWW.",
                "WWBBBW.."
              ],
              moves: null,
              highlights: { good: ["a1"], bad: ["g8"] },
              highlightCoords: ["好手: 黒a1（右下3マスを温存→白パス）", "悪手: 黒g8（温存を崩す）"],
              focusText: "注目: 白は右下3マスに打てないため、黒a1で白をパスに追い込める",
              checks: [
                { coord: "a1", player: BLACK, legal: true, flips: 2 },
                { coord: "g8", player: BLACK, legal: true, flips: 4 },
                { coord: "h7", player: WHITE, legal: false },
                { coord: "g8", player: WHITE, legal: false },
                { coord: "h8", player: WHITE, legal: false },
                { after: [{ coord: "a1", player: BLACK }], coord: "h7", player: WHITE, legal: false },
                { after: [{ coord: "a1", player: BLACK }], coord: "g8", player: WHITE, legal: false },
                { after: [{ coord: "a1", player: BLACK }], coord: "h8", player: WHITE, legal: false }
              ]
            },
            {
              id: "u5-4-c3",
              heading: "温存の例外：詰んでしまうときは打ってOK",
              body: "白が打てない3マス空きや中盤の1マス空きは温存するのが基本だが、例外もある。それを温存しようとしたせいで他にX打ちなどの大悪手しか打てなくなり詰んでしまう場合は、無理にこだわらず温存を捨てて打つ判断も大切。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-5-5",
          code: "5-5",
          title: "相手に隅を取られても、手止まりは打つ！",
          sourceUrl: "https://bassy84.net/othello-sumitoraretemo-tedomari.html",
          cards: [
            {
              id: "u5-5-c1",
              heading: "隅を取られた後こそ1マス空きを見逃さない",
              body: "終盤に相手に隅を取られると、「どうせ隣の辺も取られるから」と諦めて1マス空きを放置してしまいがち。しかし相手も打てる1マス空きに手止まりを打てば、1手ぶん手数を稼いで相手に別の場所を打たせられるうえ、辺を丸ごと確定石にされる被害も防げる。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u5-5-c2",
              heading: "具体盤面：隅を取られても b8 の手止まりを打つ",
              body: "左下隅 a8 と右下隅 h8 を白に取られている黒番。下辺には1マス空き b8 が残っている。ここで黒が右上の g1 に手を出すと、直後に白 b8（5石返し）で下辺をすべて白の確定石にされてしまう。隅を取られていても、まずは b8 の手止まりを打って辺を守りつつ手数を稼ごう。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                "BBBBBB..",
                "BBBBWWWW",
                "BBBWWWWW",
                "BBBWWWWW",
                "BBBBWWWW",
                "BBBBWWWW",
                "BWWWWWWW",
                "W.BBBBBW"
              ],
              moves: null,
              highlights: { good: ["b8"], bad: ["g1"] },
              highlightCoords: ["好手: 黒b8（手止まりで辺を守る）", "悪手: 黒g1（白b8で下辺5石を失う）"],
              focusText: "注目: 隅a8・h8が白でも、黒b8の手止まりを打てば下辺5石を守りつつ手得できる",
              checks: [
                { coord: "b8", player: BLACK, legal: true, flips: 2 },
                { coord: "g1", player: BLACK, legal: true, flips: 9 },
                { after: [{ coord: "g1", player: BLACK }], coord: "b8", player: WHITE, legal: true, flips: 5 }
              ]
            },
            {
              id: "u5-5-c3",
              heading: "例外：相手が打てない1マス空きなら温存",
              body: "もし隅を取られた隣にできた1マス空きに「相手からは打てない」状態なら、急いで埋める必要はない。その場合は相手が打てない余裕手として温存しておき、終盤のパス回避や手番調整に使う方が得になる。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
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
          id: "unit-5-6",
          code: "5-6",
          title: "最終盤の勝ち方「カウンティング」",
          sourceUrl: "https://bassy84.net/othello-counting.html",
          cards: [
            {
              id: "u5-6-c1",
              heading: "残り2〜4マス空きは「カウンティング」が最強",
              body: "残り2〜4マス空きなどの最終盤では、偶数理論や隅取りといった一般的な手筋より、最終的な石数を実際に数える「[[カウンティング]]」が最も確実な勝ち方になる。次のルールを押さえると素早く数えられる。",
              bullets: [
                "今の自分の石数をスタート地点にする（全64マスなので33石以上になれば勝ち！）",
                "自分が打つ手：置いた1石 ＋ 返した石数 だけ自分の石に足す",
                "相手が打つ手：相手が置いた石自体は自分の石を減らさないため、相手に返された石数だけ自分の石から引く"
              ],
              listType: "ul",
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            },
            {
              id: "u5-6-c2",
              heading: "具体盤面：残り2マス空き（隅を取ると負け！）",
              body: "黒番（初期：黒31−白31、残り a1 と h5 の2マス）。隅 a1 を取ると黒+2（1石返し）のあと白 h5 で3石返され、黒30−白34で負けてしまう。一方、黒 h5 なら黒+3（2石返し）のあと白 a1 は1石返しに抑えられ、黒33−白31で逆転勝ち！実際に数えて確かめよう。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              turn: BLACK,
              board: [
                ".WBBBBBW",
                "BBBBBBBB",
                "WWBWWBBB",
                "WWWBWWBB",
                "WWWWBWW.",
                "WWWWWBWB",
                "WWWWWBBB",
                "WWWWBBBB"
              ],
              moves: null,
              highlights: { good: ["h5"], bad: ["a1"] },
              highlightCoords: ["好手: 黒h5（最終 黒33−白31で勝ち）", "罠: 黒a1（最終 黒30−白34で負け）"],
              focusText: "注目: 初期 黒31−白31。黒h5→白a1なら33−31で勝ち、黒a1→白h5なら30−34で負け",
              checks: [
                { coord: "h5", player: BLACK, legal: true, flips: 2 },
                { coord: "a1", player: BLACK, legal: true, flips: 1 },
                { after: [{ coord: "h5", player: BLACK }], coord: "a1", player: WHITE, legal: true, flips: 1 },
                { after: [{ coord: "a1", player: BLACK }], coord: "h5", player: WHITE, legal: true, flips: 3 }
              ]
            },
            {
              id: "u5-6-c3",
              heading: "残り3〜4マス以上の数え方のコツ",
              body: "残り3マス空きでも「自分が1手打ったあと、残り2マスで相手が打つ一番厳しい手」を数えれば最善が見つかる。残り4マス以上になっても、非合法手や明らかな悪手は候補から外れるため、実戦ですべてのパターンを数え上げる必要はない。まずは残り2〜3マスで必ず数える習慣をつけよう。",
              bullets: null,
              listType: null,
              collapsible: false,
              collapsibleTitle: null,
              noBoard: true,
              turn: null,
              board: null,
              moves: null,
              highlights: null,
              highlightCoords: [],
              focusText: ""
            }
          ]
        }
      ],
      practice: {
        id: "practice-5",
        title: "全体レベルUP・終盤演習問題",
        sourceUrl: "https://bassy84.net/othello.zentai-ensyuu1.html",
        questions: [
          {
            id: "p5-1",
            code: "5-1",
            title: "問題 5-1",
            type: "board",
            turn: BLACK,
            note: "右上に1マス空き、左下に2マス空きがある黒番です。終盤の基本に沿って最善手を選んでください。",
            board: [
              "BBWWWWB.",
              "BBBBBBWW",
              "BBBBBBWB",
              "BBWWWBWB",
              "BBWWBWWB",
              "BBBWWBWB",
              "BBWWWWBB",
              "..BBBBBB"
            ],
            moves: null,
            highlights: null,
            answer: "h1",
            highlightCoords: ["h1", "b8"],
            explanation: "正解は h1 です。右上の1マス空き（手止まり）を確実に埋めることで、隅と右辺の確定石を確保しながら2マス空き（a8・b8）の対応を白に押し付けられます。b8 に打つと白に h1 を奪われてしまいます。",
            checks: [
              { coord: "h1", player: BLACK, legal: true, flips: 2 },
              { coord: "b8", player: BLACK, legal: true, flips: 2 },
              { after: [{ coord: "b8", player: BLACK }], coord: "h1", player: WHITE, legal: true, flips: 1 }
            ]
          },
          {
            id: "p5-2",
            code: "5-2",
            title: "問題 5-2",
            type: "board",
            turn: WHITE,
            note: "左上（a1）と右下（h8）の2箇所に1マス空きがある白番です。どちらから埋めるべきでしょう？",
            board: [
              ".BWWWWWW",
              "BBWWWWWW",
              "WWWWBBBB",
              "WWWWBBBB",
              "WWWWBBBB",
              "WWWWWWBB",
              "WWWWWWBW",
              "WWWWWWB."
            ],
            moves: null,
            highlights: null,
            answer: "h8",
            highlightCoords: ["h8", "a1"],
            explanation: "正解は h8 です。a1 は黒からは打てない「余裕手」なので後回しにし、黒も打てる h8 から先に埋めます。白 h8 のあと黒は a1 に打てずパスになり、白が連打で a1 も獲得できます。",
            checks: [
              { coord: "h8", player: WHITE, legal: true, flips: 2 },
              { coord: "h8", player: BLACK, legal: true, flips: 1 },
              { coord: "a1", player: WHITE, legal: true, flips: 3 },
              { coord: "a1", player: BLACK, legal: false },
              { after: [{ coord: "h8", player: WHITE }], coord: "a1", player: BLACK, legal: false }
            ]
          },
          {
            id: "p5-3",
            code: "5-3",
            title: "問題 5-3",
            type: "board",
            turn: WHITE,
            note: "右上に2マス空き（g1・h1）、左下に3マス空き（a7・a8・b8）がある白番です。偶数理論を使って打ってください。",
            board: [
              "BBBBBW..",
              "BBBBBBWW",
              "BBBBBBBW",
              "BBBWBBBW",
              "WWBBBBBW",
              "WWBBBBBW",
              ".WBBBBBW",
              "..BBWWWW"
            ],
            moves: null,
            highlights: null,
            answer: "b8",
            highlightCoords: ["b8", "g1"],
            explanation: "正解は b8 です。3マス空き（奇数空き）に先着することで「2マス空き×2」の状態で黒に手番を渡せます。黒が右上・左下のどちらに打っても、白が両方の手止まりを取れる偶数理論の基本形です。",
            checks: [
              { coord: "b8", player: WHITE, legal: true, flips: 7 },
              { coord: "g1", player: WHITE, legal: true, flips: 2 },
              { coord: "h1", player: WHITE, legal: false },
              { coord: "a7", player: WHITE, legal: false },
              { coord: "a8", player: WHITE, legal: false }
            ]
          },
          {
            id: "p5-4",
            code: "5-4",
            title: "問題 5-4",
            type: "board",
            turn: WHITE,
            note: "左上に4マス空き（a1・b1・a2・b2）、右下に3マス空き（h7・g8・h8）がある白番です。",
            board: [
              "..WBBBBB",
              "..WBBBBB",
              "WWBBBBBB",
              "WWBWWBBB",
              "WWBBWBBB",
              "WWBBBWWW",
              "WWBBBWW.",
              "WWBBBB.."
            ],
            moves: null,
            highlights: null,
            answer: "g8",
            highlightCoords: ["g8", "b2"],
            explanation: "正解は g8 です。左上は4マス空き（偶数空き）なので自分から手を出すと不利になります。まずは3マス空き（奇数空き）の g8 に先着して「4マス空き＋2マス空き」の偶数領域2つで黒に渡しましょう。",
            checks: [
              { coord: "g8", player: WHITE, legal: true, flips: 4 },
              { coord: "b2", player: WHITE, legal: true, flips: 1 },
              { coord: "a1", player: WHITE, legal: false },
              { coord: "b1", player: WHITE, legal: false },
              { coord: "a2", player: WHITE, legal: false },
              { coord: "h7", player: WHITE, legal: false },
              { coord: "h8", player: WHITE, legal: false }
            ]
          },
          {
            id: "p5-5",
            code: "5-5",
            title: "問題 5-5",
            type: "board",
            turn: WHITE,
            note: "左上隅 a1 が今すぐ取れる白番ですが、右下に3マス空きがあります。罠を見抜いて最善手を選んでください。",
            board: [
              "..WBBBBB",
              "BBBBBBBB",
              "WBBBBBBB",
              "WWBWWBBB",
              "WWBBWBBB",
              "WWBBBWWW",
              "WWBBBWW.",
              "WWBBBB.."
            ],
            moves: null,
            highlights: null,
            answer: "g8",
            highlightCoords: ["g8", "a1"],
            explanation: "正解は g8 です。黒は a1 に打てないため、白が今すぐ隅 a1 に飛びつく必要はありません。先に3マス空きの g8 を打って偶数理論をキープすれば、黒が b1 を打ったあとに白が a1 の隅を手止まりで取れます。",
            checks: [
              { coord: "g8", player: WHITE, legal: true, flips: 4 },
              { coord: "a1", player: WHITE, legal: true, flips: 3 },
              { coord: "a1", player: BLACK, legal: false },
              { after: [{ coord: "g8", player: WHITE }], coord: "a1", player: BLACK, legal: false },
              { after: [{ coord: "g8", player: WHITE }, { coord: "b1", player: BLACK }], coord: "a1", player: WHITE, legal: true, flips: 3 }
            ]
          },
          {
            id: "p5-6",
            code: "5-6",
            title: "問題 5-6",
            type: "board",
            turn: BLACK,
            note: "右上に1マス空き（h1）、左下に白が打てない3マス空き（a7・a8・b8）がある黒番です。",
            board: [
              "BBBBBBW.",
              "BBBBBBWB",
              "BBBBBBWW",
              "BBBBBBWW",
              "BBBBBBWW",
              "WWBBBBWW",
              ".WWBBBWW",
              "..WBBBWW"
            ],
            moves: null,
            highlights: null,
            answer: "h1",
            highlightCoords: ["h1", "a7", "b8"],
            explanation: "正解は h1 です。逆偶数理論の基本！白は左下3マス（a7・a8・b8）のどこにも打てないため、黒は左下を温存して h1 を打ちます。すると白がパスになり、黒が左下3マス空きに先着して手止まりまで奪えます。",
            checks: [
              { coord: "h1", player: BLACK, legal: true, flips: 2 },
              { coord: "a7", player: BLACK, legal: true, flips: 4 },
              { coord: "b8", player: BLACK, legal: true, flips: 4 },
              { coord: "a7", player: WHITE, legal: false },
              { coord: "a8", player: WHITE, legal: false },
              { coord: "b8", player: WHITE, legal: false },
              { after: [{ coord: "h1", player: BLACK }], coord: "a7", player: WHITE, legal: false },
              { after: [{ coord: "h1", player: BLACK }], coord: "a8", player: WHITE, legal: false },
              { after: [{ coord: "h1", player: BLACK }], coord: "b8", player: WHITE, legal: false }
            ]
          },
          {
            id: "p5-7",
            code: "5-7",
            title: "問題 5-7",
            type: "board",
            turn: BLACK,
            note: "上辺に白が打てない1マス空き（c1）があります。中盤の逆偶数理論を意識して最善手を選んでください。",
            board: [
              "WW.WWW..",
              "WWWWW...",
              "..BBBB..",
              "..BBBB..",
              "..BBWB..",
              "..BB.B..",
              "...BBB..",
              "........"
            ],
            moves: null,
            highlights: null,
            answer: "e6",
            highlightCoords: ["e6", "c1"],
            explanation: "正解は e6 です。上辺の c1 は白が打てない貴重な1マス空き（余裕手）なので終盤まで温存し、今は開放度0のきれいな中割りである e6 を打つのがベストです。",
            checks: [
              { coord: "e6", player: BLACK, legal: true, flips: 1, liberty: 0 },
              { coord: "c1", player: BLACK, legal: true, flips: 2 },
              { coord: "c1", player: WHITE, legal: false },
              { after: [{ coord: "e6", player: BLACK }], coord: "c1", player: WHITE, legal: false }
            ]
          },
          {
            id: "p5-8",
            code: "5-8",
            title: "問題 5-8",
            type: "board",
            turn: WHITE,
            note: "上辺の両隅（a1・h1）を黒に取られており、上辺に1マス空き（b1）が残っている白番です。",
            board: [
              "B.WWWWWB",
              "WBBBBBBB",
              "WWBBBBBB",
              "WWWWBBBB",
              "WWWWBBBB",
              "WWWWBBBB",
              "WWWWBBBB",
              "WWWWWW.."
            ],
            moves: null,
            highlights: null,
            answer: "b1",
            highlightCoords: ["b1", "g8"],
            explanation: "正解は b1 です。隅を取られていても、黒も打てる1マス空き（b1）を放置して右下（g8・h8）に打つと、黒 b1 で上辺5石を丸ごと黒の確定石にされてしまいます。まずは b1 の手止まりを打って上辺を守りつつ手数を稼ぎましょう。",
            checks: [
              { coord: "b1", player: WHITE, legal: true, flips: 1 },
              { coord: "g8", player: WHITE, legal: true, flips: 8 },
              { after: [{ coord: "g8", player: WHITE }], coord: "b1", player: BLACK, legal: true, flips: 5 }
            ]
          },
          {
            id: "p5-9",
            code: "5-9",
            title: "問題 5-9",
            type: "board",
            turn: BLACK,
            note: "残り2マス空き（初期：黒31−白31）の黒番です。カウンティングで最終石数を数えて勝ち手を選んでください。",
            board: [
              "BBB.BBBW",
              "BBBWBBBB",
              "BBBWBBBB",
              "BWWBWWBB",
              "WWWWBWWB",
              "WWWWWBWW",
              "WWWWWWBB",
              "WWWWBBW."
            ],
            moves: null,
            highlights: null,
            answer: "d1",
            highlightCoords: ["d1", "h8"],
            explanation: "正解は d1 です。初期は黒31−白31。もし隅 h8 を取ると黒+2（1石返し→33−30）のあと白 d1 で3石返され黒30−白34で負けます。一方、黒 d1 なら黒+3（2石返し→34−29）のあと白 h8 は1石返しに収まり、黒33−白31で勝ち切れます！",
            checks: [
              { coord: "d1", player: BLACK, legal: true, flips: 2 },
              { coord: "h8", player: BLACK, legal: true, flips: 1 },
              { after: [{ coord: "d1", player: BLACK }], coord: "h8", player: WHITE, legal: true, flips: 1 },
              { after: [{ coord: "h8", player: BLACK }], coord: "d1", player: WHITE, legal: true, flips: 3 }
            ]
          },
          {
            id: "p5-10",
            code: "5-10",
            title: "問題 5-10",
            type: "board",
            turn: WHITE,
            note: "残り3マス空き（初期：黒31−白30）の白番です。2つの隅が空いていますが、カウンティングで唯一勝てる手を見つけてください。",
            board: [
              ".WBBBBBB",
              "BWBBBBWB",
              "WBWBBBWB",
              "BBBWBBWB",
              "BBWBWWWB",
              "WWWWBWWW",
              "WWWWWBWB",
              "WWWWWB.."
            ],
            moves: null,
            highlights: null,
            answer: "g8",
            highlightCoords: ["g8", "a1", "h8"],
            explanation: "正解は g8 です。初期は黒31−白30。白 a1（1石）だと黒 g8（6石）→白 h8（4石）で黒33−白31の負け、白 h8（1石）でも黒 g8（6石）→白 a1（1石）で黒36−白28の負けになります。白 g8（1石→30−32）なら黒は h8 に打てず a1（1石→32−31）一択となり、白 h8（1石）で黒31−白33の逆転勝ちです！",
            checks: [
              { coord: "g8", player: WHITE, legal: true, flips: 1 },
              { coord: "a1", player: WHITE, legal: true, flips: 1 },
              { coord: "h8", player: WHITE, legal: true, flips: 1 },
              { after: [{ coord: "g8", player: WHITE }], coord: "h8", player: BLACK, legal: false },
              { after: [{ coord: "g8", player: WHITE }, { coord: "a1", player: BLACK }], coord: "h8", player: WHITE, legal: true, flips: 1 },
              { after: [{ coord: "a1", player: WHITE }], coord: "g8", player: BLACK, legal: true, flips: 6 },
              { after: [{ coord: "a1", player: WHITE }, { coord: "g8", player: BLACK }], coord: "h8", player: WHITE, legal: true, flips: 4 },
              { after: [{ coord: "h8", player: WHITE }], coord: "g8", player: BLACK, legal: true, flips: 6 }
            ]
          }
        ]
      }
    },

    /* ==================== ブロック6〜12：Step2 初級（準備中枠） ==================== */
    {
      id: "block-6",
      number: 6,
      step: 2,
      stepLabel: "Step2 初級",
      title: "辺の打ち方（先に打たれた場合）",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-7",
      number: 7,
      step: 2,
      stepLabel: "Step2 初級",
      title: "辺の打ち方（先に打つ場合）",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-8",
      number: 8,
      step: 2,
      stepLabel: "Step2 初級",
      title: "辺の形と作り方",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-9",
      number: 9,
      step: 2,
      stepLabel: "Step2 初級",
      title: "X打ちの極意1",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-10",
      number: 10,
      step: 2,
      stepLabel: "Step2 初級",
      title: "X打ちの極意2",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-11",
      number: 11,
      step: 2,
      stepLabel: "Step2 初級",
      title: "C打ちの極意",
      status: "coming_soon",
      description: "準備中（次回追加予定）",
      units: [],
      practice: null
    },
    {
      id: "block-12",
      number: 12,
      step: 2,
      stepLabel: "Step2 初級",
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