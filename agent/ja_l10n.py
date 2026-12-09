"""Japanese localization & Japanese/Global game recognition helpers for MaaPetit agent.

Kept as an independent module so upstream updates merge cleanly with minimal edits.
"""
from __future__ import annotations

import re
from typing import Iterable


# Simplified Chinese in-game OCR keywords -> Japanese game UI equivalents.
# Both Chinese and Japanese remain active so CN and JP/Global clients both work.
OCR_ZH_TO_JA: dict[str, tuple[str, ...]] = {
    # Mail / Phone / Settings
    "飞件箱": ("メール", "メールボックス"),
    "日常飞件": ("デイリーメール", "日常メール"),
    "系统飞件": ("システムメール", "運営メール"),
    "领取全部": ("一括受取", "すべて受け取る", "すべて受取", "全て受け取る"),
    "删除已读": ("既読削除", "既読を削除", "既読メール削除"),
    "设置": ("設定",),
    "账号": ("アカウント",),
    "前往兑换": ("交換へ", "交換する", "コード交換"),
    "兑换码": ("交換コード", "シリアルコード"),
    "兑换": ("交換",),
    "粘贴": ("貼り付け", "ペースト"),
    "确认": ("確認", "決定", "OK"),
    "确定": ("確認", "決定", "OK"),
    "取消": ("キャンセル",),
    # Event Center
    "活动中心": ("イベントセンター", "イベント"),
    "树下七日七盏茶": ("七日", "7日間", "ログイン"),
    "签到": ("サインイン", "ログイン", "チェックイン"),
    "领取": ("受取", "受け取る", "獲得"),
    "已领取": ("受取済み", "受け取り済み"),
    # Loomi Footprints
    "足迹手册": ("足跡手帳", "足跡"),
    "络米足迹": ("ロミの足跡", "足跡"),
    "常驻": ("常設", "通常"),
    "每日": ("デイリー", "毎日"),
    # Encyclopedia
    "万象收藏": ("万象図鑑", "図鑑", "コレクション"),
    "植物": ("植物",),
    "杂物": ("雑貨", "アイテム"),
    "家具": ("家具",),
    "服饰": ("衣装", "コーデ", "服飾"),
    "生物": ("生物", "生き物"),
    "菜肴": ("料理",),
    "当前收藏值": ("現在の収集値", "収集値", "コレクション値"),
    # Galactic Bazaar / Navigation
    "街市导览": ("バザールガイド", "市場ガイド"),
    "每日交游": ("デイリー交流", "毎日交流"),
    "星空街市": ("銀河バザール", "星空バザール"),
    "艾莎莎尼": ("エルササニ",),
    "追踪": ("追跡", "ガイド"),
    "取消追踪": ("追跡解除", "追跡を解除"),
    "前往": ("移動", "向かう"),
    # Cooking & Stamina
    "开始烹饪": ("料理開始", "調理開始", "料理する"),
    "探索菜肴": ("レシピ探索", "料理探索"),
    "获得物品": ("アイテム獲得", "獲得アイテム"),
    "点击屏幕继续": ("画面をクリックして続行", "クリックして続行", "タップして続行"),
    "没有力气": ("スタミナ不足", "スタミナが足りません", "体力がありません"),
    # Pickup / Exploration
    "拾取": ("拾う", "採取"),
    "采摘": ("収穫", "摘む"),
    "拾取雪球": ("雪玉を拾う", "雪玉"),
    # Rhythm Challenge
    "记住当前动作": ("動きを覚えよう", "ポーズを覚えよう", "お手本"),
    "一起跳": ("一緒に踊ろう", "一緒にジャンプ", "みんなで"),
    # Fishing / Bag
    "背包已满": ("バッグがいっぱい", "バッグの空きがありません", "所持上限"),
}

PICKUP_ZH_TO_JA: dict[str, tuple[str, ...]] = {
    "拾取": ("拾う", "採取"),
    "采摘": ("収穫", "摘む"),
    "拾取雪球": ("雪玉を拾う", "雪玉"),
}

JA_OVEREAT_CANCEL_KEYWORDS: tuple[str, ...] = (
    "キャンセル",
    "やめる",
    "いいえ",
)

JA_OVEREAT_CONTINUE_KEYWORDS: tuple[str, ...] = (
    "このまま食べる",
    "食べる",
    "使用を続ける",
    "続行",
)

JA_OVEREAT_CONFIRM_KEYWORDS: tuple[str, ...] = (
    "お腹がいっぱい",
    "満腹",
    "空腹ではありません",
    "スタミナが満タン",
    "スタミナは十分",
    "回復しません",
    "無駄になります",
    "このまま食べますか",
    "食べますか",
    "このまま食べる",
)

JA_DIALOGUE_CHOICE_BLACKLIST: tuple[str, ...] = (
    # お隣さん日常メニュー
    "おしゃべり",
    "話をする",
    "雑談",
    "プレゼント",
    "贈り物",
    "ギフト",
    "着替え",
    "コーデ",
    "引っ越し",
    "移住",
    "招待",
    "一緒に散歩",
    "一緒に行く",
    "記念撮影",
    "写真を撮る",
    # 機能 NPC・ショップ・移動メニュー
    "星海旅行",
    "星海航海",
    "銀河バザール",
    "バザールへ",
    "惑星に戻る",
    "ショップ",
    "お店",
    "購入",
    "買う",
    "売却",
    "売る",
    "相場",
    "石割り",
    "拡張",
    "リフォーム",
    "交換",
    # 会話終了・食事確認
    "何でもない",
    "また今度",
    "またね",
    "さようなら",
    "やめておく",
    "このまま食べる",
)

# Ordered phrase replacements for translating Simplified Chinese agent logs into Japanese.
_LOG_REPLACEMENTS: tuple[tuple[str, str], ...] = (
    ("《星布谷地》", "『プチプラネット』"),
    ("星布谷地", "プチプラネット"),
    ("星空街市", "銀河バザール"),
    ("艾莎莎尼", "エルササニ"),
    ("络米足迹", "ロミの足跡"),
    ("足迹手册", "足跡手帳"),
    ("万象收藏", "万象図鑑"),
    ("活动中心", "イベントセンター"),
    ("飞件箱", "メールボックス"),
    ("日常飞件", "デイリーメール"),
    ("系统飞件", "システムメール"),
    ("格连菜市", "グレンの市場"),
    ("阿莱舞台", "アライステージ"),
    ("任务已停止。", "タスクを停止しました。"),
    ("任务已停止", "タスクを停止しました"),
    ("关闭游戏仅支持 Windows 端。", "ゲーム終了は Windows のみ対応しています。"),
    ("无法读取当前连接的游戏窗口信息：", "接続中のゲームウィンドウ情報を取得できません："),
    ("未找到已连接的 Windows 游戏窗口，跳过关闭。", "接続中の Windows ゲームウィンドウが見つからないため、終了をスキップしました。"),
    ("窗口已关闭。", "ウィンドウを閉じました。"),
    ("窗口已关闭", "ウィンドウを閉じました"),
    ("启动初始化超时", "起動初期化がタイムアウトしました"),
    ("本轮停止。", "今回の実行を停止します。"),
    ("未检测到游戏窗口", "ゲームウィンドウが検出されません"),
    ("正在启动", "起動中"),
    ("启动完成", "起動完了"),
    ("开始执行", "実行を開始しました"),
    ("执行完成", "実行が完了しました"),
    ("领取全部", "一括受取"),
    ("删除已读", "既読削除"),
    ("领取完成", "受取完了"),
    ("无可领取奖励", "受取可能な報酬はありません"),
    ("未发现可领奖励", "受取可能な報酬が見つかりませんでした"),
    ("背包已满", "バッグがいっぱいです"),
    ("饥饿值为 0", "スタミナが 0 です"),
    ("自动吃食物", "自動で食事します"),
    ("未配置快捷食物", "クイックスロットに料理が設定されていません"),
    ("食物耗尽", "料理が切れました"),
    ("安全停机", "安全に停止します"),
    ("抛竿", "キャスト"),
    ("咬钩", "ヒット"),
    ("收线", "巻き上げ"),
    ("断线", "糸切れ"),
    ("掉头", "折り返し"),
    ("巡逻", "巡回"),
    ("鱼影", "魚影"),
    ("金边", "金枠"),
    ("开始烹饪", "料理開始"),
    ("高品质食材", "高品質食材"),
    ("失败现场：", "エラー記録："),
    ("失败现场保存未完成：", "エラー記録の保存に失敗しました："),
    ("跳过", "スキップ"),
    ("超时", "タイムアウト"),
    ("成功", "成功"),
    ("失败", "失敗"),
    ("完成", "完了"),
    ("暂停", "一時停止"),
    ("恢复", "再開"),
    ("停止", "停止"),
)

_CJK_RE = re.compile(r"[\u4e00-\u9fff]")


def expand_ocr_patterns(patterns: Iterable[str]) -> list[str]:
    """Expand Chinese UI OCR keywords to also match Japanese equivalents."""
    expanded: list[str] = []
    seen: set[str] = set()
    for pat in patterns:
        if pat not in seen:
            seen.add(pat)
            expanded.append(pat)
        for ja_pat in OCR_ZH_TO_JA.get(pat, ()):
            if ja_pat not in seen:
                seen.add(ja_pat)
                expanded.append(ja_pat)
    return expanded


def expand_pickup_exact_labels(labels: Iterable[str]) -> tuple[str, ...]:
    """Expand exact pickup labels so Japanese game UI prompts match alongside Chinese."""
    out: list[str] = []
    seen: set[str] = set()
    for label in labels:
        if label not in seen:
            seen.add(label)
            out.append(label)
        for ja_label in PICKUP_ZH_TO_JA.get(label, ()):
            if ja_label not in seen:
                seen.add(ja_label)
                out.append(ja_label)
    return tuple(out)


def translate_log(text: str | None) -> str | None:
    """Translate known Simplified Chinese agent log phrases to Japanese."""
    if not text or not isinstance(text, str):
        return text
    if not _CJK_RE.search(text):
        return text
    out = text
    for zh, ja in _LOG_REPLACEMENTS:
        if zh in out:
            out = out.replace(zh, ja)
    return out
