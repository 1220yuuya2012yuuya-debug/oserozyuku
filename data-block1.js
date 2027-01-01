/* ==================== ブロック1：最初から石を取り過ぎない（Step1 初心者） ==================== */
STEP2_CURRICULUM.blocks.push({
  id: "block-1",
  number: 1,
  step: 1,
  stepLabel: "Step1 初心者",
  title: "最初から石を取り過ぎない",
  status: "ready",
  description: "初心者が陥りがちな誤解を解き、序盤は少なく取る基本と全滅（全消し）回避のコツを学びます。",
  cpuPractice: {
    opponentName: "球児",
    buttonLabel: "学んだことを試して球児と対戦する",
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
            { speaker: "shota", text: "なあテルさん、オセロって簡単っしょ！ ①角を取れば絶対勝ち ②序盤からいっぱい取る ③端の列を取れば有利 ④最初は真ん中16マスだけに打つ！ 完璧じゃね？" },
            { speaker: "teruaki", text: "おいおい、それ全部『初心者が負ける4大誤解』やで…" },
            { speaker: "shota", text: "えっ、4つ全部！？ ウソだろ！？" },
            { speaker: "teruaki", text: "マジや。どれも絶対の正解じゃないし、むしろ負けパターン一直線なんや。1つずつ盤面で確かめていこか。" }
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
            { speaker: "teruaki", text: "まず角は正しくは『[[隅]]（スミ）』って呼ぶ。4隅全部取っても負けることはあるし、価値は『もう返らへん石をどれだけ増やせるか』次第や。" },
            { speaker: "shota", text: "でもさ、石が多いほうが勝ちなんだから、序盤からガンガン取ったほうが有利じゃないの？" },
            { speaker: "teruaki", text: "この盤面を見てみ。黒は石だらけやけど、下の『置ける場所』は0（パス）やで。" },
            { speaker: "shota", text: "うわっ、黒めっちゃ多いのに1個も打てないじゃん！" },
            { speaker: "teruaki", text: "勝負は『最後の石数』で決まるんや。序盤に取りすぎると動けなくなって、白に好き放題されて負けるで。" }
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
            { speaker: "teruaki", text: "試しに盤面の白 a1 をタップしてみ。" },
            { speaker: "shota", text: "ぎゃあ！！ 黒が頑張って取った上辺4石が、一瞬で全部白になっちゃった！" },
            { speaker: "teruaki", text: "やろ？ 隣の隅を取られたら辺ごと相手の石になる。むしろ辺は相手に取らせるくらいでええし、真ん中16マスにこだわる必要もないんやで。" }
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
            { speaker: "teruaki", text: "初心者が負けやすい特徴その1は『序盤から大量に取る』ことや。この盤面、黒番でどこに打てるか見てみ。" },
            { speaker: "shota", text: "えっと…黒だらけなのに、打てるのが b2 の1箇所しかない！？" },
            { speaker: "teruaki", text: "しかも b2 をタップして打ったら、次に白に左上の隅を取られる最悪の場所や。" },
            { speaker: "shota", text: "うわ、石はこんなに多いのに詰んでるじゃん…" },
            { speaker: "teruaki", text: "相手が数石しかなくても、全部消さへん限りここから余裕で逆転されるんやで。" }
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
          moveFeedback: {
            b2: {
              type: "bad",
              text: "黒石だらけやのに、打てるのがX打ちの b2 だけになってもうた…。次の白の手を見てみ！"
            },
            _default: {
              type: "hint",
              text: "黒の合法手は b2 の1箇所だけやで。b2 をタップして何が起きるか確かめてみよう。"
            }
          },
          autoReplies: {
            b2: {
              move: "a1",
              type: "bad",
              text: "ほらな！白に左上の隅（a1）を奪われて一気に3石返されてもうた。序盤に石を取りすぎると動けなくなって、ここから余裕で逆転されるんやで。"
            }
          },
          checks: [
            { coord: "b2", player: BLACK, legal: true, flips: 1 }
          ]
        },
        {
          id: "u1-2-c2",
          heading: "特徴②：辺をやたらと取りたがる",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "特徴その2は『辺をやたらと取りたがる』ことや。隅を取られると危ないだけじゃないんやで。" },
            { speaker: "teruaki", text: "盤面の上辺を黒が確保してるせいで何が起きるか、黒 c6 をタップしてみ。" },
            { speaker: "shota", text: "うわっ、c6 に打っただけで一気に5石も返っちゃった！" },
            { speaker: "teruaki", text: "そう。辺を押さえると別の手まで大量取りになって、結局自分の置ける場所が減るんや。" }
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
          moveFeedback: {
            c6: {
              type: "bad",
              text: "うわっ、上辺の黒（c1）までつながって一気に5石も返ってもうた！左側に巨大な黒の壁ができたで…"
            },
            e6: {
              type: "good",
              text: "おっ、e6 なら1石返しでスッキリ収まるな！上辺を押さえたせいで大量取りになる c6 とも『← 戻る』で比べてみよう。"
            },
            _default: {
              type: "hint",
              text: "まずは上辺を確保したせいで大量取りになる c6 をタップして、白の反撃を見てみよう！"
            }
          },
          autoReplies: {
            c6: {
              move: "d6",
              type: "bad",
              text: "黒が左側に大きな壁を作ったせいで、白は d6 に1石だけキレイに打ち返して主導権を握ってきたで！辺を取りすぎるとこうして自分の置ける場所が苦しくなるんや。"
            }
          },
          checks: [
            { coord: "c6", player: BLACK, legal: true, flips: 5 }
          ]
        },
        {
          id: "u1-2-c3",
          heading: "序盤の全滅狙いは基本無理",
          body: "",
          dialogues: [
            { speaker: "shota", text: "でもさテルさん、序盤からガンガン取って相手の石を全部消しちゃえば勝ちじゃね？" },
            { speaker: "teruaki", text: "それが基本ムリやねん。相手も逃げるからまず決まらへんし、失敗して自分の置ける場所がなくなって負ける。" },
            { speaker: "shota", text: "じゃあどうすればいいんだよ〜！" },
            { speaker: "teruaki", text: "答えは真逆や。『序盤は少なく取る』こと。次の単元で実際に打ち比べてみよか。" }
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
            { speaker: "teruaki", text: "序盤はなるべく1個だけ返すみたいに、少なく取るのを意識するんや。" },
            { speaker: "teruaki", text: "盤面の c3 と b4 をタップして、『← 戻る』で打ち比べてみ。" },
            { speaker: "shota", text: "ほんとだ！ b4 は3石返るけど、c3 は1石だけで済むな！" },
            { speaker: "teruaki", text: "c3 みたいに少なく取ると相手の石の層が分厚くなって、中盤にこっちの置ける場所が圧倒的に増えるんやで。" }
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
          moveFeedback: {
            c3: {
              type: "good",
              text: "ナイス！d3 の1石だけでコンパクトに返せたな。相手の石が厚く残るから、中盤にこっちの置ける場所がぐっと増えるで。『← 戻る』で悪手の b4 とも比べてみよう！"
            },
            b4: {
              type: "bad",
              text: "うわっ、b4 は一気に3石も返してもうた！白石が2個しか残らへんけど、次の白の反撃を見てみ！"
            },
            _default: {
              type: "hint",
              text: "まずは授業で比べてる c3（1石返し）と b4（3石返し）をタップして打ち比べてみよう！"
            }
          },
          autoReplies: {
            b4: {
              move: "c3",
              type: "bad",
              text: "痛恨の反撃や！白に好手の c3（1石返しの中割り）を奪われて、置ける場所が 黒4 vs 白10 まで広げられてもうた。『← 戻る』で1石返しの c3 と比べてみよう。"
            }
          },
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
            { speaker: "teruaki", text: "まあ落ち着きや、これは『とりあえずの第一歩』や。大量取りでも好手の例外はあるし、うまい相手やと1石返しだけでは勝てへん。" },
            { speaker: "teruaki", text: "ただ初心者の大量取りはほぼ悪手やから、まずは少なく取る練習をして、石を全部消されへんことだけ気をつけよな。" },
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
            { speaker: "shota", text: "テルさん！ 少なく取る練習をしてたら、相手に全部消されて即負けしそうで怖いんだけど！" },
            { speaker: "teruaki", text: "途中で自分の石が0になると即負けの『[[全滅（全消し）]]』やな。大量取り型の相手やと最初はビビりやすいんや。" },
            { speaker: "shota", text: "だよな！？ どうやって防げばいいんだよ！" },
            { speaker: "teruaki", text: "めっちゃ簡単な防ぎ方があるから、次の盤面でやってみよか。" }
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
            { speaker: "teruaki", text: "まあ落ち着きや。盤面の黒 b4 をタップしてみ。" },
            { speaker: "shota", text: "おっ、b4〜e4 が横一列に黒になった！ 両端に白石がないぞ！" },
            { speaker: "teruaki", text: "これが『[[貫通]]』や。両端に相手の石がない状態を作れば、相手は1手で全部消せなくなる。怖くなった時だけ使えばOKやで。" }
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
          moveFeedback: {
            b4: {
              type: "good",
              text: "ナイス貫通！b4〜e4 が横一列に黒になって両端に白石がないから、白は1手で全部消せへんで。試しに『← 戻る』で e2 や e6 を打った場合も比べてみよう！"
            },
            e2: {
              type: "bad",
              text: "あっ、縦に返したけど下の端（e5）に白石が残ってもうてるで！次の白の手を見てみ！"
            },
            e6: {
              type: "bad",
              text: "あっ、縦に返したけど上の端（e3）に白石が残ってもうてるで！次の白の手を見てみ！"
            },
            c2: {
              type: "info",
              text: "c2 も斜めに貫通して1手全滅は防げる手やで！ただ今回は一番分かりやすい横貫通の b4 や、全滅してしまう e2・e6 とも打ち比べてみよう。"
            },
            c6: {
              type: "info",
              text: "c6 も斜めに貫通して1手全滅は防げる手やで！ただ今回は一番分かりやすい横貫通の b4 や、全滅してしまう e2・e6 とも打ち比べてみよう。"
            },
            _default: {
              type: "hint",
              text: "まずは横一列に貫通できる b4 をタップしてみよう！e2 や e6 を打つとどうなるかも試せるで。"
            }
          },
          autoReplies: {
            e2: {
              move: "e1",
              type: "bad",
              text: "うわっ、白 e1 で e2〜e4 の3石が一気に返されて全滅（黒0石）してもうた！片端に相手の石が残ると1手で消されるから、『← 戻る』で貫通の b4 を試してみよう。"
            },
            e6: {
              move: "e7",
              type: "bad",
              text: "うわっ、白 e7 で e4〜e6 の3石が一気に返されて全滅（黒0石）してもうた！片端に相手の石が残ると1手で消されるから、『← 戻る』で貫通の b4 を試してみよう。"
            }
          },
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
            { speaker: "teruaki", text: "中盤なら『1辺だけ確保する』か『2方向返しで石を残す』のもアリやで。消すのに最低2手かかるから全滅しにくいんや。" },
            { speaker: "shota", text: "じゃあ辺も2方向返しもバンバン使っていいんだな！" },
            { speaker: "teruaki", text: "いや乱用すると石が増えすぎるからあかんて！ あくまで『ヤバい！』って時だけ使って、落ち着いたらまた少なく取るんやで。" }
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
            { speaker: "teruaki", text: "大丈夫やって。オセロはセンスや頭の良さじゃなくて、『勝ち方（手筋）を知って実戦で積み重ねる』だけで誰でも強くなれるんや。" },
            { speaker: "shota", text: "マジで？ テルさんも最初は弱かったの？" },
            { speaker: "teruaki", text: "そらそうやろ。最初は勝てなくて当たり前やから、1つずつ手筋を覚えていこか！" }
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
});