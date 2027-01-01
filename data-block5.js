/* ==================== ブロック5：先に少し終盤について（Step2 初級） ==================== */
STEP2_CURRICULUM.blocks.push({
  id: "block-5",
  number: 5,
  step: 2,
  stepLabel: "Step2 初級",
  title: "先に少し終盤について",
  status: "ready",
  description: "手止まり・偶数理論・逆偶数理論・カウンティングなど、初級でもすぐ勝率が上がる終盤の基本戦術を学び、演習10問で定着させます。",
  cpuPractice: {
    opponentName: "球児",
    buttonLabel: "学んだことを試して球児と対戦する",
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
          body: "",
          dialogues: [
            { speaker: "shota", text: "なあテルさん、中盤まではいい勝負なのに、最後の最後でいつも逆転負けしちゃうんだよな…終盤ってとにかく多く取ればいいんだろ？" },
            { speaker: "teruaki", text: "あかんて、闇雲に取るだけやとひっくり返されるんや。実は終盤って、最後の10手前後のコツを知ってるだけで勝敗がガラッと変わるで。" },
            { speaker: "shota", text: "えっ、終盤ってプロみたいに10手先まで全部読まなきゃいけないんじゃないの？" },
            { speaker: "teruaki", text: "終盤は四隅のまわりに1〜3マスくらいの空きが残ることが多いんや。いくつか基本原則を押さえるだけで一気に勝ち切れるようになるで！" }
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
          id: "u5-1-c2",
          heading: "このブロックで学ぶ終盤の4本柱",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "このブロックで覚えるのは4本柱や。まずは『最後の1マスを埋める（手止まり）』と『奇数空きに打つ（偶数理論・逆偶数理論）』。" },
            { speaker: "teruaki", text: "それと『相手に隅を取られても手止まりを打つ』、最後に『残り2〜4マス空きで数える（カウンティング）』の4つやで。" },
            { speaker: "shota", text: "おおっ、たった4つでいいのか！ これなら俺でも覚えられそうじゃん！" },
            { speaker: "note", text: "終盤の4本柱：①最後の1マスを埋める（手止まり） ②奇数空きに打つ ③隅を取られても手止まり ④最終盤はカウンティング" }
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
          id: "u5-1-c3",
          heading: "具体例：1マス空き（g2）を埋める威力",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "まず終盤の1手の重みを体感しよか。今は黒33−白29で、空きは g2 と a8 の2マスだけの黒番や。" },
            { speaker: "shota", text: "左下に隅の a8 が空いてるじゃん！ 俺、a8 から取っちゃおっかな！" },
            { speaker: "teruaki", text: "ほら、盤面で黒 a8 をタップしてみ。ほんで『← 戻る』で黒 g2 と打ち比べてみ？" },
            { speaker: "shota", text: "うわっ！！ a8 に打つと白 g2 で4石返されて黒31−白33の逆転負け！？ でも黒 g2 なら7石返して黒40−白24で圧勝じゃん！" },
            { speaker: "teruaki", text: "やろ？ 終盤は1マス空きをどっちが埋めるかで勝負がひっくり返るんやで。" }
          ],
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
          ],
          moveFeedback: {
            g2: { type: "good", text: "ナイス！1マス空きg2で一気に7石返し！最後の白a8がどうなるか見てみよう。" },
            a8: { type: "bad", text: "隅a8は1石返し。白にg2を打たれるとどうなるか見てみよう…" }
          },
          autoReplies: {
            g2: { move: "a8", type: "good", text: "白a8は1石返し止まり！最終『黒40−白24』で圧勝やで！" },
            a8: { move: "g2", type: "bad", text: "白g2で4石返されて『黒31−白33』の逆転負け！「← 戻る」で黒g2と比べてみよう。" }
          }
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
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "終盤の隅のまわりとかにポツンとできた最後の1マス空きを、自分の番で埋めることを『[[手止まり]]』って言うんや。" },
            { speaker: "shota", text: "へぇ〜テルさん、最後の1マスを埋めるだけでそんなに得なの？" },
            { speaker: "teruaki", text: "そらそうやろ。自分が埋めればその周辺の確定石が増えるし、相手には別の場所を打たせられるからな。" },
            { speaker: "teruaki", text: "逆に放置して相手に埋められると、実質2手分の損になるうえ確定石までゴッソリ失いやすいんやで。" }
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
          id: "u5-2-c2",
          heading: "具体盤面：1マス空き（h2）を確実に埋める",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "ほら、この盤面を見てみ。右上に1マス空き（h2）、左下に2マス空き（a8・b8）がある黒番や。" },
            { speaker: "shota", text: "おっ、左下の b8 に打ったら6石も返るじゃん！ 絶対 b8 のほうが得だろ！" },
            { speaker: "teruaki", text: "あかんて！ 盤面で黒 b8 をタップして、『← 戻る』で黒 h2 と打ち比べてみ？" },
            { speaker: "shota", text: "うわっ、b8 に手を出したら白 h2 で5石も返された！ 先に黒 h2 を打てば右辺が全部黒の確定石になるんだな！" },
            { speaker: "teruaki", text: "そうや。相手も打てる1マス空きがあったら、迷わず手止まりを打つのが基本やで。" }
          ],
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
          ],
          moveFeedback: {
            h2: { type: "good", text: "ナイス！1マス空きh2の手止まりで右辺を黒の確定石にしたで！" },
            "h2>b8>a8": { type: "good", text: "完璧！左下の手止まり（a8）まで黒が取って大勝やで！" },
            b8: { type: "bad", text: "6石返したけど、右上の1マス空きh2を放置してしまったで…！" }
          },
          autoReplies: {
            h2: { move: "b8", type: "good", text: "白は左下の2マス空き（b8）に先に打つしかない！そのまま黒a8をタップして手止まりを決めよう！" },
            b8: { move: "h2", type: "bad", text: "白h2で5石返されて右辺を奪われた！「← 戻る」で黒h2の手止まりと比べてみよう。" }
          }
        },
        {
          id: "u5-2-c3",
          heading: "例外：2箇所の1マス空きと「余裕手」",
          body: "",
          dialogues: [
            { speaker: "shota", text: "テルさん、a1 と h8 の2箇所に1マス空きがあるぞ！ h8 のほうが3石返るし h8 からでいいよな？" },
            { speaker: "teruaki", text: "ちょっと待ちや！ h8 は白からは打てへん『[[余裕手]]』なんや。盤面で黒 a1 と黒 h8 を打ち比べてみ？" },
            { speaker: "shota", text: "おおっ！ 黒 a1 を打ったら白が h8 に打てなくてパスになって、黒が連打で h8 も独り占めできた！" },
            { speaker: "teruaki", text: "先に h8 を打つと白に a1 の隅を奪われるからな。1マス空きが2箇所あるときは『相手も打てるほう』から先に埋めるんやで。" }
          ],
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
          ],
          moveFeedback: {
            a1: { type: "good", text: "ナイス！白も打てるa1から先に埋めたから、白はh8に打てずパス！そのまま黒h8もタップして連打しよう！" },
            "a1>h8": { type: "good", text: "完璧！黒の連打でa1とh8の2箇所を独り占めできたで！" },
            h8: { type: "bad", text: "h8は白が打てない余裕手やったのに、先に使ってしまうと…！" }
          },
          autoReplies: {
            h8: { move: "a1", type: "bad", text: "白にa1の隅を奪われてしまった！「← 戻る」で相手も打てるa1から先に埋めてみよう。" }
          }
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
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "1マス空きが大事なのは分かったよな。ほんなら次は『2マス空き』の話や。" },
            { speaker: "shota", text: "2マス空きなら、俺から先に打って陣地を取ったほうが得じゃないの？" },
            { speaker: "teruaki", text: "逆やねん！ 2マス空きに自分から先に打つと、直後に相手へ最後の1マス（手止まり）をプレゼントすることになるんや。" },
            { speaker: "shota", text: "あっそっか！ 相手に先に打たせて、自分が後から手止まりを取るほうが得なんだな！" }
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
          id: "u5-3-c2",
          heading: "具体盤面：3マス空きに先着する「偶数理論」",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "ほら、左上に2マス空き（a1・b1）、右下に3マス空き（h7・g8・h8）がある白番や。盤面で白 g8 をタップしてみ。" },
            { speaker: "shota", text: "おっ、3マス空きの g8 に打ったら、左上も右下も『2マス空き×2』になったぞ！" },
            { speaker: "teruaki", text: "せやろ？ この状態で黒に渡せば、黒が b1 でも h7 でもどっちに打っても、白が両方の手止まり（a1 と h8）を取れるんや。これが『[[偶数理論]]』やで！" },
            { speaker: "shota", text: "すげぇテルさん！ 逆に白 b1 から打つと手止まり取られちゃうんだな！" }
          ],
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
          ],
          moveFeedback: {
            g8: { type: "good", text: "ナイス！3マス空きに先着して『2マス空き×2』で黒に渡したで！" },
            "g8>b1>a1": { type: "good", text: "左上の手止まり（a1）ゲット！次は右下の2マス空きも黒が先に打つしかないで。" },
            "g8>b1>a1>h7>h8": { type: "good", text: "完璧！白が左上と右下の両方の手止まり（a1・h8）を独占できたで！これが偶数理論の威力や。" },
            b1: { type: "bad", text: "2マス空き（a1・b1）に自分から先に手を出すと…！" }
          },
          autoReplies: {
            g8: { move: "b1", type: "good", text: "黒は2マス空きのb1に打つしかない！さあ、白a1をタップして左上の手止まりを取ろう！" },
            "g8>b1>a1": { move: "h7", type: "good", text: "黒が右下のh7に打ってきた！続けて白h8をタップして両方の手止まりを決めよう！" },
            b1: { move: "a1", type: "bad", text: "直後に黒a1で隅と手止まりをプレゼントしてしまった！「← 戻る」で3マス空きのg8から打ってみよう。" }
          }
        },
        {
          id: "u5-3-c3",
          heading: "5・7マス空き／隅取りの罠／白番有利の理由",
          body: "",
          dialogues: [
            { speaker: "shota", text: "なるほど、3マス空きを見つけたら先に打つんだな！ じゃあ5マスとか7マス空きも同じ？" },
            { speaker: "teruaki", text: "そうや、奇数空きなら自分から打って偶数空きに変えて渡すんが基本やで。2マス空きにある隅を欲張って先に取ると、手止まりを奪われて負ける罠も多いから気をつけや。" },
            { speaker: "teruaki", text: "ちなみにオセロは60手制やから、途中パスがなければ白番のときに奇数空きが残りやすいんや。偶数理論は特に白番の強い武器やで。" },
            { speaker: "shota", text: "えっ、じゃあ黒番のときはどう対抗すればいいんだよテルさん！？" },
            { speaker: "teruaki", text: "黒番の切り札は、次の単元で教えたるわ！" }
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
      id: "unit-5-4",
      code: "5-4",
      title: "逆偶数理論（＝奇数理論）とは？",
      sourceUrl: "https://bassy84.net/othello-kisuriron.html",
      cards: [
        {
          id: "u5-4-c1",
          heading: "黒番の切り札：逆偶数理論（奇数理論）",
          body: "",
          dialogues: [
            { speaker: "shota", text: "なあテルさん、さっきの偶数理論って白番ばっか有利じゃん！ 黒番の俺はどうすればいいんだよ！" },
            { speaker: "teruaki", text: "まあ落ち着きや。黒番にも『[[逆偶数理論（奇数理論）]]』っていう強力な切り札があるんやで。" },
            { speaker: "teruaki", text: "白が打てへん奇数空き（3マス空きや中盤の1マス空き）ができたら、黒は自分から手を出さず最後まで温存するんや。" },
            { speaker: "shota", text: "温存しておくとどうなるの？" },
            { speaker: "teruaki", text: "最後に白が打てる場所をなくしてパスになるから、黒が手止まりと連打を独り占めできるんやで！" }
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
          id: "u5-4-c2",
          heading: "具体盤面：白が打てない3マス空きを温存する",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "ほら、この盤面を見てみ。左上に1マス空き（a1）、右下に3マス空き（h7・g8・h8）がある黒番やけど、右下3マスは白から1個も打てへんねん。" },
            { speaker: "shota", text: "おっ、じゃあ今すぐ右下を埋めるために g8 から打とうかな？" },
            { speaker: "teruaki", text: "あかんて！ 盤面で黒 a1 と黒 g8 をタップして、『← 戻る』で打ち比べてみ。" },
            { speaker: "shota", text: "うおっ！ 黒 a1 で右下を温存したら、次の白が打てる場所0でパスになって、黒が右下3マスに先着できるじゃん！" },
            { speaker: "teruaki", text: "やろ？ 先に g8 に手を出すとパス誘発が消えて大損するから、相手が打てへん奇数空きはしっかり温存するんやで。" }
          ],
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
          ],
          moveFeedback: {
            a1: { type: "good", text: "大正解！右下3マスを温存したから白がパスになって、黒が連打で右下3マスに先着できるで！これが逆偶数理論や。" },
            g8: { type: "bad", text: "右下3マスに先に手を出すと、温存が崩れて白に隅a1を取られてしまうで…！" }
          },
          autoReplies: {
            g8: { move: "a1", type: "bad", text: "白にa1の隅を奪われてパス誘発が消えてしまった！「← 戻る」で黒a1から温存してみよう。" }
          }
        },
        {
          id: "u5-4-c3",
          heading: "温存の例外：詰んでしまうときは打ってOK",
          body: "",
          dialogues: [
            { speaker: "shota", text: "よし、じゃあ白が打てない3マス空きや1マス空きは、何が何でも最後まで絶対温存するぜ！" },
            { speaker: "teruaki", text: "基本はそれでええんやけど、1つだけ例外があるで。" },
            { speaker: "teruaki", text: "温存にこだわりすぎたせいで、他にX打ちみたいな大悪手しか打てなくなって詰むなら、無理せず温存を捨てて打つんや。" },
            { speaker: "shota", text: "なるほどなテルさん、柔軟に判断しろってことか！" }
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
      id: "unit-5-5",
      code: "5-5",
      title: "相手に隅を取られても、手止まりは打つ！",
      sourceUrl: "https://bassy84.net/othello-sumitoraretemo-tedomari.html",
      cards: [
        {
          id: "u5-5-c1",
          heading: "隅を取られた後こそ1マス空きを見逃さない",
          body: "",
          dialogues: [
            { speaker: "shota", text: "うわぁテルさん、終盤に隅を取られちゃったらもう終わりだよな…隣の1マス空きとか放置でいいっしょ？" },
            { speaker: "teruaki", text: "あかんて！ 相手に隅を取られた後こそ、残った1マス空きを見逃したら損するんや。" },
            { speaker: "teruaki", text: "相手も打てる1マス空きに手止まりを打てば、1手ぶん手数を稼いで相手に別の場所を打たせられるし、辺を丸ごと確定石にされる被害も防げるんやで。" },
            { speaker: "shota", text: "マジか！ 諦めて放置しちゃダメなんだな！" }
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
          id: "u5-5-c2",
          heading: "具体盤面：隅を取られても b8 の手止まりを打つ",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "ほら、左下隅 a8 と右下隅 h8 を白に取られてる黒番や。下辺に1マス空き b8 が残ってるやろ？" },
            { speaker: "shota", text: "どうせ両隅が白だし、右上の g1 で9石も返したほうが得じゃない？" },
            { speaker: "teruaki", text: "盤面で黒 g1 をタップしてみ。ほんで『← 戻る』で黒 b8 と打ち比べてみ？" },
            { speaker: "shota", text: "うわっ！ g1 に手を出すと直後に白 b8 で下辺5石が全部白の確定石にされた！ b8 を先に打てば下辺を守れるのか！" },
            { speaker: "teruaki", text: "そうや。隅を取られてても、相手が打てる1マス空きはきっちり手止まりで埋めるんやで。" }
          ],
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
          ],
          moveFeedback: {
            b8: { type: "good", text: "ナイス！隅を取られててもb8の手止まりで下辺5石をしっかり守れたで。しかも白は右上に打てずパスになるで！" },
            g1: { type: "bad", text: "9石返して気持ちいいけど、下辺の1マス空きb8を放置してしまったで…！" }
          },
          autoReplies: {
            g1: { move: "b8", type: "bad", text: "白b8で下辺5石を丸ごと白の確定石にされた！「← 戻る」で黒b8の手止まりを試してみよう。" }
          }
        },
        {
          id: "u5-5-c3",
          heading: "例外：相手が打てない1マス空きなら温存",
          body: "",
          dialogues: [
            { speaker: "shota", text: "なるほど！ 隅を取られた隣に1マス空きがあったら、絶対にすぐ埋めるんだな！" },
            { speaker: "teruaki", text: "いや、そこも1つ例外や。もしその1マス空きに『相手からは打てへん』状態なら、急いで埋めんでええんやで。" },
            { speaker: "teruaki", text: "相手が打てない余裕手として温存しとけば、終盤のパス回避や手番調整に使えるからな。" },
            { speaker: "shota", text: "相手が打てるなら即手止まり、打てないなら温存か！ 分かりやすいぜテルさん！" }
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
      id: "unit-5-6",
      code: "5-6",
      title: "最終盤の勝ち方「カウンティング」",
      sourceUrl: "https://bassy84.net/othello-counting.html",
      cards: [
        {
          id: "u5-6-c1",
          heading: "残り2〜4マス空きは「カウンティング」が最強",
          body: "",
          dialogues: [
            { speaker: "shota", text: "テルさん、残り2〜4マス空きまで来たら、偶数理論とか隅取りを信じて打てばいいんだよな？" },
            { speaker: "teruaki", text: "最終盤は手筋より、最終的な石数を実際に数える『[[カウンティング]]』が一番確実やで！" },
            { speaker: "shota", text: "えっ、でも64マス全部数えるなんてムズくない？" },
            { speaker: "teruaki", text: "今の自分の石数から増減だけ足し引きすればええんや。全64マスやから33石以上になれば勝ちやで！" },
            { speaker: "note", text: "数え方：自分の手＝『＋(置いた1石＋返した石数)』 ／ 相手の手＝『−(相手に返された石数)』 ※今の自分の石数から増減だけ計算！" }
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
          id: "u5-6-c2",
          heading: "具体盤面：残り2マス空き（隅を取ると負け！）",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "ほら、今の石数は黒31−白31で、残りは隅 a1 と右辺 h5 の2マスや。どっち打つ？" },
            { speaker: "shota", text: "そりゃ隅の a1 一択っしょ！ 隅最強だし！" },
            { speaker: "teruaki", text: "試しに盤面で黒 a1 をタップして数えてみ。ほんで『← 戻る』で黒 h5 と打ち比べてみ？" },
            { speaker: "shota", text: "えっ！？ 黒 a1 だと 31＋2−3＝30 で負け！？ でも黒 h5 なら 31＋3−1＝33 で逆転勝ちじゃん！！" },
            { speaker: "teruaki", text: "やろ？ 最終盤は隅に飛びついたら負ける罠がめっちゃ多いから、こうやって数えるんが一番強いんやで。" }
          ],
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
          ],
          moveFeedback: {
            h5: { type: "good", text: "ナイス！黒h5で2石返し（黒34−白29）。最後の白a1がどうなるか見てみよう。" },
            a1: { type: "bad", text: "隅a1は1石返し（黒33−白30）。白のh5でどうなるか見てみよう…" }
          },
          autoReplies: {
            h5: { move: "a1", type: "good", text: "白a1は1石返しに収まり、最終『黒33−白31』で逆転勝ち！カウンティングの勝利やで。" },
            a1: { move: "h5", type: "bad", text: "白h5で3石返され、最終『黒30−白34』で負け！「← 戻る」で黒h5を試してみよう。" }
          }
        },
        {
          id: "u5-6-c3",
          heading: "残り3〜4マス以上の数え方のコツ",
          body: "",
          dialogues: [
            { speaker: "shota", text: "うわ、カウンティングすげぇな！ でも残り3〜4マス空きだとパターンが多すぎない？" },
            { speaker: "teruaki", text: "残り3マスでも『自分が1手打ったあと、残り2マスで相手が一番厳しく返してくる手』だけ数えれば最善が見つかるで。" },
            { speaker: "teruaki", text: "残り4マス以上も、打てへん場所や明らかな悪手は省けるから全部数える必要はないんや。まずは残り2〜3マスで数える癖をつけよな！" },
            { speaker: "shota", text: "オッケーテルさん！ 次の終盤演習10問で試してくるぜ！" }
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
});