# MiniExp・本編のIssue対応表

対象ブランチ: PR #759。比較基準: `960862e34b1316a14c53b8744f0a3e7e3ae11a6e`。この履歴で扱ったオープンIssueは73件（集約索引 #820 を含む）。「既存修正確認」は、この追修正の前にPRへ入っていた修正を再確認したものです。ここでの対応報告はIssueを閉じる操作やマージ許可を兼ねません。

## 検証の入口

- `npm test`: 本編、ゲーム・翻訳・保存の従来テストと、新しい決定的な盤面・時計・回路/対戦の回帰。
- `npm run test:browser`: 本編の出撃、撤退、再入場、狭い画面のタッチ、ゲーム切替。
- `npm run test:miniexp:browser`: 実際の `index.html` から共通ホスト、編集ツール、代表のゲーム・ユーティリティを確認。PlaywrightとChromiumが利用できる環境で実施し、必要に応じて `CHROMIUM_PATH` を指定。
- 114本の起動・一時停止・再開・再スタート・終了の横断確認は、各ゲームの全難易度の完走・全規則・物理端末での動作保証ではありません。固定シード・仮想時計による回帰、実入力、コード上の分析を区別しています。

## 構造の変更

共通側に置いたのはセッションの識別、編集と操作キーの境界、記録値と保存の調停だけです。停止・再開後に保持する盤面、時計、手番などは各ゲームが所有し、ゲームごとに別の共通フレームワークを導入していません。見た目の刷新は行わず、入力座標や既存の案内表示の不整合のみ修正しています。

## 残る範囲

- トランプの負EXP罰則は、ゲーム内の罰点を本編のレベルダウンへ変換するかの仕様判断が必要なため、今回の遅延処理修正とは分離。13種全ルートの完走未確認。
- 連珠は確認済みの禁手・停止対策を修正。連珠競技規則の再帰的な三の扱いまでの完全準拠認定、試行条件以外の性能保証は実施していません。六目の一手一石は現行仕様として変更していません。
- 電気回路の浮遊ノードによる特異行列警告とドラッグ時の負荷の詳細、ピンボールの全軌道、長時間・実機タッチ・外部動画/音源、表計算ファイルの全クライアント互換は未検証です。
- メインの検証はLinux Chromiumで、固定した時間・乱数の結果を実機FPSや全端末へ一般化していません。

## 本編・編集ツール

| Issue | 対象 | 判定・変更 |
|---|---|---|
| [#747](https://github.com/yutokure/yu-roguelike/issues/747) | サンドボックスの扉を開いて通過しても、盤面の表示が「閉」のまま | 既存修正確認。スイッチで閉→開に変わり、矢印で扉を通過。 |
| [#749](https://github.com/yutokure/yu-roguelike/issues/749) | 敵を置いたサンドボックスのJSONをインポートすると maxLevel is not defined | 敵のレベル上限を取込経路でも定義。敵の座標・能力値を往復確認。 |
| [#752](https://github.com/yutokure/yu-roguelike/issues/752) | 固定幾何ラビリンスの2Fで別の連結領域に階段が置かれる | 既存修正確認。実際の固定幾何ラビリンス2Fを16シードで到達性検証。 |
| [#754](https://github.com/yutokure/yu-roguelike/issues/754) | カスタマイズ能動実績だけを編集すると再読み込みで変更が消える | 既存修正確認。能動実績を操作し、他の設定を触らず再読込して保持。 |
| [#757](https://github.com/yutokure/yu-roguelike/issues/757) | Mod作成画面の入力を変更しても、全体バックアップは既定IDと名前を保存する | 公開ツールがそのライブ状態を出力するよう統一。全体JSONと復元画面で確認。 |
| [#758](https://github.com/yutokure/yu-roguelike/issues/758) | 通常攻撃でボスを1体倒すと「ボス撃破数」が2増える | 既存修正確認。攻撃・スキルの実績加算と同じ敵の二重処理を回帰検証。 |

## MiniExp共通

| Issue | 対象 | 判定・変更 |
|---|---|---|
| [#760](https://github.com/yutokure/yu-roguelike/issues/760) | [MiniExp] プレイ中に別のミニゲームを選ぶと、そのゲームへスコアとプレイ回数が記録される | 開始したIDにEXPとプレイ記録を固定。選択中ゲームへ混入せず、再スタートは実行中ゲーム。 |
| [#774](https://github.com/yutokure/yu-roguelike/issues/774) | [MiniExp] テキスト入力中のR/Pを全体ショートカットが奪い、入力途中の内容が消える | 編集対象・IME・消費済みイベントには共通ショートカットを適用しない。 |
| [#780](https://github.com/yutokure/yu-roguelike/issues/780) | [MiniExp] 短い間隔のEXP付与ごとに全セーブを同期保存する | XPは即時反映、描画はフレーム単位、全体保存は最大約300ms集約。終了・離脱時に確定。 |
| [#785](https://github.com/yutokure/yu-roguelike/issues/785) | [MiniExp] 一時停止から再開すると盤面・対局が初期化されるゲームがある | 初期化と休止・再開を分離し、盤面、タイマー、残り手順を保持する回帰を追加。 |
| [#791](https://github.com/yutokure/yu-roguelike/issues/791) | [MiniExp] ぷよぷよ風・サンドボックス倉庫番で成果があってもベストスコアが0のまま | ゲーム内詳細と別に、有限なホスト記録値を返す契約を追加。ぷよぷよ風・倉庫番・カラーソートなどで使用。 |

## 盤上・対戦

| Issue | 対象 | 判定・変更 |
|---|---|---|
| [#762](https://github.com/yutokure/yu-roguelike/issues/762) | [ナイン・メンズ・モリス] 最初の駒を置くだけで勝利し、勝利EXPが入る | レビューの再現条件を基に該当経路を修正。 |
| [#764](https://github.com/yutokure/yu-roguelike/issues/764) | [リーチ麻雀ライト] 親の最初の手牌が15枚になり、打牌後に手番が飛ぶ | レビューの再現条件を基に該当経路を修正。 |
| [#765](https://github.com/yutokure/yu-roguelike/issues/765) | [連珠] HARDで中央に初手を置くとAI思考中に画面が約17秒止まる | 勝ち・阻止候補を保持し、探索の範囲を絞る。同条件のHARD初手は約15秒台→12–32ms。 |
| [#786](https://github.com/yutokure/yu-roguelike/issues/786) | [カードバトル] ターン終了の連打でAIのターンとカード補充が重複する | レビューの再現条件を基に該当経路を修正。 |
| [#788](https://github.com/yutokure/yu-roguelike/issues/788) | [バックギャモン] バーに駒が残り、残りの出目で復帰できないと進行不能になる | レビューの再現条件を基に該当経路を修正。 |
| [#804](https://github.com/yutokure/yu-roguelike/issues/804) | [シャンチー] 炮の王手を無視でき、將を失っても対局が続く | レビューの再現条件を基に該当経路を修正。 |
| [#805](https://github.com/yutokure/yu-roguelike/issues/805) | [チェッカー・将棋] 幅360pxの盤面で自分の駒をクリックしても動かせない | レビューの再現条件を基に該当経路を修正。 |
| [#806](https://github.com/yutokure/yu-roguelike/issues/806) | [オセロ・最弱オセロ] 勝利後に一時停止・再開すると勝利EXPが重複する | レビューの再現条件を基に該当経路を修正。 |
| [#807](https://github.com/yutokure/yu-roguelike/issues/807) | [拡張オセロ] 対局中の自分の色変更で、双方とも着手できなくなる | レビューの再現条件を基に該当経路を修正。 |
| [#808](https://github.com/yutokure/yu-roguelike/issues/808) | [囲碁] 初手直後に終了してもAIが着手しEXPが入り、途中盤面がベスト記録になる | レビューの再現条件を基に該当経路を修正。 |
| [#809](https://github.com/yutokure/yu-roguelike/issues/809) | [マンカラ] 相手側の灰色の穴を押すと自分側の同番号の石が動く | レビューの再現条件を基に該当経路を修正。 |

## パズル・アクション

| Issue | 対象 | 判定・変更 |
|---|---|---|
| [#748](https://github.com/yutokure/yu-roguelike/issues/748) | 2048で一時停止から再開すると矢印入力が復帰しない | レビューの再現条件を基に該当経路を修正。 |
| [#753](https://github.com/yutokure/yu-roguelike/issues/753) | サンドボックスすごろくの「終了」で盤面が閉じず、通算プレイが増えない | 既存修正確認。分岐待ちで終了、盤面が消え通算が1増加。 |
| [#755](https://github.com/yutokure/yu-roguelike/issues/755) | MiniExpの一時停止から再開すると落下式2048とトリオミノコラムスが進まない | レビューの再現条件を基に該当経路を修正。 |
| [#761](https://github.com/yutokure/yu-roguelike/issues/761) | [ボンバーマン] 開始位置が壁に食い込み、方向キーで一歩も動けない | レビューの再現条件を基に該当経路を修正。 |
| [#763](https://github.com/yutokure/yu-roguelike/issues/763) | [スリザーリンク] 盤面生成がメインスレッドを数秒以上止める場合がある | 探索予算と代替盤。既報のNORMAL/HARD条件で、再生成を約5.1/4.0msと観測。 |
| [#769](https://github.com/yutokure/yu-roguelike/issues/769) | [Aurora Circuit] AIの周回が数えられず、プレイヤーはラインの往復で周回できる | レビューの再現条件を基に該当経路を修正。 |
| [#770](https://github.com/yutokure/yu-roguelike/issues/770) | [テトリス風] 積み上げてもゲームオーバーにならず、画面外で落下・加点が続く | レビューの再現条件を基に該当経路を修正。 |
| [#771](https://github.com/yutokure/yu-roguelike/issues/771) | [ぷよぷよ風] 出現列が一杯でもゲームオーバーにならず、落下操作が続く | レビューの再現条件を基に該当経路を修正。 |
| [#778](https://github.com/yutokure/yu-roguelike/issues/778) | [JSテスター] ベンチマークを開始してすぐ終了しても処理と加点が走る | レビューの再現条件を基に該当経路を修正。 |
| [#779](https://github.com/yutokure/yu-roguelike/issues/779) | [フロア降りサバイバル] ゲームオーバー後に一時停止→再開すると得点とEXPが増え続ける | レビューの再現条件を基に該当経路を修正。 |
| [#781](https://github.com/yutokure/yu-roguelike/issues/781) | [ルービック・キューブ] 左面回転で角の配色が壊れ、実物では不可能な状態になる | レビューの再現条件を基に該当経路を修正。 |
| [#782](https://github.com/yutokure/yu-roguelike/issues/782) | [ナンプレ] 正しい別解をミス扱いし、クリア後に「新しい盤面」が反応しない | レビューの再現条件を基に該当経路を修正。 |
| [#783](https://github.com/yutokure/yu-roguelike/issues/783) | [ドクターマリオ風] 瓶の入口が詰まってもゲームオーバーにならない | レビューの再現条件を基に該当経路を修正。 |
| [#787](https://github.com/yutokure/yu-roguelike/issues/787) | [四川省パズル] ペア判定の待ち時間中に次の牌を押すと、無関係な牌が消える | レビューの再現条件を基に該当経路を修正。 |
| [#792](https://github.com/yutokure/yu-roguelike/issues/792) | [XPピンボール] 玉が発射側の右下に閉じ込められ、上部へ届かないままEXPが入り続ける | レビューの再現条件を基に該当経路を修正。 |
| [#794](https://github.com/yutokure/yu-roguelike/issues/794) | [川渡り] 一時停止中にカエルが進み、ゴール報酬を受け取れる | レビューの再現条件を基に該当経路を修正。 |
| [#795](https://github.com/yutokure/yu-roguelike/issues/795) | [Aurora Circuit・ジュエルループ] 一時停止後に再開してもゲームが進まなくなる | レビューの再現条件を基に該当経路を修正。 |
| [#796](https://github.com/yutokure/yu-roguelike/issues/796) | [的あて（エイム）] タイムアップ後も残った的を当てるとスコアとEXPが増える | レビューの再現条件を基に該当経路を修正。 |
| [#797](https://github.com/yutokure/yu-roguelike/issues/797) | [フラッピーバード風] 開幕にパイプが重なり、通り抜けられない組合せが出る | レビューの再現条件を基に該当経路を修正。 |
| [#798](https://github.com/yutokure/yu-roguelike/issues/798) | [ハイウェイチェイサー] セクションに到達不能・追い越し未計上・終了ボーナスが再開で二重になる | レビューの再現条件を基に該当経路を修正。 |
| [#810](https://github.com/yutokure/yu-roguelike/issues/810) | [サンドボックスすごろく] ゴール後の移動できない手でもゴール報酬を受け取り直す | レビューの再現条件を基に該当経路を修正。 |
| [#811](https://github.com/yutokure/yu-roguelike/issues/811) | [トリオミノコラムス] 2PのR回転で対戦が終了し、CPU戦では敗北時に勝利EXPが入る | レビューの再現条件を基に該当経路を修正。 |
| [#812](https://github.com/yutokure/yu-roguelike/issues/812) | [スイカスタック] 同種の果実が接触しても、位置によって合体しない | レビューの再現条件を基に該当経路を修正。 |
| [#816](https://github.com/yutokure/yu-roguelike/issues/816) | [ナンバーリンク] 別色の未接続数字を経路が横切り、その数字から描き始められなくなる | レビューの再現条件を基に該当経路を修正。 |
| [#817](https://github.com/yutokure/yu-roguelike/issues/817) | [マインスイーパー] 地雷で負けた盤面がクリアより高いベストスコアになる | レビューの再現条件を基に該当経路を修正。 |
| [#818](https://github.com/yutokure/yu-roguelike/issues/818) | [セイムゲーム・マッチ3] 消去アニメ中の連打で処理・加点が重複し、終了後にも加点が残る | レビューの再現条件を基に該当経路を修正。 |

## 計算・制作・メディア・その他

| Issue | 対象 | 判定・変更 |
|---|---|---|
| [#750](https://github.com/yutokure/yu-roguelike/issues/750) | 表計算エクセラーのXLSXエクスポートが空のブックでもスタック上限エラーになる | レビューの再現条件を基に該当経路を修正。 |
| [#751](https://github.com/yutokure/yu-roguelike/issues/751) | 電気回路シミュレータの表示スコアが本編EXPへ反映されない | レビューの再現条件を基に該当経路を修正。 |
| [#756](https://github.com/yutokure/yu-roguelike/issues/756) | ブロックコードラボの「実行」で variables is not defined | レビューの再現条件を基に該当経路を修正。 |
| [#766](https://github.com/yutokure/yu-roguelike/issues/766) | [ペイント] 描いた直後に終了すると最後の線が保存されない | レビューの再現条件を基に該当経路を修正。 |
| [#767](https://github.com/yutokure/yu-roguelike/issues/767) | [ダイアグラムメーカー] ラベル編集中のDeleteで図形が消える | レビューの再現条件を基に該当経路を修正。 |
| [#768](https://github.com/yutokure/yu-roguelike/issues/768) | [ボウリング対決] CPUがスペアを取れない1投目の後、対戦が止まる | レビューの再現条件を基に該当経路を修正。 |
| [#772](https://github.com/yutokure/yu-roguelike/issues/772) | [インペリアル・レルム] 終了後も描画とキーハンドラーが残り、起動のたびに増える | レビューの再現条件を基に該当経路を修正。 |
| [#773](https://github.com/yutokure/yu-roguelike/issues/773) | [トランプセレクション] 神経衰弱の終了後にEXP獲得とセーブが発生する | レビューの再現条件を基に該当経路を修正。 |
| [#775](https://github.com/yutokure/yu-roguelike/issues/775) | [表計算エクセラー] 一時停止から再開するたびに4,800セルが増え、起動EXPも再付与される | レビューの再現条件を基に該当経路を修正。 |
| [#776](https://github.com/yutokure/yu-roguelike/issues/776) | [ミュージックプレイヤー] 一時停止・再開後、曲の完了処理とEXPが重複する | レビューの再現条件を基に該当経路を修正。 |
| [#777](https://github.com/yutokure/yu-roguelike/issues/777) | [動画プレイヤー] 一時停止から再開するとローカル動画が外れて再生を続けられない | レビューの再現条件を基に該当経路を修正。 |
| [#784](https://github.com/yutokure/yu-roguelike/issues/784) | [電気回路シミュレータ] 電源が供給0Wと表示され、電圧計を足すだけで消費電力が増える | レビューの再現条件を基に該当経路を修正。 |
| [#789](https://github.com/yutokure/yu-roguelike/issues/789) | [電子楽器スタジオ] 画面鍵盤は鳴るが、物理キーボードでは音が出ない | レビューの再現条件を基に該当経路を修正。 |
| [#790](https://github.com/yutokure/yu-roguelike/issues/790) | [ギャンブルホール] 一時停止するとスロットの賭けEXPだけ消費され配当が消える | レビューの再現条件を基に該当経路を修正。 |
| [#793](https://github.com/yutokure/yu-roguelike/issues/793) | [数学ラボ] 1/xのグラフが不連続なx=0を線でつなぐ | 欠損・不連続でグラフの描画パスを分割。1/xの左右の枝を接続しない。 |
| [#799](https://github.com/yutokure/yu-roguelike/issues/799) | [タイマー] 分を0にしてから秒を入力すると、分が5に戻る | レビューの再現条件を基に該当経路を修正。 |
| [#800](https://github.com/yutokure/yu-roguelike/issues/800) | [計算コンボ] 正解直後に一時停止・再開すると、次の問題と回答途中の入力が消える | レビューの再現条件を基に該当経路を修正。 |
| [#801](https://github.com/yutokure/yu-roguelike/issues/801) | [ログインボーナス] 日付をまたいで開いたままだと「本日」から昨日分を受け取る | レビューの再現条件を基に該当経路を修正。 |
| [#802](https://github.com/yutokure/yu-roguelike/issues/802) | [タイピングチャレンジ] 無入力でも精度100%扱いで、時間切れに60EXPを受け取る | レビューの再現条件を基に該当経路を修正。 |
| [#803](https://github.com/yutokure/yu-roguelike/issues/803) | [暗記スタジオ] ノート編集欄が終了で残り、再起動後に保存した内容が空で上書きされる | レビューの再現条件を基に該当経路を修正。 |
| [#813](https://github.com/yutokure/yu-roguelike/issues/813) | [ランダムツール] ルーレットの当たりと針がずれ、終了した抽選でも加点される | レビューの再現条件を基に該当経路を修正。 |
| [#814](https://github.com/yutokure/yu-roguelike/issues/814) | [メモ帳] 内側の×で閉じると、空のまま「開始」が押せない | レビューの再現条件を基に該当経路を修正。 |
| [#815](https://github.com/yutokure/yu-roguelike/issues/815) | [論理回路シミュレータ] 長い直列回路の出力が古いまま・数値欄のBackspaceで部品が消える | レビューの再現条件を基に該当経路を修正。 |
| [#819](https://github.com/yutokure/yu-roguelike/issues/819) | [ランダムツール] パスワード生成を用途に見合う乱数と非保存にする | レビューの再現条件を基に該当経路を修正。 |

## 索引

| Issue | 対象 | 判定・変更 |
|---|---|---|
| [#820](https://github.com/yutokure/yu-roguelike/issues/820) | [MiniExp] 114本の個別レビュー索引と、横断で直す残件 | 索引。確認できた横断項目に対応。下記の仕様判断・網羅未達は保留を明記。 |

## ToDoリストの追加レビュー対応

- 結果画面は設定値ではなく、ホストが実際に反映したXP・SP・アイテム・オーブの増減を表示。在庫を超える没収は0を下限にして、適用できなかった分を案内します。
- 長い未改行の名前・メモでも一覧の操作が画面外へ流れないよう修正。結果ダイアログは画面内に収め、長い内容だけスクロール。TabとEscape、閉じた後のフォーカスも検証しました。
- 明示名は言語を切り替えても保持し、空欄の自動名と分けます。「達成」と「完了」、失敗時の無報酬、正負の追加報酬、保存済み項目の再編集を画面と説明で整合させました。
- Chromiumの360×800、390×844、800×360、1366×768で実入口から検証。実機の支援技術・全ブラウザについては未検証です。
