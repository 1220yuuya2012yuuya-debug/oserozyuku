/* ==================== ブロック4：中割り（続き）（Step2 初級・旧ブロック1） ==================== */
STEP2_CURRICULUM.blocks.push({
  id: "block-4",
  number: 4,
  step: 2,
  stepLabel: "Step2 初級",
  title: "中割り（続き）",
  status: "ready",
  description: "むき出しになる悪い中割り・例外・大量取り・多方向返し・開放度理論を学び、実践10問で定着させます。",
  cpuPractice: {
    opponentName: "球児",
    buttonLabel: "学んだことを試して球児と対戦する",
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
            { speaker: "shota", text: "よっしゃStep2初級編だ！ え、テルさんまた中割り？ Step1でもう覚えたじゃん！" },
            { speaker: "teruaki", text: "甘いな翔太。中割りには『中割りっぽく見えて実は悪手』とか『たくさん取るのに好手』みたいな奥深さがあるんやで。" },
            { speaker: "shota", text: "マジかよ！ じゃあここをマスターすれば一気に強くなれるってこと？" },
            { speaker: "teruaki", text: "そういうことや。初心者レベルから一段階レベルアップするで！" }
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
            { speaker: "teruaki", text: "このブロックで学ぶのは5タイプや。①むき出しになる悪い中割り ②むき出しでもOKな例外 ③大量取りの中割り。" },
            { speaker: "teruaki", text: "それに ④2〜3方向返しの中割り、⑤数値で考える開放度理論、の5つやな。" },
            { speaker: "shota", text: "おお、大量取りの中割りとか2方向返しってカッコよさそう！ 開放度理論ってのは難しそうだけど…" },
            { speaker: "teruaki", text: "開放度はざっくり概念だけ分かればOKやから安心しや。順番に盤面で見ていこか。" }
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
            { speaker: "teruaki", text: "もう1つ大事な視点や。『相手に中割りさせへん』ってことやな。この白番、もし黒番なら c4 がキレイな中割りなんやで。" },
            { speaker: "teruaki", text: "試しに白 e2 をタップしてみ。" },
            { speaker: "shota", text: "おっ、4石も返ったのにキレイな中割りだ！ あれ、しかも次の黒は c4 に打てなくなってる！？" },
            { speaker: "teruaki", text: "e6 を白に変えたから黒の c4 が消えたんや。Step3で『消去』として詳しくやるから、今は『へぇ〜すごいな』くらいでOKやで。" }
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
          ],
          moveFeedback: {
            e2: { type: "good", text: "ナイス！4石返しのきれいな中割り（開放度0）なうえ、黒の好手c4まで消してしまった一石二鳥の手やで。" }
          }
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
            { speaker: "teruaki", text: "それがな、相手も強くなってくると当然中割りを狙ってくるんや。" },
            { speaker: "teruaki", text: "せやから『自分が打ったせいで相手に中割りで反撃されへんか』を確認するのがめっちゃ大事やで。" },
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
            { speaker: "teruaki", text: "あー、打ったな。返った d5 の左下、c6 が空いてるやろ？ すぐ白から反撃が飛んでくるで。" },
            { speaker: "shota", text: "うわっ！ 白に c6 でキレイな中割りやり返された！" },
            { speaker: "teruaki", text: "これを『[[返し戻し]]』って言うんや。返した石の一部がむき出しやと反撃を食らう。もし c6 が埋まってたら黒 b3 は好手やったのにな。" }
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
          ],
          moveFeedback: {
            b3: { type: "bad", text: "黒b3で返したd5がc6側にむき出しになったで…！" }
          },
          autoReplies: {
            b3: { move: "c6", type: "bad", text: "白c6で『返し戻し』を食らった！開放度0のきれいな中割りでやり返されてしまう悪手やで。" }
          }
        },
        {
          id: "u4-2-c3",
          heading: "例2：f7 vs g6 の比較",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "次は盤面で黒 f7 と黒 g6 を、『← 戻る』を使って打ち比べてみ。" },
            { speaker: "shota", text: "どっちも斜めに2石返す手じゃん。何が違うんだ？" },
            { speaker: "teruaki", text: "g6 を打つと返った e4 が f3 側にむき出しになって、次の白に f3 で中割り反撃されるやろ？" },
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
          ],
          moveFeedback: {
            f7: { type: "good", text: "ナイス！返ったe6・d5がどちらも石に囲まれてて開放度0！相手に反撃されない完璧な中割りやで。" },
            g6: { type: "bad", text: "g6は返ったe4がf3側にむき出しやで…！" }
          },
          autoReplies: {
            g6: { move: "f3", type: "bad", text: "白f3で返し戻し（開放度0の中割り反撃）を食らってしまった！「← 戻る」で好手f7と比べてみよう。" }
          }
        },
        {
          id: "u4-2-c4",
          heading: "まとめ：なぜ悪手か",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "返し戻しを許すと、相手は石を増やさずに気持ちよく反撃できるから、わざわざ相手に打てる場所を献上してるのと同じなんや。" },
            { speaker: "shota", text: "うわ、それは絶対ダメだな！ じゃあむき出しになる手は100%打っちゃダメってこと？" },
            { speaker: "teruaki", text: "いや、実は『むき出しでもOKな例外』もあるんやで。次の単元で見ていこか。" }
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
            { speaker: "teruaki", text: "例外その1や。この盤面で黒 b3 をタップしてみ。さっきと同じで d5 が c6 側にむき出しになるやろ？" },
            { speaker: "shota", text: "おっ、でも次の白番を見てみると…白は c6 に打てないじゃん！" },
            { speaker: "teruaki", text: "d5〜f3 が全部黒で、白が挟む石がないからな。すぐ反撃されへんかったら、むき出しでも良い中割りになるんやで。" }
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
          ],
          moveFeedback: {
            b3: { type: "good", text: "ナイス！d5がc6側にむき出しでも、次の白はc6に打てないから反撃されない良い中割りやで。" }
          }
        },
        {
          id: "u4-3-c2",
          heading: "ちょっと応用編：今はさらっと読みでOK",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "ちょっとだけ応用やな。黒 b3 を打つとすぐには白 c6 に打てへんけど、次に白が g4 を打つと…その次で白 c6 が打てるようになってまう。" },
            { speaker: "shota", text: "うわっ、1手あとで反撃ルートを作られちゃうのか！" },
            { speaker: "teruaki", text: "せやからこの局面は先に黒が g4 を取るのが正解や。まあ今は『すぐ相手が打てへんかったらとりあえず打ってみよ』くらいの意識でOKやで。" }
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
          ],
          moveFeedback: {
            g4: { type: "good", text: "大正解！先に黒g4を取っておけば、白にc6への反撃ルートを作られずに済むんやで。" },
            b3: { type: "bad", text: "すぐには白c6に打たれないけど、白に別の手から反撃ルートを作られてしまうで…" }
          },
          autoReplies: {
            b3: { move: "g4", type: "bad", text: "白g4でe4を白に変えられた！これで次の白番にc6へ返し戻しされるルートができてしまったで。" }
          }
        },
        {
          id: "u4-3-c3",
          heading: "例外②：元々相手が打てる場所だった",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "例外その2やで。この盤面で黒 b3 をタップすると、やっぱり白が c6 に打てるやろ？" },
            { speaker: "shota", text: "あれ、でもよく見たら黒 b3 を打つ前から、白は f6 を使って c6 に打ててたじゃん！" },
            { speaker: "teruaki", text: "そう！ 元から相手が打てる場所なら相手の手数が増えへんから、それほど悪い手にはなりにくいんや。" }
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
          ],
          moveFeedback: {
            b3: { type: "good", text: "ナイス！白は元々f6を使ってc6に打てていたから、新しく相手の手数を増やさず悪手になりにくいんやで。" }
          }
        },
        {
          id: "u4-3-c4",
          heading: "まとめ",
          body: "",
          dialogues: [
            { speaker: "shota", text: "おっ、スッキリ整理できた！ むき出しでもOKなのは『①相手が打てないとき』『②元々打ててたとき』の2つだな！" },
            { speaker: "teruaki", text: "完璧や！ 相手の手数を新しく増やさへんかったら大丈夫って覚えとけばOKやで。" }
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
      id: "unit-4-4",
      code: "4-4",
      title: "着手場所付近が、むき出しになる中割りの良し悪し",
      sourceUrl: "https://bassy84.net/nakawari-nemotomukidasi.html",
      cards: [
        {
          id: "u4-4-c1",
          heading: "よくある疑問・形",
          body: "",
          dialogues: [
            { speaker: "shota", text: "なあテルさん、盤面の白 b4 みたいに『置いた石のすぐ隣の返した石（c4）』が b3 側にむき出しになる形ってよく起きるよな？" },
            { speaker: "teruaki", text: "実戦でめっちゃ起きるで。試しに白 b4 をタップして、c4 の上がどうなるか見てみ。" },
            { speaker: "shota", text: "c4 のすぐ左上の b3 が空いてるな…これって打っていいの？ ダメなの？" },
            { speaker: "teruaki", text: "答えは『次の黒 b3 が強いかどうか』で決まるんや。3パターン見比べてみよか。" }
          ],
          bullets: null,
          listType: null,
          collapsible: false,
          collapsibleTitle: null,
          turn: WHITE,
          board: [
            "........",
            "........",
            "..BBB...",
            "..BBW...",
            ".WWBWW..",
            "........",
            "........",
            "........"
          ],
          moves: null,
          highlights: { threat: ["b3"] },
          highlightCoords: ["白b4", "返る石: c4・d4", "むき出し先: b3"],
          focusText: "注目: 白b4（返る石: c4・d4 ／ むき出し先: b3）",
          checks: [
            { coord: "b4", player: WHITE, legal: true, flips: 2, liberty: 1 }
          ],
          moveFeedback: {
            b4: { type: "info", text: "返したc4のすぐ左上（b3）が空いているね。次のカードから、この形が良いか悪いか3パターン見比べてみよう。" }
          }
        },
        {
          id: "u4-4-c2",
          heading: "良くない中割り",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "まずあかんパターンや。白 b4 をタップしてみ。すぐ黒から反撃が飛んでくるで。" },
            { speaker: "shota", text: "うわっ！ 元々黒は b3 に打てなかったのに、白 b4 のせいで黒にキレイな中割り反撃されちゃった！" },
            { speaker: "teruaki", text: "せやねん。相手の手数を増やしたうえに好手まで渡す最悪のパターンやから、これはNGやな。" }
          ],
          bullets: null,
          listType: null,
          collapsible: false,
          collapsibleTitle: null,
          turn: WHITE,
          board: [
            "........",
            "........",
            "..BBB...",
            "..BBW...",
            ".WWBWW..",
            "........",
            "........",
            "........"
          ],
          moves: null,
          highlights: { bad: ["b4"], threat: ["b3"] },
          highlightCoords: ["白b4", "黒b3"],
          focusText: "注目: 白b4 → 反撃: 黒b3（開放度0の中割り）",
          checks: [
            { coord: "b4", player: WHITE, legal: true, flips: 2, liberty: 1 },
            { coord: "b3", player: BLACK, legal: false },
            { after: [{ coord: "b4", player: WHITE }], coord: "b3", player: BLACK, legal: true, flips: 1, liberty: 0 }
          ],
          moveFeedback: {
            b4: { type: "bad", text: "白b4でc4がb3側にむき出しになったで…！" }
          },
          autoReplies: {
            b4: { move: "b3", type: "bad", text: "黒b3できれいな中割り（開放度0）をやり返された！相手の手数も好手も増やすNGパターンやで。" }
          }
        },
        {
          id: "u4-4-c3",
          heading: "良い中割り①：相手がすぐ打てない",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "次は良いパターン①や。同じ白 b4 をタップしてみ。" },
            { speaker: "shota", text: "おっ、さっきと似てるのに、黒は b3 に打てないぞ！" },
            { speaker: "teruaki", text: "やろ？ 相手がすぐ打てへんかったら手数を増やさへんから、良い中割りになりやすいんや。" }
          ],
          bullets: null,
          listType: null,
          collapsible: false,
          collapsibleTitle: null,
          turn: WHITE,
          board: [
            "........",
            "........",
            "..BBB...",
            "..BBW...",
            ".WWWWB..",
            "........",
            "........",
            "........"
          ],
          moves: null,
          highlights: { good: ["b4"], threat: ["b3"] },
          highlightCoords: ["白b4", "b3"],
          focusText: "注目: 白b4（黒はすぐb3に打てない）",
          checks: [
            { coord: "b4", player: WHITE, legal: true, flips: 2, liberty: 1 },
            { after: [{ coord: "b4", player: WHITE }], coord: "b3", player: BLACK, legal: false }
          ],
          moveFeedback: {
            b4: { type: "good", text: "ナイス！c4の左上のb3は空いてるけど、黒はすぐb3に打てないから手数を増やさない良い中割りやで。" }
          }
        },
        {
          id: "u4-4-c4",
          heading: "良い中割り②：打てるが相手にとって悪手",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "良いパターン②やで。白 b4 をタップしてみ。黒が b3 に打ってきてもどうなるか見てみ？" },
            { speaker: "shota", text: "うわ、黒が b3 に打ってきた！ …あれ、でも b列を3石も取って外側に壁できちゃってない？" },
            { speaker: "teruaki", text: "そう！ b列が黒一色になると左辺（a列）に黒が打てなくなる大悪手なんや。相手にとって損な手なら反撃にならへんから白 b4 は好手やで。" }
          ],
          bullets: null,
          listType: null,
          collapsible: false,
          collapsibleTitle: null,
          turn: WHITE,
          board: [
            "........",
            "........",
            "..BBB...",
            "..BBW...",
            ".WWWWB..",
            ".WWWW...",
            ".BW.....",
            "........"
          ],
          moves: null,
          highlights: { good: ["b4"], threat: ["b3"] },
          highlightCoords: ["白b4", "黒b3", "b列", "a列"],
          focusText: "注目: 白b4 → 黒b3はb列3石取り（開放度9の壁作り悪手）",
          checks: [
            { coord: "b4", player: WHITE, legal: true, flips: 2, liberty: 1 },
            { coord: "b3", player: BLACK, legal: false },
            { after: [{ coord: "b4", player: WHITE }], coord: "b3", player: BLACK, legal: true, flips: 3, liberty: 9 }
          ],
          moveFeedback: {
            b4: { type: "good", text: "白b4！黒がb3に打ってくるとどうなるか見てみよう。" }
          },
          autoReplies: {
            b4: { move: "b3", type: "good", text: "黒がb3に打ってきたけど、b列を3石返して外側に大きな壁（開放度9）を作る大悪手！白b4はしっかり好手やで。" }
          }
        },
        {
          id: "u4-4-c5",
          heading: "まとめ",
          body: "",
          dialogues: [
            { speaker: "shota", text: "なるほどなテルさん！ 着手石の隣がむき出しでも、①相手に中割り反撃されるならダメ、②打てないならOK、③打てても壁作りの悪手ならOKか！" },
            { speaker: "teruaki", text: "バッチリやん！ これで実戦のモヤモヤがだいぶ減るはずやで。" }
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
      id: "unit-4-5",
      code: "4-5",
      title: "大量取りの中割り",
      sourceUrl: "https://bassy84.net/othello-nakawari-tairyou.html",
      cards: [
        {
          id: "u4-5-c1",
          heading: "原則と例外",
          body: "",
          dialogues: [
            { speaker: "shota", text: "テルさん、Step1で『たくさん取るのは悪手』って習ったけど、大量取りでも強い手があるの？" },
            { speaker: "teruaki", text: "あるで。手当たり次第の大量取りは自分の石が増えすぎて負けるけど、『中割りを利用した大量取り』なら強力な武器になるんや。" },
            { speaker: "shota", text: "おおっ、それなら気持ちよくズバッと取れるじゃん！" }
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
          id: "u4-5-c2",
          heading: "好手の例：黒c7",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "この盤面で黒 c7 をタップしてみ。" },
            { speaker: "shota", text: "おわっ、右上斜めに d6・e5・f4 の3石も返った！ これ取りすぎじゃないの？" },
            { speaker: "teruaki", text: "返した3石のまわり見てみ。全部石に囲まれてて空きマスが0やろ？ 内側をキレイに掘るなら多く取っても好手になるんやで。" }
          ],
          bullets: null,
          listType: null,
          collapsible: false,
          collapsibleTitle: null,
          turn: BLACK,
          board: [
            "........",
            "........",
            "....BBB.",
            "...BBWW.",
            "..BBWWB.",
            "..BWWB..",
            "...BB...",
            "........"
          ],
          moves: null,
          highlights: { good: ["c7"] },
          highlightCoords: ["黒c7"],
          focusText: "注目: 黒c7（右上方向に3石返し・開放度0）",
          checks: [
            { coord: "c7", player: BLACK, legal: true, flips: 3, liberty: 0 }
          ],
          moveFeedback: {
            c7: { type: "good", text: "ナイス！3石返しの大量取りでも、返したd6・e5・f4がすべて囲まれた開放度0の好手やで。" }
          }
        },
        {
          id: "u4-5-c3",
          heading: "比較：初心者のNG大量取り",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "逆に同じ3石返しでも、この盤面の黒 h5 をタップしてみ。" },
            { speaker: "shota", text: "うわっ、返った e5・f5・g5 の上下が空きマスだらけじゃん！" },
            { speaker: "teruaki", text: "やろ？ これは中割りじゃなくて白の打てる場所を激増させるだけの大悪手や。同じ3石返しでも天と地の差があるんやで。" }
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
            "..BBB...",
            "..BBWWW.",
            "..BB....",
            "........",
            "........"
          ],
          moves: null,
          highlights: { bad: ["h5"] },
          highlightCoords: ["黒h5", "e5", "f5", "g5"],
          focusText: "注目: 黒h5（返る石: e5・f5・g5 ／ 開放度14の大悪手）",
          checks: [
            { coord: "h5", player: BLACK, legal: true, flips: 3, liberty: 14 }
          ],
          moveFeedback: {
            h5: { type: "bad", text: "同じ3石返しでも返ったe5・f5・g5の上下が空きマスだらけ（開放度14）！白の打てる場所が激増する大悪手やで。" }
          }
        },
        {
          id: "u4-5-c4",
          heading: "一部むき出しの例：白f7",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "次は白番や。f7 をタップして左上斜めに3石返してみ。" },
            { speaker: "shota", text: "あれ、返った c4 が左下の b5 側にむき出しになってるけど大丈夫？" },
            { speaker: "teruaki", text: "次の黒番を見てみ。黒は b5 に打てへんやろ？ さっきの例外①と同じで、反撃されへんから白 f7 は悪くない手なんやで。" }
          ],
          bullets: null,
          listType: null,
          collapsible: false,
          collapsibleTitle: null,
          turn: WHITE,
          board: [
            "........",
            "........",
            ".WWW....",
            ".BBBW...",
            "..BBBW..",
            "..WWBW..",
            "...WW...",
            "........"
          ],
          moves: null,
          highlights: { good: ["f7"], threat: ["b5"] },
          highlightCoords: ["白f7", "返る石: e6・d5・c4", "むき出し先: b5"],
          focusText: "注目: 白f7（返る石: e6・d5・c4 ／ むき出し先: b5）",
          checks: [
            { coord: "f7", player: WHITE, legal: true, flips: 3, liberty: 1 },
            { after: [{ coord: "f7", player: WHITE }], coord: "b5", player: BLACK, legal: false }
          ],
          moveFeedback: {
            f7: { type: "good", text: "ナイス！c4がb5側にむき出しになるけど、次の黒はb5に打てないから反撃されない良い中割りやで。" }
          }
        },
        {
          id: "u4-5-c5",
          heading: "注意点",
          body: "",
          dialogues: [
            { speaker: "shota", text: "よっしゃ！ 中割りなら何連続でも大量取りしまくっていいんだな！" },
            { speaker: "teruaki", text: "いや連発しすぎはあかんて。自分の石の壁が分厚くなって、結局自分の置ける場所が減ってまうからな。" },
            { speaker: "shota", text: "何事もやりすぎ注意ってことだな！" }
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
            { speaker: "shota", text: "そういえばテルさん、Step1では『まず1方向返し』って習ったけど、2方向・3方向返しの中割りもあるの？" },
            { speaker: "teruaki", text: "あるで。2方向でも3方向でも、『返した石がちゃんと囲まれてたら』立派な好手になるんや。" },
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
            { speaker: "teruaki", text: "白番やで。盤面の白 b5 をタップしてみ。" },
            { speaker: "shota", text: "おおっ、右上と右の2方向で c4・c5 の2石が返った！ しかもどっちも完全に囲まれてる！" },
            { speaker: "teruaki", text: "やろ？ こうやって2方向とも空きマスに触れへんかったら、1方向の中割りと同じくめっちゃいい手になるんやで。" }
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
          ],
          moveFeedback: {
            b5: { type: "good", text: "ナイス！右上と右の2方向でc4・c5を返したけど、どちらも完全に囲まれた開放度0の好手やで。" }
          }
        },
        {
          id: "u4-6-c3",
          heading: "2方向返し＋大量取りの例",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "次はちょっと豪快な例や。黒 e7 をタップしてみ。" },
            { speaker: "shota", text: "うおっ、上と左上に合計6石も返った！ でもテルさん、e6 が f7 側にむき出しじゃない？" },
            { speaker: "teruaki", text: "白が f7 に打ってきても、f列を大量に取って外側に壁を作る悪手になるやろ？ せやから怖がらずに黒 e7 を打ってOKやで。" }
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
          ],
          moveFeedback: {
            e7: { type: "good", text: "上と左上に6石返しの中割り！白がf7に打ってくるとどうなるか見てみよう。" }
          },
          autoReplies: {
            e7: { move: "f7", type: "good", text: "白がf7に打ってきたけど、f列を3石取って外側に大きな壁（開放度9）を作ってくれたで！黒にとって大歓迎の好手や。" }
          }
        },
        {
          id: "u4-6-c4",
          heading: "3方向返しの例：黒e7",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "さらに3方向返しの例やで。黒 e7 をタップしてみ。" },
            { speaker: "shota", text: "d6・e6・f6 の3方向が返ったな。あれ、白に g7 とか打たれない？" },
            { speaker: "teruaki", text: "g7 はX打ちの大悪手やし、f7 も微妙な手やから反撃の心配はいらんで。こういう3方向中割りもアリなんや。" }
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
          ],
          moveFeedback: {
            e7: { type: "good", text: "ナイス！d6・e6・f6の3方向返しやけど、白のg7はX打ちの大悪手なので反撃の心配はいらない好手やで。" }
          }
        },
        {
          id: "u4-6-c5",
          heading: "注意点",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "ただし基本は『1方向 ＜ 2方向 ＜ 3方向』と方向が増えるほど悪手になりやすいからな。" },
            { speaker: "shota", text: "1方向返しと2方向返しの両方があるなら、まずは1方向から考えろってことだな！" },
            { speaker: "teruaki", text: "その通り！ 迷ったら1方向ベース、それで良い2〜3方向を見つけたら使う感じやな。" }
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
            { speaker: "shota", text: "うわっ、テルさん、『開放度理論』とか急に数学っぽくてムズそう…" },
            { speaker: "teruaki", text: "ビビらんでええって！ 返した石が『囲まれてる／むき出し』を数字で見るだけの理系っぽい考え方や。" },
            { speaker: "teruaki", text: "慣れたら一瞬で分かるようになるし、実戦で毎回数える必要はないで。検証用の目安として知っとくだけでOKや。" }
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
            { speaker: "teruaki", text: "盤面のマスに数字（バッジ）が出てるやろ？ これが『[[開放度]]』やで。" },
            { speaker: "shota", text: "f3 が 0 で、e2 が 3 で、c1 が 12 って書いてあるな。どうやって計算してるの？" },
            { speaker: "teruaki", text: "返した石のまわり8マスにある空きマスの数を全部足した合計や。0に近いほど好手、大きいほど相手に手数を渡す悪手になりやすいで。" }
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
          ],
          moveFeedback: {
            f3: { type: "good", text: "開放度0！返した石（e4）のまわりがすべて石で囲まれている理想の中割りやで。" },
            e2: { type: "hint", text: "開放度3。返したe3・e4のまわりに空きマスが合計3つあるで。" },
            c1: { type: "bad", text: "開放度12！返した6石のまわりが空きマスだらけで、相手の手数を大きく増やしてしまう悪手やで。" }
          }
        },
        {
          id: "u4-7-c3",
          heading: "具体例①・②の比較：白番",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "盤面で白 f3 と白 e2 を、『← 戻る』で打ち比べてみ。" },
            { speaker: "shota", text: "f3 は e4 の1石だけ返して、e4 のまわりは空き0だから開放度 0 か！" },
            { speaker: "teruaki", text: "そうや。e2 は e3・e4 の2石を返して、e3 の空きが2、e4 の空きが1で合計『開放度 3』。せやから f3 のほうが断然キレイな中割りなんや。" }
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
          ],
          moveFeedback: {
            f3: { type: "good", text: "ナイス！e4の1石だけ返して周囲の空きマスは0（開放度0）。一番きれいな中割りやで。" },
            e2: { type: "bad", text: "e3・e4の2石を返して開放度3。f3と比べると相手に手数を渡しやすい手やで。「← 戻る」でf3と比べてみよう。" }
          }
        },
        {
          id: "u4-7-c4",
          heading: "具体例③：初心者の大量取り c1",
          body: "",
          dialogues: [
            { speaker: "teruaki", text: "最後にヤバい例や。白 c1 をタップしてみ。" },
            { speaker: "shota", text: "ぎゃあ！ 6石も返って『開放度 12』！？ 下の『置ける場所』も黒がめっちゃ増えた！" },
            { speaker: "teruaki", text: "返した白石のまわりが空きだらけやからな。数字で見ると、初心者の大量取りがどんだけ危険か一発で分かるやろ？" },
            { speaker: "shota", text: "よく分かったぜテルさん！ 次の実践問題10問で中割りマスターしてくる！" }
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
          ],
          moveFeedback: {
            c1: { type: "bad", text: "6石返して開放度12の大悪手！返した白石のまわりが空きだらけで、黒の打てる場所が一気に増えてしまいました。" },
            f3: { type: "good", text: "ナイス！こちらは開放度0のきれいな中割り。c1との差を比べてみよう。" }
          }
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
});