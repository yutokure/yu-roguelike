# GameEngine への状態移管メモ

## 対象となるグローバル状態（main.js）

現在グローバルに保持されているゲーム進行・選択系の状態を `GameEngine` に集約する。

- `gameOverSequence`（ゲームオーバー演出状態）
- `currentRunContext`（ダンジョン走行中の計測データ）
- `difficulty`（難易度選択）
- `selectedWorld`（ワールド選択）
- `selectedDungeonBase`（ダンジョン選択）

補足候補（今後の拡張で同様に集約可能）
- `currentMode`（モード切替）
- `dungeonLevel`（現在階層）
- 選択画面の UI 状態（`selectionFooterCollapsed` など）

## GameEngine 側の移管方針

- 上記の状態は `GameEngine` のプロパティとして保持する。
- 既存の関数群は段階的に `GameEngine` のメソッドへ移動し、まずは薄いラッパーで移行する。
- 既存の呼び出し側は `engine.beginDungeonRunContext()` のように `engine` 経由に置き換え、依存を明示化する。

## 進行系 API の移管（段階的）

以下は当面「薄いラッパー」で `GameEngine` へ移行し、後段でロジック本体を `GameEngine` に移す。

- `beginDungeonRunContext(meta)` → `engine.beginDungeonRunContext(meta)`
- `resetDungeonRunContext()` → `engine.resetDungeonRunContext()`
- `trackRunEvent(type, payload)` → `engine.trackRunEvent(type, payload)`

`GameEngine` が内部で `currentRunContext` を保持し、呼び出し側の依存を切り替える。

## 探索結果の記録と UI

被ダメージと回復アイテム使用の記録は、ゲーム側の既存のイベント記録入口に集める。GameEngine は探索中の集計を持ち、結果画面には終了時点の集計を渡す。現在の画面には独立したイベント購読が不要なため、汎用のイベントバスは設けない。

## 移行のチェックポイント

- 既存の UI 更新ロジックは `engine` のプロパティ参照へ統一。
- `GameEngine` の初期値が既存のデフォルトと一致することを確認。
- 既存の保存/復元やサンドボックススナップショットが `engine` と整合することを確認。
