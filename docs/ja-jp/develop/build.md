# ビルド＆パッケージ手順

[開発者ガイド一覧](README.md) · [English](../../en-us/develop/build.md) · [简体中文](../../zh-cn/develop/build.md)

## 1. GitHub Actions でビルドする（推奨）

ローカルに Rust / MSVC / Node.js 環境がなくても、GitHub リポジトリへ push するだけで Windows x64 パッケージを自動ビルドできます。

1. 変更をコミットして `main` ブランチへ push します。
2. GitHub の **Actions** タブで CI（Python・TypeScript・Rust チェック）がすべて緑になることを確認します。
3. 必要に応じて **Build / Release** ワークフローを実行し、完了後の **Artifacts** から `MaaPetit-v*-win-x86_64.zip` またはインストーラーを取得します。

> **既存タグの注意**: `publish_release.py` は既存タグ（例: `v0.2.4`）が別コミットを指している場合、安全のため上書きを拒否します。タグを作り直す場合は `git push origin :refs/tags/vX.Y.Z` でリモートタグを削除してから再実行してください。

## 2. ビルド済みリリースへランタイム変更だけ即反映する

`agent/` や `resource/`（ログ翻訳・OCR キーワード・テンプレート画像）のみの変更であれば、クライアントの再ビルドは不要です。別管理のオーバーレイパッケージ（`MaaPetit-ja-overlay`）から直接適用できます。

```powershell
powershell -ExecutionPolicy Bypass -File "f:\code\MaaPetit-ja-overlay\apply-to-release.ps1" -ReleaseDir "<展開済みMaaPetitフォルダ>"
```

ソース側で変更を行った後は、以下でオーバーレイパッケージを最新化します：

```powershell
powershell -ExecutionPolicy Bypass -File "f:\code\MaaPetit-ja-overlay\export-overlay.ps1" -RepoDir "f:\code\MaaPetit" -BaseRef "v0.2.4"
```

## 3. ローカルでフルビルドする場合の要件

- **Windows 10/11 (x64)**
- **Node.js 20+** および **pnpm**
- **Rust（stable-x86_64-pc-windows-msvc）** ＋ Visual Studio C++ Build Tools
- **Python 3.12**（エージェント検証・パッケージスクリプト用）

詳細なコマンドや Linux 向けビルド手順は [英語版ビルドガイド](../../en-us/develop/build.md) を参照してください。
