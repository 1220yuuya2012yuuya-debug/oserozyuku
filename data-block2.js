/* ==================== ブロック2：序〜中盤の基本（Step1 初心者） ==================== */
STEP2_CURRICULUM.blocks.push({
  id: "block-2",
  number: 2,
  step: 1,
  stepLabel: "Step1 初心者",
  title: "序〜中盤の基本",
  status: "ready",
  description: "1方向返し・打てる箇所数の重要性・最強の基本手筋「中割り」を学び、練習問題4問で身につけます。",
  cpuPractice: {
    opponentName: "球児",
    buttonLabel: "学んだことを試して球児と対戦する",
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
            { speaker: "shota", text: "テルさん、序盤は少なく取るのがいいのは分かったけど、毎回どれが少ないか探すのムズくない？" },
            { speaker: "teruaki", text: "そこで便利なのが『1方向だけ返す手』を探すことやねん。" },
            { speaker: "shota", text: "1方向だけ？ 2方向とか3方向にズバッと返せるほうが気持ちいいのに！" },
            { speaker: "teruaki", text: "返す方向が増えるほど石も増えやすいからな。迷ったらまず1方向返しを選ぶのが鉄則やで。" }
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
            { speaker: "teruaki", text: "白番やで。盤面の f3 と g5 をタップして、『← 戻る』で打ち比べてみ。" },
            { speaker: "shota", text: "おっ、f3 は2方向に3石も返るな！ g5 は1方向で1石だけか。" },
            { speaker: "teruaki", text: "やろ？ f3 みたいに2方向返すと白石が一気に広がってまう。迷ったら g5 みたいに1方向でコンパクトに返すんや。" },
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
          recommendedMoves: ["g5"],
          highlights: { good: ["g5"], bad: ["f3"] },
          highlightCoords: ["好手: 白g5（1方向・1石）", "悪手: 白f3（2方向・3石）"],
          focusText: "注目: 白g5（1方向返し）と白f3（2方向返し）の比較",
          moveFeedback: {
            g5: {
              type: "good",
              text: "ナイス！1方向・1石だけのコンパクトな返しやで。白石が広がりすぎへん理想的な手やな。"
            },
            f3: {
              type: "bad",
              text: "うわっ、2方向・3石も返って白石が一気に広がってもうた！黒の反撃を見てみ！"
            },
            _default: {
              type: "hint",
              text: "まずは授業で比べてる g5（1方向返し）と f3（2方向返し）をタップして違いを見てみよう！"
            }
          },
          autoReplies: {
            f3: {
              move: "d2",
              type: "bad",
              text: "ほらな！上側に白石が広がったせいで、黒に d2 から1石だけで気持ちよく打ち返されてもうた。『← 戻る』で戻して、1方向返しの g5 と打ち比べてみよう。"
            }
          },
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
            { speaker: "shota", text: "じゃあテルさん、2方向返しとか3方向返しは一生打っちゃダメってこと？" },
            { speaker: "teruaki", text: "いや、2方向・3方向返しが好手になる例外もちゃんとあるで。" },
            { speaker: "teruaki", text: "ただ初心者のうちは『たくさん取りたい』だけの悪手になりがちやから、まずは1方向返しの癖をつけるのが近道やな。" },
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
            { speaker: "teruaki", text: "翔太、オセロで一番大事な呪文を教えたるわ。絶対覚えときや。" },
            { speaker: "shota", text: "おっ、必殺技か！？ なんだなんだ！" },
            { speaker: "teruaki", text: "『オセロは置ける場所の数（[[着手可能数]]）が多いほど有利！』これや。" },
            { speaker: "shota", text: "石の数じゃなくて、置ける場所の数か！ 初心者からプロまで共通なの？" },
            { speaker: "teruaki", text: "そうや。有段者でも例外なく当てはまる大原則やで。" }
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
            { speaker: "shota", text: "なあテルさん、少なく取るようにしたのに負けるときがあるんだけど、なんで？" },
            { speaker: "teruaki", text: "この盤面を見てみ。白は黒より石が少ないのに、下の『置ける場所』は白0で黒が大量やろ？" },
            { speaker: "shota", text: "うわっホントだ！ 白が外側をぐるっと囲んじゃってるじゃん！" },
            { speaker: "teruaki", text: "せやねん。少なく取っても自分の石で外側に壁を作ると、自分の置ける場所がなくなって負けるんや。" }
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
            { speaker: "teruaki", text: "逆に相手に外側から囲まれるように、石の内部を掘り進むんや。これを『[[中割り]]』って言うで。" },
            { speaker: "teruaki", text: "盤面の黒 d6 をタップしてみ。内側の白だけをキレイに返せるやろ？" },
            { speaker: "shota", text: "おおっ、2石返しだけど外側に全然はみ出ない！ これが中割りか！" },
            { speaker: "teruaki", text: "1石返しでも外に壁を作るくらいなら、ちょっと多めでも中割りするほうが強いんやで。" }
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
          recommendedMoves: ["d6"],
          highlights: { good: ["d6"] },
          highlightCoords: ["黒d6（中割り）"],
          focusText: "注目: 黒d6は内部の石だけを返す中割り（開放度0）",
          moveFeedback: {
            d6: {
              type: "good",
              text: "おおっ、お見事！2石返しやけど外側に全然はみ出へんキレイな中割り（開放度0）やで。"
            },
            e7: {
              type: "bad",
              text: "e7 は1石返しやけど、外側の白（e6）を返して自分の壁を作ってまうで！次の白の手を見てみ！"
            },
            g5: {
              type: "bad",
              text: "g5 も1石返しやけど外側の白（f5）を返してまう手やな。次の白の手を見てみ！"
            },
            _default: {
              type: "hint",
              text: "今回はそこじゃないよ！石の内部を掘り進む d6 をタップしてみよう。"
            }
          },
          autoReplies: {
            e7: {
              move: "d6",
              type: "bad",
              text: "あっ、せっかくの絶好の中割りポイント d6 を白に奪われてもうた！置ける場所も 黒6 vs 白16 と一気に差がつくで。『← 戻る』で戻して内側の d6 を試してみよう。"
            },
            g5: {
              move: "g6",
              type: "bad",
              text: "すかさず白に g6 から1石だけで切り返されて、置ける場所が 黒5 vs 白14 まで広げられてもうた！『← 戻る』で戻して内側の d6 と比べてみよう。"
            }
          },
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
            { speaker: "teruaki", text: "中割りは『返した石のまわり1マスが全部石に囲まれてる手』のことや。ドリルで内部を掘るイメージやな。" },
            { speaker: "teruaki", text: "盤面で d6 と e7 をタップして、『← 戻る』で打ち比べてみ。" },
            { speaker: "shota", text: "e7 は1石しか返らないけど、返した石のまわりが空きマスだらけだな…" },
            { speaker: "teruaki", text: "そう。d6 は2石返すけど全部内側に収まってる。e7 みたいに外側を返すと少なく取っても悪手になりやすいんや。" }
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
          recommendedMoves: ["d6"],
          highlights: { good: ["d6"], bad: ["e7"] },
          highlightCoords: ["好手: 黒d6（開放度0）", "悪手: 黒e7（開放度4）"],
          focusText: "注目: d6（中割り）とe7（外側返し）を打ち比べてみよう",
          moveFeedback: {
            d6: {
              type: "good",
              text: "完璧や！2石返すけど、返した石（d4・d5）のまわりが全部石に囲まれてる中割り（開放度0）やで。"
            },
            e7: {
              type: "bad",
              text: "1石しか返らへんけど、返した e6 のまわりが空きマスだらけやろ？次の白の手を見てみ！"
            },
            g5: {
              type: "bad",
              text: "g5 も1石返しやけど、外側の f5 を返すから空きマスから反撃されやすいで！次の白の手を見てみ！"
            },
            _default: {
              type: "hint",
              text: "まずは d6（中割り）と e7（外側返し）をタップして打ち比べてみよう！"
            }
          },
          autoReplies: {
            e7: {
              move: "d6",
              type: "bad",
              text: "空きマスだらけの隙間から白に d6 へ潜り込まれて、中割りポイントごと奪われてもうた！外側返しは少なく取っても悪手になりやすいんや。『← 戻る』で d6 と比べてみよう。"
            },
            g5: {
              move: "g6",
              type: "bad",
              text: "ほらな！白に g6 で1石返しされて、置ける場所が 黒5 vs 白14 まで広げられてもうた。『← 戻る』で戻して、中割りの d6 と比べてみよう。"
            }
          },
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
            { speaker: "teruaki", text: "盤面下の『置ける場所 黒／白』の数字を見ながら、内側の d6 をタップしてみ。余裕があれば外側の g5 や e7 とも比べてみぃ！" },
            { speaker: "shota", text: "うおっ！ d6 だと黒の置ける場所はほぼ減らないのに、白が13→6と半分以下に激減したぞ！" },
            { speaker: "teruaki", text: "やろ？ 外側の手だと自分の手数が減って相手にたくさん残るけど、中割りなら『自分の手数を保ちつつ相手の手数を一気に削る』ことができるんやで。" }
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
            "..BWBB..",
            "..BWBW..",
            "..B.W...",
            "........",
            "........"
          ],
          moves: null,
          recommendedMoves: ["d6"],
          highlights: { good: ["d6"] },
          highlightCoords: ["黒d6（中割り）"],
          focusText: "注目: d6を打つ前後で下の「着手可能数」の変化を確認",
          moveFeedback: {
            d6: {
              type: "good",
              text: "大正解！黒の置ける場所は 6→5 とほぼ減らずに保てたのに、白は 13→6 と半分以下に激減したで！これが開放度0の中割りの威力や。"
            },
            g5: {
              type: "bad",
              text: "あちゃー！外側の白（f5）を返してもうたせいで、黒の置ける場所が 6→3 に激減して白には12箇所も残ってまう悪手やで。『← 戻る』で戻して d6 と比べてみよう！"
            },
            e7: {
              type: "bad",
              text: "e7 は外側の白を返す手やから、白の置ける場所が13のまま全然減らへんねん。『← 戻る』で戻して、内側を掘る d6 を試してみよう！"
            },
            _default: {
              type: "hint",
              text: "今回はそこじゃないよ！まずは内側を掘る d6 をタップして下の数字の変化を見てみよう。"
            }
          },
          checks: [
            { coord: "d6", player: BLACK, legal: true, flips: 2, liberty: 0 },
            { coord: "g5", player: BLACK, legal: true, flips: 1 },
            { coord: "e7", player: BLACK, legal: true, flips: 1 }
          ]
        },
        {
          id: "u2-3-c3",
          heading: "注意点とコツ",
          body: "",
          dialogues: [
            { speaker: "shota", text: "よっしゃ、じゃあ毎回『置ける場所の数』を全部数えて中割りすれば無敵じゃん！" },
            { speaker: "teruaki", text: "いや、実戦で1つずつ数える必要はないで。中割りしても相手の手数が少し増える例外もあるしな。" },
            { speaker: "teruaki", text: "大事なのは『外側に分厚い壁を作らず、内側を掘るイメージ』を癖にすることや。" },
            { speaker: "shota", text: "なるほどなテルさん！ 次の練習問題で中割りを見つける目を鍛えてくるぜ！" }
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
        explanation: "白番でe4の1石を返すきれいな中割り（開放度0）です。他にも渋い手がありますが、まずは分かりやすい中割りを選べればOKです。",
        checks: [
          { coord: "f4", player: WHITE, legal: true, flips: 1, liberty: 0 }
        ]
      },
      {
        id: "p2-4",
        code: "2-4",
        title: "問題 2-4",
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
      }
    ]
  }
});