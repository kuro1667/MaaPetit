# 開発者ガイド（日本語）

[日本語ドキュメント案内](../README.md) · [English](../../en-us/develop/README.md) · [简体中文](../../zh-cn/develop/README.md)

MaaPetit の内部構造・ビルド手順・テストおよび CI 検証・日本語フォークの保守方法についてまとめた開発者向けドキュメントです。

## 目次

- [アーキテクチャ](architecture.md)  
  Tauri + React クライアント、Python Agent、MaaFramework、ローカル ONNX／OCR モデル、および日本語化オーバーレイの構成。
- [ビルド＆パッケージ手順](build.md)  
  ローカルビルド、GitHub Actions での Windows x64 ビルド、およびビルド済みリリースへの日本語オーバーレイ反映手順。
- [テストと CI 検証](testing-and-ci.md)  
  Python 単体テスト、`test_i18n_integrity.py`（多言語キー整合性）、ドキュメント検証、クライアント型チェック＆Rust チェック。

## プロトコル・詳細仕様（英語版／中国語版）

- [インターフェーススキーマ（interface.json）](../../en-us/protocol/interface-schema.md) · [简体中文](../../zh-cn/protocol/interface-schema.md)
- [パイプラインスキーマ](../../en-us/protocol/pipeline-schema.md) · [简体中文](../../zh-cn/protocol/pipeline-schema.md)
- [MCP プロトコル仕様](../../en-us/protocol/mcp-protocol.md) · [简体中文](../../zh-cn/protocol/mcp-protocol.md)
- [カスタム Agent 開発](../../en-us/develop/custom-agent.md) · [简体中文](../../zh-cn/develop/custom-agent.md)
- [コントリビューションガイド](../../en-us/develop/contributing.md) · [简体中文](../../zh-cn/develop/contributing.md)
