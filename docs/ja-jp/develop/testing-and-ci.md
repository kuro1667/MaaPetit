# テストと CI 検証

[開発者ガイド一覧](README.md) · [English](../../en-us/develop/testing-and-ci.md) · [简体中文](../../zh-cn/develop/testing-and-ci.md)

## CI で自動実行される 4 つのチェック

GitHub Actions（`.github/workflows/ci.yml`）では push／PR ごとに以下が検証されます。

1. **Preflight & Manifest Checks**
   - `build/resource-models.lock.json` の ONNX／OCR モデル SHA-256 ハッシュ検証
   - ソースマニフェスト整合性チェック
2. **Python & Manifest Checks**
   - `tests/` 配下の全 Python 単体テスト（400 件以上）
   - `tests/test_i18n_integrity.py`：`interface.json` の参照キー、`resource/i18n/{zh_cn,en_us,ja_jp}.json`、および `client/src/i18n/locales/*.ts`（5 言語）の完全キー一致チェック
   - `tests/test_docs_and_mcp.py`：ドキュメント内リンク・アンカー整合性と MCP サーバー検証
   - `tests/test_cooking_vision.py` / `tests/test_eat_and_popups.py`：テンプレート画像寸法・認識しきい値テスト
3. **Client Typecheck & Build**
   - `pnpm typecheck`（TypeScript 型チェック）およびフロントエンドビルド
4. **Rust Check & Unit Tests**
   - `cargo check` および Rust 側単体テスト

## 日本語化ファイル編集時の注意点

- **テンプレート画像の寸法**：一部単体テスト（`food_no_stamina.png` の `66×24`、`cook_reward_continue.png` の `102×21`、`cook_skip_esc.png` の `38×20` 等）はピクセル寸法を前提にしているため、日本語画像へ差し替える際は元のサイズに合わせて切り出してください。
- **ロケールキーの同期**：`client/src/i18n/locales/ja-JP.ts` へ新しいキーを追加する場合は、`zh-CN.ts` / `zh-TW.ts` / `en-US.ts` / `ko-KR.ts` の全 5 ファイルへ同じキーを追加しないと `test_i18n_integrity.py` が失敗します。
- **モデルハッシュ**：`resource/model/ocr/` などのモデルファイルは `build/resource-models.lock.json` でハッシュ固定されているため、原則そのまま使用してください。
