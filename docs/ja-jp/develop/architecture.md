# アーキテクチャ概要

[開発者ガイド一覧](README.md) · [English](../../en-us/develop/architecture.md) · [简体中文](../../zh-cn/develop/architecture.md)

## 全体構成

MaaPetit は **デスクトップ UI（Tauri + React）** と **自動化エンジン（Python Agent + MaaFramework）** の 2 層で構成されています。

```text
client/                    # Tauri (Rust) + React + TypeScript デスクトップクライアント
  src/                     # フロントエンド UI・i18n・3大ワークベンチ・統計パネル
  src-tauri/               # Rust バックエンド・MaaFramework 連携・WGC HDR・トレイ・Web UI
agent/                     # Python 自動化エージェント（MaaFramework CustomAction / Vision）
  action/                  # 単発タスク（自動釣り・自動料理・デイリー受取・起動/終了）
  daily/                   # 共通ランタイム・常駐アシスト（exploration.py）
  ja_l10n.py               # 日本語 OCR キーワード拡張・エージェントログ日本語化モジュール
resource/                  # タスク定義・画像テンプレート・OCR/ONNX モデル・多言語リソース
  i18n/                    # タスク／オプション翻訳（zh_cn.json / en_us.json / ja_jp.json）
  image/                   # OpenCV テンプレート画像（exploration / fishing / rhythm / ui 等）
  model/                   # ローカル推論モデル（PP-OCRv6 small / 海岸・魚影 ONNX）
interface.json             # タスク一覧・オプション定義・ウィンドウ認識正規表現・エージェント設定
ai/                        # ローカル stdio MCP サーバー（mcp_server.py）
```

## 日本語化フォークのモジュール設計

本家アップデート（`upstream`）を取り込む際のマージ衝突を最小限に抑えるため、日本語化コードは独立モジュールへ分離しています。

| レイヤー | 主なファイル | 役割 |
| --- | --- | --- |
| タスク・オプション定義 | `interface.json`, `resource/i18n/ja_jp.json` | タスク名・説明・オプション（296キー）および日本語ウィンドウ名認識 |
| クライアント UI | `client/src/i18n/locales/ja-JP.ts`, `app_config.rs`, `appStore.ts` | 初回起動時の既定言語 `ja-JP`、テレメトリ既定 OFF、UI 翻訳 |
| 3 大ワークベンチ | `cuisineRecipesJa.ts`, `cropPlantingJa.ts`, `flowerHybridJa.ts` | 料理・作物・花交配ワークベンチの独立日本語辞書 |
| 統計・日報 UI | `FishingReportPanel.tsx`, `TaskStatsPage.tsx`, `fishRarity.ts` | 実行統計・釣果日報の日本語表示 |
| ゲーム認識・ログ翻訳 | `agent/ja_l10n.py` | 日中併記 OCR キーワード拡張、エージェントログの日本語変換 |
| テンプレート画像 | `resource/image/exploration/*.png` | 日本語ゲーム画面向けの OpenCV テンプレート画像 |
| OCR モデル | `resource/model/ocr/`（`PP-OCRv6 small`） | 漢字 15,565 字・ひらがな 86 字・カタカナ 94 字を収録した多言語モデル |
