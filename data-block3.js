/* ==================== ブロック3：中〜終盤の基本（Step1 初心者） ==================== */
STEP2_CURRICULUM.blocks.push({
  id: "block-3",
  number: 3,
  step: 1,
  stepLabel: "Step1 初心者",
  title: "中〜終盤の基本",
  status: "ready",
  description: "隅の狙い方・確定石の数え方・辺の注意点・X/C打ち回避・寄せ（詰めオセロ）の基本を学び、10問で定着させます。",
  cpuPractice: {
    opponentName: "球児",
    buttonLabel: "学んだことを試して球児と対戦する",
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
          body: "",
          dialogues: [
            { speaker: "shota", text: "よしテルさん、中盤から終盤は隅（角）を狙うぜ！ 隅って見えたら即取ればいいんだろ？" },
            { speaker: "teruaki", text: "まずルール上、隅を取るには相手が『[[X打ち]]』か『[[C打ち]]』をしてくれてる必要があるんや。" },
            { speaker: "shota", text: "たしかに、隣に相手の石がないと挟めないもんな！" },
            { speaker: "teruaki", text: "せやろ。まずは『相手がX打ち・C打ちしたら隅を取るチャンス！』って覚えよな。" }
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
          id: "u3-1-c2",
          heading: "X打ちに対する隅取りと対角線",
          body: "",
          dialogues: [
            { speaker: "shota", text: "あれ？ 白が g2 にX打ちしてるのに、黒は右上の隅 h1 に打てないじゃん！" },
            { speaker: "teruaki", text: "斜めライン（[[対角線]]）が白1色で通ってて挟めへんからな。そういう時はまず対角線を切るんや。" },
            { speaker: "teruaki", text: "盤面の黒 e3 をタップしてみ。白が打ち返してきても、次の黒番で h1 の隅を取れるようになるで！" },
            { speaker: "shota", text: "おっ、本当だ！ e4 が黒に変わったから、そのまま h1 の隅を奪い取れるな！（白に切り返されないよう気をつけよっと）" }
          ],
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
          recommendedMoves: ["e3"],
          highlights: { good: ["e3"], threat: ["h1"] },
          highlightCoords: ["黒e3（対角線を切る）", "次の狙い: 黒h1"],
          focusText: "注目: まず黒e3で対角線を切ると、次に黒h1が打てるようになる",
          autoReplies: {
            e3: {
              move: "f5",
              type: "good",
              text: "ナイス！e4 が黒に変わって対角線を切れたぞ。白が f5 に打ってきたけど、もう右上の隅 h1 が打てるで！さあ h1 をタップしてみよう！"
            }
          },
          moveFeedback: {
            e3: {
              type: "good",
              text: "ナイス！e3 で e4 を返して対角線を切ったぞ。白の応手を見てみよう…"
            },
            "e3>f5>h1": {
              type: "good",
              text: "大成功！対角線を切ってから、見事 右上の隅（h1）をゲットしたで！"
            },
            f4: {
              type: "hint",
              text: "おっ、f4 でも e4 を黒に変えて対角線を切れるな！まずは授業のとおり e3 で試して、続けて隅を取る流れを見てみよう。"
            },
            _default: {
              type: "hint",
              text: "まずは対角線の白（e4）を黒に変える e3 をタップしてみよう！"
            }
          },
          checks: [
            { coord: "h1", player: BLACK, legal: false },
            { coord: "e3", player: BLACK, legal: true, flips: 1 },
            { after: [{ coord: "e3", player: BLACK }], coord: "h1", player: BLACK, legal: true, flips: 2 },
            { after: [{ coord: "e3", player: BLACK }], coord: "f5", player: WHITE, legal: true, flips: 1 },
            { after: [{ coord: "e3", player: BLACK }, { coord: "f5", player: WHITE }], coord: "h1", player: BLACK, legal: true, flips: 2 }
          ]
        },
        {
          id: "u3-1-c3",
          heading: "C打ちに対する隅取りと注意点",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "次は白が単独で b1 にC打ちしてきた盤面や。黒 a1 をタップしてみ。" },
            { speaker: "shota", text: "よっしゃ、隅の a1 ゲット！ 放置したらダメなの？" },
            { speaker: "teruaki", text: "放置すると反対側の隅まで取られるから、単独C打ちには隅取りがほぼ必須やで。将来『取らされる隅』って罠もあるけど、今は取れる時に取ってOKや！" }
          ],
          bullets: null,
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
          recommendedMoves: ["a1"],
          highlights: { good: ["a1"] },
          highlightCoords: ["黒a1（隅取り）"],
          focusText: "注目: 白の単独C打ち（b1）に対して黒a1で隅を確保",
          autoReplies: {
            c4: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を取らずに放置したら、白に e1 を打たれて上辺が白一色になってもうたで。これで a1 も取れへん！『← 戻る』でやり直してみ！"
            },
            c5: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を取らずに放置したら、白に e1 を打たれて上辺が白一色になってもうたで。これで a1 も取れへん！『← 戻る』でやり直してみ！"
            },
            e6: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を取らずに放置したら、白に e1 を打たれて上辺が白一色になってもうたで。これで a1 も取れへん！『← 戻る』でやり直してみ！"
            },
            f5: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を取らずに放置したら、白に e1 を打たれて上辺が白一色になってもうたで。これで a1 も取れへん！『← 戻る』でやり直してみ！"
            },
            f6: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を取らずに放置したら、白に e1 を打たれて上辺が白一色になってもうたで。これで a1 も取れへん！『← 戻る』でやり直してみ！"
            }
          },
          moveFeedback: {
            a1: {
              type: "good",
              text: "ナイス！白の単独C打ち（b1）を逃さず、隅の a1 をゲットしたで！上辺もまとめて黒の確定石になったな。"
            },
            _default: {
              type: "hint",
              text: "隅を取れる大チャンスを逃したらもったいないで！まずは左上の隅 a1 をタップしてみよう。"
            }
          },
          checks: [
            { coord: "a1", player: BLACK, legal: true, flips: 1 },
            { after: [{ coord: "c4", player: BLACK }], coord: "e1", player: WHITE, legal: true, flips: 2 }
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
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "盤面の緑枠（a1〜d1）を見てみ。隅 a1 から連続して並んでる辺の石は、終局まで絶対に返らへんねん。" },
            { speaker: "shota", text: "おおっ、これが『[[確定石]]』か！ 確かにどれから挟もうとしても挟めないな！" },
            { speaker: "teruaki", text: "そうや。隅を取るのが強い一番の理由は、この確定石をどんどん増やせるからなんやで。" }
          ],
          bullets: null,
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
          body: "",
          dialogues: [
            { speaker: "shota", text: "うおっテルさん！ こっちの盤面は緑枠が10個もあるぞ！ 辺じゃないのに確定石なの？" },
            { speaker: "teruaki", text: "隅から2辺を連続して自分の色にすると、階段を降りるように囲った内側の段まで全部確定石になるんや。" },
            { speaker: "shota", text: "すげぇ！ こうやって固めたら鉄壁じゃん！" }
          ],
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
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "ただし、辺や階段の途中に相手の石が1個でも混じってると確定石じゃなくなるから注意な。" },
            { speaker: "shota", text: "なるほど！ ちなみに確定石を何個作れば勝ち確定なの？" },
            { speaker: "teruaki", text: "全部で64マスやから、確定石を33個作ればその時点で勝利確定やで！" }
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
      id: "unit-3-3",
      code: "3-3",
      title: "辺は取り過ぎない方が良い",
      sourceUrl: "https://bassy84.net/othello-hen-1.html",
      cards: [
        {
          id: "u3-3-c1",
          heading: "初心者の辺取りと落とし穴",
          body: "",
          dialogues: [
            { speaker: "shota", text: "確定石を作るためにも、先に辺を3〜4マス押さえといたほうが得じゃね？" },
            { speaker: "teruaki", text: "それが初心者の落とし穴や。盤面の白 a1 をタップしてみ。" },
            { speaker: "shota", text: "うわっ、黒が一生懸命並べた上辺4石が、一瞬で白の確定石にされた！" },
            { speaker: "teruaki", text: "隅を取る前に辺を並べても、確定石にはならへんねんな。" }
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
          recommendedMoves: ["a1"],
          highlights: { good: ["a1"] },
          highlightCoords: ["白a1"],
          focusText: "注目: 黒が確保した上辺も、白a1で一気に白の確定石になる",
          moveFeedback: {
            a1: {
              type: "good",
              text: "ズバッと4石返し！黒がせっかく並べた上辺が、白 a1 の一撃でまるごと白の確定石になってもうたな。隅を取る前の辺取りには要注意やで！"
            },
            _default: {
              type: "hint",
              text: "まずは左上の隅 a1 をタップして、黒の上辺が一瞬でひっくり返る様子を見てみよう！"
            }
          },
          checks: [
            { coord: "a1", player: WHITE, legal: true, flips: 4 }
          ]
        },
        {
          id: "u3-3-c2",
          heading: "隣の辺への悪影響",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "もう1つ罠があるで。上辺を黒が押さえてるこの盤面で、右辺の黒 h4 をタップしてみ。" },
            { speaker: "shota", text: "あれ！？ 上辺の e1 と繋がって、2方向に4石も返っちゃった！" },
            { speaker: "teruaki", text: "そう。1つの辺を押さえると、隣の辺に打つときまで大量取りになって不利になるんやで。" }
          ],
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
          moveFeedback: {
            h4: {
              type: "bad",
              text: "ほら見たか！上辺の e1 が黒やから、斜めにも繋がって2方向・4石も返ってまうねん。辺を押さえすぎると隣の辺まで打ちにくくなるんやで。"
            },
            _default: {
              type: "hint",
              text: "まずは右辺の h4 をタップして、上辺の黒石と繋がって大量に返ってしまう様子を確かめてみよう！"
            }
          },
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
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "Xマスってのは隅の斜め1つ内側の4マス（b2・g2・b7・g7）のことや。この盤面、白が b2 にX打ちした直後やで。" },
            { speaker: "teruaki", text: "黒番で a1 をタップしてみ。" },
            { speaker: "shota", text: "うわっ、黒がタダで隅の a1 を取れちゃった！ ここから上辺も左辺も黒の確定石になりそうじゃん！" },
            { speaker: "teruaki", text: "やろ？ 他に中割りとか打てる場所があるのに理由なくX打ちするのは大悪手やから絶対あかんて。" }
          ],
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
          recommendedMoves: ["a1"],
          highlights: { good: ["a1"], threat: ["b2", "g2", "b7", "g7"] },
          highlightCoords: ["黒a1（白b2のX打ちを咎める）"],
          focusText: "注目: 白がb2にX打ちした直後。黒a1で簡単に隅を取れる",
          moveFeedback: {
            a1: {
              type: "good",
              text: "ナイス！白の無謀なX打ち（b2）を咎めて、タダで左上の隅 a1 をゲットしたで！ここから確定石をどんどん増やせるな。"
            },
            _default: {
              type: "hint",
              text: "白が b2 にX打ちした直後の大チャンスやで！まずは左上の隅 a1 をタップしてみよう。"
            }
          },
          checks: [
            { coord: "a1", player: BLACK, legal: true, flips: 2 }
          ]
        },
        {
          id: "u3-4-c2",
          heading: "理由のあるX打ちの予告",
          body: "",
          dialogues: [
            { speaker: "shota", text: "じゃあテルさん、X打ちってどんな時でも絶対NGなの？" },
            { speaker: "teruaki", text: "追い詰められて仕方ない時は別として、中〜上級者になると『ウイング狙い』『けん制』『トドメ』みたいな意味のあるX打ちもあるんや。" },
            { speaker: "teruaki", text: "それはStep2初級編以降でやるから、今はまず『理由なくX打ちしない』を徹底しよな。" },
            { speaker: "shota", text: "了解！ とりあえず今は絶対触らないようにしとくぜ！" }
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
      id: "unit-3-5",
      code: "3-5",
      title: "相手に隅を献上するだけの、C打ちはダメ",
      sourceUrl: "https://bassy84.net/riyunasi-c.html",
      cards: [
        {
          id: "u3-5-c1",
          heading: "無謀なC打ち",
          body: "",
          dialogues: [
            { speaker: "shota", text: "隅の真隣（Cマス）なら、辺を取り返せそうだし打ってもいいんじゃね？" },
            { speaker: "teruaki", text: "それが大間違いや。白が単独で b1 にC打ちした盤面やで。黒 a1 をタップしてみ。" },
            { speaker: "shota", text: "ぎゃあ！ 黒に a1 を取られて、上辺ごと黒の確定石になっちゃった！" },
            { speaker: "teruaki", text: "相手に隅をタダであげるだけの単独C打ちは原則NGや。これも絶対避けや。" }
          ],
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
          recommendedMoves: ["a1"],
          highlights: { good: ["a1"], threat: ["b1"] },
          highlightCoords: ["黒a1（白b1のC打ちを咎める）"],
          focusText: "注目: 白b1の単独C打ちに対して黒a1で上辺が確定石になる",
          autoReplies: {
            e2: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を放置したら、白に e1 を打たれて上辺が丸ごと白になってもうたで。もう a1 は取れへん！『← 戻る』で戻して a1 を取ろう！"
            },
            c4: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を放置したら、白に e1 を打たれて上辺が丸ごと白になってもうたで。もう a1 は取れへん！『← 戻る』で戻して a1 を取ろう！"
            },
            e6: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を放置したら、白に e1 を打たれて上辺が丸ごと白になってもうたで。もう a1 は取れへん！『← 戻る』で戻して a1 を取ろう！"
            },
            f5: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を放置したら、白に e1 を打たれて上辺が丸ごと白になってもうたで。もう a1 は取れへん！『← 戻る』で戻して a1 を取ろう！"
            },
            f6: {
              move: "e1",
              type: "bad",
              text: "あちゃー！隅（a1）を放置したら、白に e1 を打たれて上辺が丸ごと白になってもうたで。もう a1 は取れへん！『← 戻る』で戻して a1 を取ろう！"
            },
            e1: {
              move: "f1",
              type: "bad",
              text: "あちゃー！先に隅（a1）を取らずに e1 に打つと、白に f1 で上辺ごと全部返されて a1 が打てなくなるんや。『← 戻る』で戻して a1 を取ろう！"
            }
          },
          moveFeedback: {
            a1: {
              type: "good",
              text: "お見事！白の単独C打ち（b1）を咎めて隅 a1 を確保！上辺の4石（a1〜d1）がそのまま黒の確定石になったで。"
            },
            _default: {
              type: "hint",
              text: "白が単独で b1 にC打ちしてきた大チャンスやで！まずは左上の隅 a1 をタップしてみよう。"
            }
          },
          checks: [
            { coord: "a1", player: BLACK, legal: true, flips: 2 },
            { after: [{ coord: "e2", player: BLACK }], coord: "e1", player: WHITE, legal: true, flips: 1 },
            { after: [{ coord: "e1", player: BLACK }], coord: "f1", player: WHITE, legal: true, flips: 2 }
          ]
        },
        {
          id: "u3-5-c2",
          heading: "取る側のマストと今後の例外",
          body: "",
          dialogues: [
            { speaker: "shota", text: "逆に相手が単独C打ちしてきたら、こっちはすぐ隅を取っていいんだよな？" },
            { speaker: "teruaki", text: "そらそうやろ、放置すると逆の隅を取られるから基本マスト（強制）やで。" },
            { speaker: "teruaki", text: "ちなみにStep2以降は『隅を取ったら相手にも隅を取られる』攻防のC打ちも出てくるから楽しみにしてや。" }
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
      id: "unit-3-6",
      code: "3-6",
      title: "初心者をぶっ倒すためには？",
      sourceUrl: "https://bassy84.net/syosinsya-taosu1.html",
      cards: [
        {
          id: "u3-6-c1",
          heading: "寄せ・詰めオセロの導入",
          body: "",
          dialogues: [
            { speaker: "shota", text: "テルさん、中割りで相手の打てる場所を減らしたあと、最後どうやってトドメを刺せばいいの？" },
            { speaker: "teruaki", text: "最後は『辺のやり取りで相手をX打ちへ誘導して、隅を取って勝つ』んや。これが基本の寄せ（詰めオセロ）やで。" },
            { speaker: "shota", text: "相手をX打ちに追い込むのか！ カッコいいじゃん！" }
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
          id: "u3-6-c2",
          heading: "定番の誘導パターン①：1マス空けて打つ",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "定番パターン①や。残り6マスの終盤やで！ 白の上辺（c1・d1）から1マス空けて、黒 f1 に打つとどうなるか実際に試してみよう。" },
            { speaker: "shota", text: "おおっ、f1 に打つと白がどう返してくるんだ？ すぐ隣の e1 にくっつけて打つのと何が違うの？" },
            { speaker: "teruaki", text: "もし e1 にくっつけたらどうなるかも、『← 戻る』を使って打ち比べてみ？ 違いが一発で分かるで！" },
            { speaker: "shota", text: "了解テルさん！ まずは f1 から試して白を追い込んでみるぜ！" }
          ],
          bullets: null,
          listType: null,
          collapsible: false,
          collapsibleTitle: null,
          turn: BLACK,
          board: [
            "..WW..BB",
            "..WWWWBB",
            "WWBBBBBB",
            "WWBWBBBB",
            "WWBBBWWB",
            "WWBBBWBB",
            "WWWWBWBB",
            "WWWWBBBB"
          ],
          moves: null,
          recommendedMoves: ["f1"],
          highlights: { good: ["f1"] },
          highlightCoords: ["f1"],
          focusText: "注目: 白の上辺（c1・d1）から1マス空けて黒f1に打つ（e1との比較も試そう）",
          autoReplies: {
            f1: {
              move: "b2",
              type: "good",
              text: "1マス空けて f1 に打ったことで白の安全な手が消滅！白は仕方なく X打ち（b2）を打たされたぞ。さあ、隅の a1 をタップして奪い取ろう！"
            },
            e1: {
              move: "f1",
              type: "bad",
              text: "あちゃー！e1 にくっつけて打つと、白に f1 を安全に打たれて逃げられるんや。しかも次はこっちがC打ちかX打ちを打たされるハメになるで。『← 戻る』で戻して f1 を試してみ！"
            }
          },
          moveFeedback: {
            f1: {
              type: "good",
              text: "ナイス！1マス空けて打ったぞ。白がどう受けるか見てみよう…"
            },
            "f1>b2>a1": {
              type: "good",
              text: "大成功！白をX打ちに追い込んで、見事 隅（a1）をゲットしたで！"
            },
            e1: {
              type: "bad",
              text: "白の隣にくっつけて打ってしまった！白がどう返してくるか見てみよう…"
            },
            _default: {
              type: "hint",
              text: "まずは白の上辺（c1・d1）から1マス空けて f1 に打ってみよう！（試しに e1 と打ち比べるのもアリやで）"
            }
          },
          checks: [
            { coord: "f1", player: BLACK, legal: true, flips: 2 },
            { after: [{ coord: "f1", player: BLACK }], coord: "b2", player: WHITE, legal: true, flips: 1 },
            { after: [{ coord: "f1", player: BLACK }, { coord: "b2", player: WHITE }], coord: "a1", player: BLACK, legal: true, flips: 3 },
            { coord: "e1", player: BLACK, legal: true, flips: 3 },
            { after: [{ coord: "e1", player: BLACK }], coord: "f1", player: WHITE, legal: true, flips: 7 }
          ]
        },
        {
          id: "u3-6-c3",
          heading: "定番の誘導パターン②：長方形型の隣に打つ→内側に潜る",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "パターン②は、相手が辺と中辺を長方形みたいに確保してるときの手筋や。白が上辺に長方形（c1・d1・c2・d2）を作ってるやろ？ まずはすぐ隣の e1 をタップしてみ！" },
            { speaker: "shota", text: "おっ、白が f1 で辺を取り返してきたぞ！ ここからどうするのテルさん？" },
            { speaker: "teruaki", text: "ここがミソやで。内側に自分の支え石（e4）があるやろ？ それを使って e2 に潜り込むと、白はもうX打ち（b2）しか打てなくなって隅を取れるんや！" },
            { speaker: "shota", text: "すげぇ！ 試しに先に e2 に潜ったり、C打ちしたりするとどうなるかも『← 戻る』で打ち比べてみるぜ！" }
          ],
          bullets: null,
          listType: null,
          collapsible: false,
          collapsibleTitle: null,
          turn: BLACK,
          board: [
            "..WW..BW",
            "B.WW.BBB",
            "BBBBWBBB",
            "BWBBBBBB",
            "BWWBBBBB",
            "BWWWWBBB",
            "BWWWWBBB",
            "BWWWWBBB"
          ],
          moves: null,
          recommendedMoves: ["e1"],
          highlights: { good: ["e1"] },
          highlightCoords: ["e1"],
          focusText: "注目: 白の長方形（c1・d1・c2・d2）の隣e1に打って取らせ、内側e2に潜ってX打ちへ追い込む",
          autoReplies: {
            e1: {
              move: "f1",
              type: "info",
              text: "白が f1 で辺を取ってきたぞ！これで下準備は完了。次は内側の e2 に潜り込んでみよう！"
            },
            "e1>f1>e2": {
              move: "b2",
              type: "good",
              text: "完璧や！内側に潜ったことで白はもう X打ち（b2）しか打てなくなったぞ。さあ隅（a1）を奪い取ろう！"
            },
            e2: {
              move: "e1",
              type: "bad",
              text: "あちゃー！先に内側の e2 に潜ると、白に e1 を打たれて辺ごと一気に返されるんや。まずは長方形の隣（e1）に打って相手に取らせるのが先やで。『← 戻る』でやり直してみ！"
            },
            "e1>f1>b1": {
              move: "a1",
              type: "bad",
              text: "おいおい、そこは危ない C打ちや！せっかく準備したのに白に隅（a1）を奪われてもうたで。『← 戻る』で戻して内側の e2 に潜ってみよう！"
            }
          },
          moveFeedback: {
            e1: {
              type: "good",
              text: "ナイス！白の長方形（c1・d1・c2・d2）のすぐ隣に打ったぞ。白の返しを見てみよう…"
            },
            "e1>f1>e2": {
              type: "good",
              text: "その調子！内側（e2）に潜り込んだぞ。白はどうするかな…"
            },
            "e1>f1>e2>b2>a1": {
              type: "good",
              text: "大成功！これが「長方形の隣→内側に潜る」のX打ち誘導やで！"
            },
            e2: {
              type: "bad",
              text: "いきなり内側に潜ったな…白の返しを見てみよう。"
            },
            "e1>f1>b1": {
              type: "bad",
              text: "そこはC打ちやで！白の返しを見てみよう…"
            },
            _default: {
              type: "hint",
              text: "まずは白の長方形（c1・d1・c2・d2）のすぐ隣、e1 をタップしてみよう！（試しに先に e2 を打って違いを見るのもアリやで）"
            }
          },
          checks: [
            { coord: "e1", player: BLACK, legal: true, flips: 1 },
            { after: [{ coord: "e1", player: BLACK }], coord: "f1", player: WHITE, legal: true, flips: 2 },
            { after: [{ coord: "e1", player: BLACK }, { coord: "f1", player: WHITE }], coord: "e2", player: BLACK, legal: true, flips: 1 },
            { after: [{ coord: "e1", player: BLACK }, { coord: "f1", player: WHITE }, { coord: "e2", player: BLACK }], coord: "b2", player: WHITE, legal: true, flips: 1 },
            { after: [{ coord: "e1", player: BLACK }, { coord: "f1", player: WHITE }, { coord: "e2", player: BLACK }, { coord: "b2", player: WHITE }], coord: "a1", player: BLACK, legal: true, flips: 1 },
            { coord: "e2", player: BLACK, legal: true, flips: 1 },
            { after: [{ coord: "e2", player: BLACK }], coord: "e1", player: WHITE, legal: true, flips: 4 },
            { after: [{ coord: "e1", player: BLACK }, { coord: "f1", player: WHITE }], coord: "b1", player: BLACK, legal: true, flips: 1 },
            { after: [{ coord: "e1", player: BLACK }, { coord: "f1", player: WHITE }, { coord: "b1", player: BLACK }], coord: "a1", player: WHITE, legal: true, flips: 1 }
          ]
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
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "おつかれ翔太！ これでStep1初心者コースは修了や。4本柱を言うてみ！" },
            { speaker: "shota", text: "えっと…①石を取りすぎない ②辺を取りすぎない ③中割りを意識する ④隅を狙って、理由なくX・C打ちしない！" },
            { speaker: "teruaki", text: "完璧やん！ あとは中割りで追い込んでX打ちへ誘導すれば、友達対戦でも互角以上に戦えるで。よし、次はStep2（ブロック4）へ進もか！" },
            { speaker: "shota", text: "おうテルさん！ どんどん強くなってやるぜ！" }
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
        note: "他の手はすべてX打ち・C打ちになってしまう局面です。唯一の安全な辺の手を選んでください。",
        board: [
          "........",
          "..BBBB..",
          ".BBBBBB.",
          ".BWWWBB.",
          ".BWWWWB.",
          ".BBWWWB.",
          "..WWWW..",
          "...WBB.."
        ],
        moves: null,
        highlights: null,
        answer: "c8",
        highlightCoords: ["c8", "b8", "g7", "g8"],
        explanation: "b8・g8 はC打ち、g7 はX打ちで隅を取られる危険な手です（特に g8 を打つと直後に白へ h8 の隅を奪われます）。c8 だけが唯一の安全な辺の手です！",
        checks: [
          { coord: "c8", player: BLACK, legal: true, flips: 5 },
          { coord: "b8", player: BLACK, legal: true, flips: 3 },
          { coord: "g7", player: BLACK, legal: true, flips: 3 },
          { coord: "g8", player: BLACK, legal: true, flips: 4 }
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
        answers: ["f7", "g5", "f3"],
        highlightCoords: ["f7", "g5", "f3", "d5"],
        explanation: "f7（右下の斜めライン）・f3（右上の斜めライン）・g5（横ライン）のいずれかに打つと、両端に白石のない「貫通」状態になり、白は1手で黒を全滅させることができなくなります。",
        checks: [
          { coord: "f7", player: BLACK, legal: true, flips: 1 },
          { coord: "g5", player: BLACK, legal: true, flips: 2 },
          { coord: "f3", player: BLACK, legal: true, flips: 1 }
        ]
      },
      {
        id: "p3-10",
        code: "3-10",
        title: "問題 3-10",
        type: "choice",
        turn: WHITE,
        note: "白番の局面です。石数は黒の方が多いですが、黒と白のどちらが優勢でしょう？",
        question: "石数は黒の方が多いですが、どちらが優勢でしょう？",
        choices: ["黒優勢", "白優勢"],
        answerIndex: 1,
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
        explanation: "石数は黒が圧倒的に多いですが、黒が外側に分厚い壁を作ってしまっています。その結果、白は周囲に安全な手がたくさん残っているため「白優勢」です！"
      }
    ]
  }
});