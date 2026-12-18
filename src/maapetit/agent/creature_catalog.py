"""Unified creature catalog (fish / shore / insect) for 《星布谷地》(Petit Planet).

Registration-free module safe to import from vision helpers, harvest stats, and
resident assist (`daily/exploration.py`).

Primary Simplified Chinese species names and rarity tiers are loaded from
`resource/data/material_prices.json` (the shared single source of truth for
aquatic / coastal / terrestrial creatures) and combined with `fish_rarity.py`
plus Traditional Chinese and English aliases derived from the creature handbook.
"""
from __future__ import annotations

from collections.abc import Collection
from dataclasses import dataclass
from pathlib import Path
import re
from typing import Literal

from maapetit.agent.file_io import read_json
from maapetit.agent.fish_rarity import (
    ALL_KNOWN_FISH_NAMES,
    CHINESE_FISH_ALIASES,
    ENGLISH_FISH_ALIASES,
    RARE_TIERS,
    normalize_english_ocr_text,
    normalize_fish_lookup_name,
    resolve_fish_rarity,
    resolve_truncated_fish_name,
)
from maapetit.paths import app_root

CreatureKind = Literal["fish", "shore", "insect"]
HarvestKind = Literal["shore", "insect"]

ALL_CREATURE_KINDS: tuple[CreatureKind, ...] = ("fish", "shore", "insect")
HARVEST_KINDS: tuple[HarvestKind, ...] = ("shore", "insect")

_MATERIAL_CATEGORY_TO_KIND: dict[str, CreatureKind] = {
    "aquatic": "fish",
    "coastal": "shore",
    "terrestrial": "insect",
}

_QUALITY_TO_RARITY: dict[int, str] = {
    3: "gold",
    2: "purple",
    1: "normal",
    0: "normal",
}

_CJK_RE = re.compile(r"[\u3040-\u30ff\u31f0-\u31ff\u30fc\u4e00-\u9fff]")

# Traditional Chinese in-game names for shore (coastal) and insect (terrestrial)
# creatures mapped to canonical Simplified Chinese ledger keys.
TRAD_SHORE_INSECT_ALIASES: dict[str, str] = {
    "九孔": "盘鲍",
    "兩點赤鋸鍬": "两点赤锯锹",
    "六腕輻射海星": "六腕辐射海星",
    "十三齒琴蝦蛄": "十三齿琴虾蛄",
    "升天鳳蝶": "升天剑凤蝶",
    "嘉翠蛺蝶": "嘉翠蛱蝶",
    "大王具足蟲": "大王具足虫",
    "大王花金龜": "大王花金龟",
    "大黑鰓金龜": "大黑鳃金龟",
    "天使紅蝦": "天使红虾",
    "天藍細蟌": "天蓝豆娘",
    "太陽海星": "太阳海星",
    "夾竹桃天蛾": "夹竹桃天蛾",
    "女神鳥尾蛤": "女神鸟尾蛤",
    "奶嘴海葵": "掌头海葵",
    "姬藍星天牛": "姬蓝星天牛",
    "密毛龍蝦": "密毛龙虾",
    "寬緣窗螢": "宽缘窗萤",
    "寶綠灰蝶": "宝绿灰蝶",
    "小丑鼠婦": "小丑鼠妇",
    "小豆長喙天蛾": "蜂鸟鹰蛾",
    "幽靈蛾": "幽灵蛾",
    "弧麗金龜": "弧丽金龟",
    "彩艷吉丁蟲": "彩艳吉丁虫",
    "彩虹吉丁蟲": "帝王彩吉丁",
    "彩虹螳螂蝦": "彩虹螳螂虾",
    "扁長細螯寄居蟹": "扁趾寄居蟹",
    "擁劍梭子蟹": "拥剑梭子蟹",
    "擬海螯蝦": "拟海螯虾",
    "收穫蟻": "收获蚁",
    "放屁蟲": "气步甲",
    "斑蘑海膽": "斑蘑海胆",
    "斑馬蝦蛄": "斑马螳螂虾",
    "斷溝龍蝦": "断沟龙虾",
    "日落蛾": "太阳蛾",
    "普通黃道蟹": "普通黄道蟹",
    "暴風雪豹紋守宮": "暴风雪豹纹守宫",
    "曙鳳蝶": "曙凤蝶",
    "木星鼠婦": "木星鼠妇",
    "椰子渦螺": "椰子螺",
    "橙端粉蝶": "鹤顶粉蝶",
    "機械蝦": "机械虾",
    "正直愛潔蟹": "正直爱洁蟹",
    "步行蟲": "步甲虫",
    "油畫海扇蛤": "油画海扇蛤",
    "波紋扁角葉甲": "波纹扁角叶甲",
    "波紋龍蝦": "波纹龙虾",
    "流星蛺蝶": "电蛱蝶",
    "海倫娜閃蝶": "光明女神闪蝶",
    "海神後海螯蝦": "海神后海螯虾",
    "海膽": "海胆",
    "海葵岩蝦": "海葵岩虾",
    "海螯蝦": "海螯虾",
    "海鳳梨": "海菠萝",
    "深海梯形蟹": "深海珊瑚蟹",
    "清潔蝦": "医生虾",
    "溝紋纖毛寄居蟹": "红纹寄居蟹",
    "漢堡貝": "汉堡贝",
    "火焰海膽": "火焰海胆",
    "猩紅蜻蜓": "猩红蜻蜓",
    "獨角仙": "独角仙",
    "玫瑰龍蝦": "玫瑰龙虾",
    "珠貝": "珠贝",
    "甘藷龜金花蟲": "甘薯龟花金虫",
    "白對蝦": "白对虾",
    "白玉蝸牛": "白玉蜗牛",
    "白金龜": "白金龟",
    "皇金鮑": "皇金鲍",
    "盲眼多螯蝦": "密刺盲龙虾",
    "直升機豆娘": "直升机豆娘",
    "眼斑龍蝦": "眼斑龙虾",
    "矮酸臭蟻": "矮酸臭蚁",
    "磯沙蠶": "博比特虫",
    "秀麗硬殼寄居蟹": "秀丽硬壳寄居蟹",
    "竹蟶": "竹蛏",
    "糖果條紋蝦": "糖果条纹虾",
    "紅天蛾": "红天蛾",
    "紅斑新岩瓷蟹": "红斑新岩瓷蟹",
    "紅星梭子蟹": "红星梭子蟹",
    "紅星藍弄蝶": "红星蓝弄蝶",
    "紅石蟹": "红石蟹",
    "紅翡翠球馬陸": "红翡翠球马陆",
    "紅裙偽珍蛺蝶": "红裙伪珍蛱蝶",
    "紅頸長角天牛": "桃红颈天牛",
    "紗鉤蛾": "纱钩蛾",
    "紫礁螯蝦": "紫礁螯虾",
    "紫紅蜻蜓": "晓褐蜻",
    "紫色海扇蛤": "紫海扇蛤",
    "細黃胡蜂": "细黄胡蜂",
    "綠岩龍蝦": "绿岩龙虾",
    "綠帶燕鳳蛾": "月亮蛾",
    "綠海膽": "绿海胆",
    "綠羅花金龜": "绿罗花金龟",
    "綠邊大猿金花蟲": "绿缘扁角叶甲",
    "綠鳳蝶": "虎纹剑尾凤蝶",
    "網絲蛺蝶": "网丝蛱蝶",
    "美人蝦": "美人虾",
    "肥胖禿頭蟹": "肥胖秃头蟹",
    "肥角鍬形蟲": "肥角锹甲",
    "脊尾齒指蝦蛄": "脊尾齿指虾蛄",
    "臭巨山蟻": "臭巨山蚁",
    "花園蔥蝸牛": "花园葱蜗牛",
    "蕁麻蛺蝶": "荨麻蛱蝶",
    "薄翅蜻蜓": "黄蜻",
    "薩維奇鋸鍬形蟲": "萨维奇锯锹",
    "藍大角花金龜": "蓝大角花金龟",
    "藍巨海菊蛤": "蓝巨海菊蛤",
    "藍灰蝶": "酢漿灰蝶",
    "藍蟹": "美味优游蟹",
    "藍額疏脈蜻": "蓝额疏脉蜻",
    "藍龍蝦": "蓝龙虾",
    "藤豹大蠶蛾": "藤豹大蚕蛾",
    "蘭花螳螂": "兰花螳螂",
    "虎紋對蝦": "虎纹对虾",
    "虎頭蜂": "虎头蜂",
    "蜜蜂蝦": "蜜蜂虾",
    "蜜蟻": "蜜罐蚁",
    "蝦蛄": "皮皮虾",
    "螢火蟲": "萤火虫",
    "螯龍蝦": "螯龙虾",
    "蠶蛾": "蚕蛾",
    "血紅環瓢蟲": "血红环瓢虫",
    "行軍蟻": "行军蚁",
    "豔粉蝶": "报喜斑粉蝶",
    "豹紋守宮": "豹纹守宫",
    "貓頭鷹環蝶": "猫头鹰环蝶",
    "醜招潮蟹": "丑招潮蟹",
    "金斑黑花金龜": "金斑黑花金龟",
    "銀目天蠶蛾": "银目天蚕蛾",
    "鋸緣青蟹": "青蟹",
    "鋸角雪螢": "锯角雪萤",
    "錦繡龍蝦": "锦绣龙虾",
    "長喙天蛾": "长喙天蛾",
    "長尾大蠶蛾": "长尾大蚕蛾",
    "長矛龍蝦": "长矛龙虾",
    "雀尾螳螂蝦": "雀尾螳螂虾",
    "雜色龍蝦": "杂色龙虾",
    "雞心蛤": "心鸟蛤",
    "雪人鼠婦": "雪人鼠妇",
    "雪蟲": "雪虫",
    "霸王葉春蜓": "霸王叶春蜓",
    "青山蝸牛": "青山蜗牛",
    "青帶鳳蝶": "青带凤蝶",
    "頑強黎明蟹": "胜利黎明蟹",
    "骷髏熊貓海鞘": "骷髅熊猫海鞘",
    "高腰海膽": "蓝礼服海胆",
    "麋鹿鬼豔鍬形蟲": "麋鹿鬼艳锹",
    "黃紉蜻蜓": "玉带蜻",
    "黃鳳蝶": "茴香凤蝶",
    "黑紫蛺蝶": "黑紫蛱蝶",
    "黑翅蜻蜓": "黑丽翅蜻",
}

# Normalized English in-game names for shore and insect creatures mapped to
# canonical Simplified Chinese ledger keys.
ENGLISH_SHORE_INSECT_ALIASES: dict[str, str] = {
    "angel red shrimp": "天使红虾",
    "argus spiny lobster": "眼斑龙虾",
    "army ant": "行军蚁",
    "aurora swallowtail": "曙凤蝶",
    "azure metallic hedge blue": "琉璃小灰蝶",
    "banded coral shrimp": "美人虾",
    "banded skimmer": "玉带蜻",
    "black chafer beetle": "大黑鳃金龟",
    "black crab": "青蟹",
    "blizzard leopard gecko": "暴风雪豹纹守宫",
    "blue crab": "美味优游蟹",
    "blue dasher": "蓝额疏脉蜻",
    "blue lobster": "蓝龙虾",
    "blue riverdamselfly": "天蓝豆娘",
    "blushing snail": "青山蜗牛",
    "bombardier beetle": "气步甲",
    "brown crab": "普通黄道蟹",
    "bubble tip anemone": "掌头海葵",
    "bumblebee": "熊蜂",
    "butterfly dragonfly": "黑丽翅蜻",
    "calico box crab": "花斑箱蟹",
    "calling fiddler crab": "丑招潮蟹",
    "candy red pill millipede": "红翡翠球马陆",
    "candy striped shrimp": "糖果条纹虾",
    "cape honey bee": "海角蜜蜂",
    "clown isopod": "小丑鼠妇",
    "coffee clearwing moth": "咖啡透翅天蛾",
    "common bluebottle": "青带凤蝶",
    "common flangetail": "霸王叶春蜓",
    "common mapwing": "网丝蛱蝶",
    "common red stag beetle": "两点赤锯锹",
    "common tiger": "虎斑蝶",
    "common yellow swallowtail": "茴香凤蝶",
    "constable butterfly": "电蛱蝶",
    "corrugated leaf beetle": "波纹扁角叶甲",
    "crimson marsh glider": "晓褐蜻",
    "crimson tip": "鹤顶粉蝶",
    "crystal crab": "水晶蟹",
    "cushion star": "海燕海星",
    "dark bee": "黑蜂",
    "dark stag beetle": "肥角锹甲",
    "deep sea clawed lobster": "拟海螯虾",
    "deep sea coral crab": "深海珊瑚蟹",
    "disk abalone": "盘鲍",
    "dung beetle": "蜣螂",
    "electric blue hermit crab": "秀丽硬壳寄居蟹",
    "elephant hawk moth": "红天蛾",
    "empress butterfly": "黑紫蛱蝶",
    "fiddler crab": "招潮蟹",
    "fire urchin": "火焰海胆",
    "firefly": "萤火虫",
    "five bar swordtail": "虎纹剑尾凤蝶",
    "flat clawed hermit crab": "扁趾寄居蟹",
    "flat rock crab": "裸掌盾牌蟹",
    "flower crab": "梭子蟹",
    "forest caterpillar hunter": "疆星步甲",
    "ghostly silkmoth": "幽灵蛾",
    "giant flower beetle": "蓝大角花金龟",
    "giant helicopter damselfly": "直升机豆娘",
    "giant hornet": "虎头蜂",
    "giant isopod": "大王具足虫",
    "giant land snail": "白玉蜗牛",
    "gold spotted flower chafer": "金斑黑花金龟",
    "golden emperor moth": "藤豹大蚕蛾",
    "golden mantis shrimp": "十三齿琴虾蛄",
    "goliath beetle": "大王花金龟",
    "great purple hairstreak": "宝绿灰蝶",
    "green abalone": "皇金鲍",
    "green banded urania": "月亮蛾",
    "green flat horned leaf beetle": "绿缘扁角叶甲",
    "green rock lobster": "绿岩龙虾",
    "green sea urchin": "绿海胆",
    "green tortoise beetle": "甘薯龟花金虫",
    "ground beetle": "步甲虫",
    "guava skipper": "红星蓝弄蝶",
    "harvester ant": "收获蚁",
    "heart cockle": "心鸟蛤",
    "helena morpho": "光明女神闪蝶",
    "hermit crab": "寄居蟹",
    "hingebeak shrimp": "机械虾",
    "honey bee": "蜜蜂",
    "honeypot ant": "蜜罐蚁",
    "hummingbird hawkmoth": "蜂鸟鹰蛾",
    "indigo beetle": "弧丽金龟",
    "jade baron": "嘉翠蛱蝶",
    "jewel beetle": "彩艳吉丁虫",
    "jupiter isopod": "木星鼠妇",
    "kabuto beetle": "独角仙",
    "keeltail mantis shrimp": "脊尾齿指虾蛄",
    "langoustine": "海螯虾",
    "leopard gecko": "豹纹守宫",
    "magnificent anemone shrimp": "海葵岩虾",
    "mantis": "螳螂",
    "mantis shrimp": "皮皮虾",
    "melo melo": "椰子螺",
    "metallic comb clawed beetle": "亮朽木甲",
    "metallic wood boring beetle": "帝王彩吉丁",
    "milky fiddler crab": "清白招潮蟹",
    "milu stag beetle": "麋鹿鬼艳锹",
    "moon crab": "胜利黎明蟹",
    "moon moth": "长尾大蚕蛾",
    "morgans sphinx moth": "长喙天蛾",
    "morning sun star": "太阳海星",
    "multicolored spiny oyster": "蓝巨海菊蛤",
    "neptune lobster": "海神后海螯虾",
    "odorous house ant": "矮酸臭蚁",
    "oleander hawk moth": "夹竹桃天蛾",
    "orchid mantis": "兰花螳螂",
    "ornate rock lobster": "锦绣龙虾",
    "owl butterfly": "猫头鹰环蝶",
    "painted lobster": "杂色龙虾",
    "pale grass blue": "酢漿灰蝶",
    "pea pebble crab": "豆形拳蟹",
    "peacock mantis shrimp": "雀尾螳螂虾",
    "pearl oyster": "珠贝",
    "pink spiny lobster": "玫瑰龙虾",
    "pronghorn spiny lobster": "密毛龙虾",
    "purple reef lobster": "紫礁螯虾",
    "purple scallop": "紫海扇蛤",
    "rainbow mantis shrimp": "彩虹螳螂虾",
    "razor clam": "竹蛏",
    "red egg crab": "正直爱洁蟹",
    "red false acraea": "红裙伪珍蛱蝶",
    "red necked longhorn beetle": "桃红颈天牛",
    "red spiny lobster": "断沟龙虾",
    "red spotted porcelain crab": "红斑新岩瓷蟹",
    "red swimming crab": "拥剑梭子蟹",
    "redbase jezebel": "报喜斑粉蝶",
    "regal thorny oyster": "猩猩海菊蛤",
    "ribbed cockle": "女神鸟尾蛤",
    "rimmed window firefly": "宽缘窗萤",
    "rosalia longhorn beetle": "姬蓝星天牛",
    "round bald crab": "肥胖秃头蟹",
    "royal cloak scallop": "油画海扇蛤",
    "sally lightfoot crab": "红石蟹",
    "sand striker": "博比特虫",
    "satin moth": "染雪毒蛾",
    "savagei stag beetle": "萨维奇锯锹",
    "scalloped spiny lobster": "波纹龙虾",
    "scarlet skimmer": "猩红蜻蜓",
    "sea cactus": "海仙人掌",
    "sea pineapple": "海菠萝",
    "sea urchin": "海胆",
    "silk moth": "蚕蛾",
    "six rayed star": "六腕辐射海星",
    "six spot ground beetle": "六星步甲",
    "sixbar swordtail": "升天剑凤蝶",
    "skeleton panda sea squirt": "骷髅熊猫海鞘",
    "skunk cleaner shrimp": "医生虾",
    "small tortoiseshell": "荨麻蛱蝶",
    "snowy window firefly": "锯角雪萤",
    "spear lobster": "长矛龙虾",
    "spider wasp": "蛛蜂",
    "spiny blind lobster": "密刺盲龙虾",
    "spotless ladybug": "血红环瓢虫",
    "squeaking silkmoth": "银目天蚕蛾",
    "stained collector urchin": "斑蘑海胆",
    "stinky giant mountain ant": "臭巨山蚁",
    "strawberry crab": "草莓蟹",
    "striped bumblebee shrimp": "蜜蜂虾",
    "striped hermit crab": "红纹寄居蟹",
    "sunset moth": "太阳蛾",
    "thorny oyster": "汉堡贝",
    "three spot swimming crab": "红星梭子蟹",
    "tiger prawn": "虎纹对虾",
    "true lobster": "螯龙虾",
    "tuberculate pebble crab": "疙瘩拳蟹",
    "tuxedo sea urchin": "蓝礼服海胆",
    "unicolored scarab beetle": "绿罗花金龟",
    "veil hook moth": "纱钩蛾",
    "wandering glider": "黄蜻",
    "white lipped snail": "花园葱蜗牛",
    "white scarab beetle": "白金龟",
    "whiteleg shrimp": "白对虾",
    "woolly aphid": "雪虫",
    "yellow headed yellowjacket": "细黄胡蜂",
    "yeti isopod": "雪人鼠妇",
    "zebra mantis shrimp": "斑马螳螂虾",
}

# Common simplified/OCR variants for shore/insect names (e.g. 酢浆灰蝶 vs 酢漿灰蝶).
CHINESE_SHORE_INSECT_ALIASES: dict[str, str] = {
    **TRAD_SHORE_INSECT_ALIASES,
    "酢浆灰蝶": "酢漿灰蝶",
}

ALL_ENGLISH_CREATURE_ALIASES: dict[str, str] = {
    **ENGLISH_FISH_ALIASES,
    **ENGLISH_SHORE_INSECT_ALIASES,
}


@dataclass(frozen=True)
class CreatureEntry:
    name: str
    kind: CreatureKind
    rarity: str


def _load_catalog(root: Path | None = None) -> dict[str, CreatureEntry]:
    entries: dict[str, CreatureEntry] = {}

    # 1. Seed all known fish from `fish_rarity.py` (includes seasonal/extra fish).
    for fish_name in ALL_KNOWN_FISH_NAMES:
        rarity = resolve_fish_rarity(fish_name) or "normal"
        entries[fish_name] = CreatureEntry(name=fish_name, kind="fish", rarity=rarity)

    # 2. Load authoritative aquatic / coastal / terrestrial entries from material_prices.json.
    base = Path(root) if root is not None else app_root()
    price_path = base / "resource" / "data" / "material_prices.json"
    raw = read_json(price_path, default=None)
    items = raw.get("items") if isinstance(raw, dict) else raw
    if isinstance(items, list):
        for item in items:
            if not isinstance(item, dict):
                continue
            kind = _MATERIAL_CATEGORY_TO_KIND.get(str(item.get("category") or ""))
            if kind is None:
                continue
            name = str(item.get("name") or "").strip()
            if not name:
                continue
            raw_q = item.get("quality")
            try:
                q_int = int(raw_q) if raw_q is not None else 0
            except (TypeError, ValueError):
                q_int = 0
            rarity = _QUALITY_TO_RARITY.get(q_int, "normal")
            if kind == "fish":
                rarity = resolve_fish_rarity(name, rarity) or rarity
            entries[name] = CreatureEntry(name=name, kind=kind, rarity=rarity)

    return entries


_CATALOG: dict[str, CreatureEntry] = _load_catalog()

SHORE_CREATURE_NAMES: frozenset[str] = frozenset(
    name for name, entry in _CATALOG.items() if entry.kind == "shore"
)
INSECT_CREATURE_NAMES: frozenset[str] = frozenset(
    name for name, entry in _CATALOG.items() if entry.kind == "insect"
)
FISH_CREATURE_NAMES: frozenset[str] = frozenset(
    name for name, entry in _CATALOG.items() if entry.kind == "fish"
)
ALL_KNOWN_CREATURE_NAMES: frozenset[str] = frozenset(_CATALOG.keys())

# Official Japanese in-game names for fish, shore, and insect creatures (Miracle Parade)
# mapped to canonical Simplified Chinese ledger keys.
JAPANESE_CREATURE_ALIASES: dict[str, str] = {
    "アオウオ": "青鱼",
    "アオガニ": "美味优游蟹",
    "アオスジアゲハ": "青带凤蝶",
    "アオナガイトトンボ": "天蓝豆娘",
    "アオビタイトンボ": "蓝额疏脉蜻",
    "アオミオカタニシ": "青山蜗牛",
    "アカエイ": "赤魟",
    "アカオニガゼ": "火焰海胆",
    "アカガネサルハムシ": "绿缘扁角叶甲",
    "アカザエビ": "海螯虾",
    "アカニチリンヒトデ": "太阳海星",
    "アカネシロチョウ": "报喜斑粉蝶",
    "アカヒレ": "白云金丝鱼",
    "アカヒレカワカマス": "带纹狗鱼",
    "アカホシカニダマシ": "红斑新岩瓷蟹",
    "アカマダラハタ": "老虎斑",
    "アケボノアゲハ": "曙凤蝶",
    "アコヤガイ": "珠贝",
    "アサギニシキゴイ": "鹿斑浅黄锦鲤",
    "アサクラアゲハ": "升天剑凤蝶",
    "アスタコイデスノコギリクワガタ": "两点赤锯锹",
    "アスタトティラピア・ブルトーニ": "伯氏妊丽鱼",
    "アストロノータス": "地图鱼",
    "アフィオセミオン・セリアエ": "雪丽旗鳉",
    "アポロヤママユ": "幽灵蛾",
    "アミメウナギ": "草绳恐龙鱼",
    "アユ": "香鱼",
    "アリゲーターガー": "鳄雀鳝",
    "アーガス・スパイニーロブスター": "眼斑龙虾",
    "イシガケチョウ": "网丝蛱蝶",
    "イシビラメ": "多宝鱼",
    "イチゴカニ": "草莓蟹",
    "イチョウガニ": "普通黄道蟹",
    "イトマキヒトデ": "海燕海星",
    "イトヨリダイ": "红衫鱼",
    "イボガザミ": "拥剑梭子蟹",
    "イボコブシガニ": "疙瘩拳蟹",
    "イワシ": "沙丁鱼",
    "イースタンロックロブスター": "绿岩龙虾",
    "ウスタビガ": "银目天蚕蛾",
    "ウスバキトンボ": "黄蜻",
    "ウチワヤンマ": "霸王叶春蜓",
    "ウニ": "海胆",
    "ウミギクガイ": "汉堡贝",
    "ウミサボテン": "海仙人掌",
    "ウラニアツバメガ": "月亮蛾",
    "エンジェルレッドシュリンプ": "天使红虾",
    "オオクロコガネ": "大黑鳃金龟",
    "オオスカシバ": "咖啡透翅天蛾",
    "オオスズメバチ": "虎头蜂",
    "オオツノカナブン": "蓝大角花金龟",
    "オオヒレテンスモドキ": "海草龙鱼",
    "オオムラサキシジミ": "宝绿灰蝶",
    "オオモンハタ": "红点石斑鱼",
    "オキナエビ": "拟海螯虾",
    "オサムシ": "步甲虫",
    "オサモドキゴミムシ": "六星步甲",
    "オトヒメエビ": "美人虾",
    "オドリカクレエビ": "海葵岩虾",
    "オニイソメ": "博比特虫",
    "オブスキュアスネークヘッド": "暗雷龙",
    "オレンジサイドトリガーフィッシュ": "真多棘鳞鲀",
    "オレンジバックフェアリーラス": "彩虹仙女龙鱼",
    "オレンジブロッチドパクー": "暴君银板",
    "カイコ": "蚕蛾",
    "カタクチイワシ": "鳀鱼",
    "カタバミシジミ": "酢漿灰蝶",
    "カダヤシ": "食蚊鱼",
    "カブトムシ": "独角仙",
    "カマキリ": "螳螂",
    "カルダマイナズマ": "嘉翠蛱蝶",
    "カワイワシ": "蓝刀鱼",
    "カワカマス": "黑斑狗鱼",
    "ガイコツパンダホヤ": "骷髅熊猫海鞘",
    "ガザミ": "梭子蟹",
    "ガラ・ルファ": "淡红墨头鱼",
    "キアゲハ": "茴香凤蝶",
    "キクラテメンシス": "帝王三间鱼",
    "キグチ": "小黄鱼",
    "キサントパンスズメ": "长喙天蛾",
    "キタカワカマス": "白斑狗鱼",
    "キチヌ": "黄脚立",
    "キツネアマダイ": "黑带软棘鱼",
    "キハダマグロ": "黄鳍金枪鱼",
    "キャリコクラブ": "花斑箱蟹",
    "キョウチクトウスズメ": "夹竹桃天蛾",
    "キンセンガニ": "胜利黎明蟹",
    "キンチャクダイ": "蓝带荷包鱼",
    "キンハングロハナムグリ": "金斑黑花金龟",
    "クジャクアワビ": "皇金鲍",
    "クジャクヒラメ": "孔雀鲆",
    "クビアカツヤカミキリ": "桃红颈天牛",
    "クマノミ": "小丑鱼",
    "クマバチ": "熊蜂",
    "クモウツボ": "云纹蛇鳝",
    "クモバチ": "蛛蜂",
    "クラウンダンゴムシ": "小丑鼠妇",
    "クリスタルクラブ": "水晶蟹",
    "クロアワビ": "盘鲍",
    "クロオオムラサキ": "黑紫蛱蝶",
    "クロコガネ": "弧丽金龟",
    "クロスズメバチ": "细黄胡蜂",
    "クロナガアリ": "收获蚁",
    "クロハナバチ": "黑蜂",
    "クロマグロ": "黑鲔",
    "クロモンガラ": "角扳机鲀",
    "クーリーローチ": "蛇仔鱼",
    "グアバセセリ": "红星蓝弄蝶",
    "グレイエンゼルフィッシュ": "弓纹刺盖鱼",
    "グンタイアリ": "行军蚁",
    "ケブカイセエビ": "波纹龙虾",
    "コガタスイサンアリ": "矮酸臭蚁",
    "コガネキュウセン": "黄身海猪鱼",
    "コガネムシ": "绿罗花金龟",
    "コクハンアラ": "皇帝星斑",
    "コシアキトンボ": "玉带蜻",
    "コシダカウニ": "蓝礼服海胆",
    "コヒオドシ": "荨麻蛱蝶",
    "コブダイ": "金黄突额隆头鱼",
    "ゴシキエビ": "杂色龙虾",
    "ゴライアスオオツノハナムグリ": "大王花金龟",
    "ゴールデントラウト": "金鳟",
    "ゴールデンバタフライフィッシュ": "黄金蝶鱼",
    "ゴールデンパファー": "金球鲀",
    "ゴールデンパンチャックス": "黄金鳉",
    "ゴールデン・マンティスシュリンプ": "十三齿琴虾蛄",
    "サクラマス": "樱鳟",
    "サケ": "鲑鱼",
    "サザナミヒラタハムシ": "波纹扁角叶甲",
    "サバゲノコギリクワガタ": "萨维奇锯锹",
    "サバヒー": "遮目鱼",
    "サンゴイソギンチャク": "掌头海葵",
    "サンフィッシュ": "太阳鱼",
    "シオマネキ": "招潮蟹",
    "シマイセエビ": "密毛龙虾",
    "シャコ": "皮皮虾",
    "シャドウバス": "阴影钝鲈",
    "シュガースポットローチ": "糖果斑点鳅",
    "ショウジョウガイ": "猩猩海菊蛤",
    "ショウジョウトンボ": "猩红蜻蜓",
    "シラウオ": "银鱼",
    "シルバーアロワナ": "银龙鱼",
    "シルバーダラー・メチニス": "闪光银板",
    "シロウツリゴイ": "写鲤",
    "シロクラベラ": "青衣鱼",
    "シロザケ": "大马哈鱼",
    "シンカイサンゴガニ": "深海珊瑚蟹",
    "ジャイアントスネークヘッド": "小盾鳢",
    "ジャイアントスネール": "白玉蜗牛",
    "ジャノメガザミ": "红星梭子蟹",
    "スカンクシュリンプ": "医生虾",
    "スザクサラサエビ": "机械虾",
    "スジアラ": "东星斑",
    "スジグロカバマダラ": "虎斑蝶",
    "スティングレイ": "鞭尾魟",
    "ストリアータツヤクワガタ": "麋鹿鬼艳锹",
    "スパイニーロブスター": "断沟龙虾",
    "スベスベマンジュウガニ": "正直爱洁蟹",
    "スミナガシ": "电蛱蝶",
    "スミレナガハナダイ": "花鮨",
    "セナキルリスズメダイ": "金翅雀鲷",
    "セビオハナシャコ": "脊尾齿指虾蛄",
    "ゼブラ・ダニオ": "翡翠斑马鱼",
    "ソウギョ": "草鱼",
    "タイメン": "哲罗鲑",
    "タイリクシマドジョウ": "花鳅",
    "タイリクバラタナゴ": "彩石鳑鲏",
    "タテジマキンチャクダイ": "主刺盖鱼",
    "タテスジヒメジンガサハムシ": "甘薯龟花金虫",
    "タマムシ": "彩艳吉丁虫",
    "タラ": "鳕鱼",
    "ダイオウグソクムシ": "大王具足虫",
    "ダニオロゼア": "玫瑰鿕",
    "チサラガイ": "油画海扇蛤",
    "チョウザメ": "鳇鱼",
    "チョウトンボ": "黑丽翅蜻",
    "ツノウシノシタ": "角鳎",
    "ツバクロエイ": "花尾燕魟",
    "ツマベニチョウ": "鹤顶粉蝶",
    "ティラピア": "罗非鱼",
    "テンジクガレイ": "大牙斑鲆",
    "トゲアシガニ": "裸掌盾牌蟹",
    "トゲダルマガレイ": "狮鲆",
    "トラフグ": "虎河鲀",
    "トラフシャコ": "斑马螳螂虾",
    "ドワーフスネークヘッド": "彩虹雷龙",
    "ナンヨウハギ": "蓝唐王鱼",
    "ニグリピニス": "黑珍珠鱂",
    "ニシキエビ": "锦绣龙虾",
    "ニシキオオツバメガ": "太阳蛾",
    "ニシキゴイ": "三色锦鲤",
    "ニシキヤッコ": "甲尻鱼",
    "ニジカタビロオサムシ": "疆星步甲",
    "ニジマス": "虹鳟",
    "ニワノマイマイ": "花园葱蜗牛",
    "ネオンテトラ": "红绿灯鱼",
    "ネブトクワガタ": "肥角锹甲",
    "ネプチューンロブスター": "海神后海螯虾",
    "ノコギリユキボタル": "锯角雪萤",
    "ハクセンシオマネキ": "清白招潮蟹",
    "ハクボオカヤドカリ": "扁趾寄居蟹",
    "ハグルマヤママユ": "藤豹大蚕蛾",
    "ハコエビ": "长矛龙虾",
    "ハコフグ": "箱鲀",
    "ハナカマキリ": "兰花螳螂",
    "ハナシャコ": "彩虹螳螂虾",
    "ハビロイトトンボ": "直升机豆娘",
    "ハミングバードテトラ": "七彩水晶旗",
    "ハリガネウミヘビ": "大头蚓鳗",
    "ハルカゼヤシガイ": "椰子螺",
    "ハートコックル": "心鸟蛤",
    "ハーフアンドハーフクロミス": "半光密光鳃鱼",
    "ハーベラーオオアリ": "臭巨山蚁",
    "バナメイエビ": "白对虾",
    "バフンウニ": "绿海胆",
    "バートレットアンティアス": "香拟花鮨",
    "パオレイウルス": "斑腰单孔鲀",
    "パープルリーフロブスター": "紫礁螯虾",
    "ヒイロホソチョウモドキ": "红裙伪珍蛱蝶",
    "ヒオウギガイ": "紫海扇蛤",
    "ヒカリクチキムシ": "亮朽木甲",
    "ヒブダイ": "青点鹦嘴鱼",
    "ヒメシオマネキ": "丑招潮蟹",
    "ヒメルリボシカミキリ": "姬蓝星天牛",
    "ヒョウモンオトメエイ": "豹纹魟",
    "ヒョウモントカゲモドキ": "豹纹守宫",
    "ピラニア": "水虎鱼",
    "ピラルクー": "巨骨舌鱼",
    "ファイブバーソードテイル": "虎纹剑尾凤蝶",
    "ファイヤードットタニノボリ": "红钻吸鳅",
    "ファイヤー・スパイニーイール": "红纹刺鳅",
    "フウセイ": "大黄鱼",
    "フェニックスバルブ": "青竹鱼",
    "フォーラインラス": "四线拉隆鱼",
    "フクロウチョウ": "猫头鹰环蝶",
    "フナ": "鲫鱼",
    "フンコロガシ": "蜣螂",
    "ブラインドロブスター": "密刺盲龙虾",
    "ブラウンタイガー": "虎纹对虾",
    "ブラウントラウト": "亚东鲑",
    "ブルータン": "蓝刺尾鱼",
    "ブルーネオンシクリッド": "蓝翼蓝珍珠",
    "ブルーロブスター": "蓝龙虾",
    "プラチナコガネ": "白金龟",
    "プラークラベーン": "多鳞沙粒魟",
    "ヘレナモルフォ": "光明女神闪蝶",
    "ベニイワガニ": "红石蟹",
    "ベニザケ": "红鲑",
    "ベニスズメ": "红天蛾",
    "ベニトンボ": "晓褐蜻",
    "ベニヒスイタマヤスデ": "红翡翠球马陆",
    "ベニワテントウムシ": "血红环瓢虫",
    "ベニワモンヤドカリ": "红纹寄居蟹",
    "ベルスエンゼル": "美丽月蝶鱼",
    "ペパーミントエンゼルフィッシュ": "红薄荷神仙鱼",
    "ホシダンゴムシ": "木星鼠妇",
    "ホシベッコウカギバ": "纱钩蛾",
    "ホシホウジャク": "蜂鸟鹰蛾",
    "ホシホウネンエソ": "烛光鱼",
    "ホソクビゴミムシ": "气步甲",
    "ホタル": "萤火虫",
    "ホヤ": "海菠萝",
    "マクギョ": "马口鱼",
    "マグロ": "蓝鳍金枪鱼",
    "マスノスケ": "帝王鲑",
    "マダラウニ": "斑蘑海胆",
    "マダラエイ": "黑斑条尾魟",
    "マツカサウオ": "松毬鱼",
    "マテガイ": "竹蛏",
    "マドボタル": "宽缘窗萤",
    "マナガツオ": "银鲳",
    "マメコブシガニ": "豆形拳蟹",
    "マルタマオウギガニ": "肥胖秃头蟹",
    "マンボウ": "翻车鲀",
    "ミサキミツバチ": "海角蜜蜂",
    "ミスジスズメダイ": "宅泥鱼",
    "ミズイリショウジョウガイ": "蓝巨海菊蛤",
    "ミツツボアリ": "蜜罐蚁",
    "ミツバチ": "蜜蜂",
    "ミナミウシノシタ": "豹鳎",
    "ミントテトラ": "薄荷炫彩灯鱼",
    "ムツデヒトデ": "六腕辐射海星",
    "ムーンフィッシュ": "月亮鱼",
    "ムーンモス": "长尾大蚕蛾",
    "メダカ": "青鳉",
    "メフグ": "暗纹东方鲀",
    "メロ": "小鳞犬牙鱼",
    "モンハナシャコ": "雀尾螳螂虾",
    "ヤシャベラ": "横带唇鱼",
    "ヤドカリ": "寄居蟹",
    "ヤドリイバラモエビ": "糖果条纹虾",
    "ヤナギドクガ": "染雪毒蛾",
    "ユキヒョウモントカゲモドキ": "暴风雪豹纹守宫",
    "ユビワサンゴヤドカリ": "秀丽硬壳寄居蟹",
    "ユークロマギガンテウム": "帝王彩吉丁",
    "ヨコシマエビ": "蜜蜂虾",
    "ヨコジマアイゴ": "双带狐狸鱼",
    "ライギョ": "黑鱼",
    "ラビドクロミス・カエルレウス": "淡黑镊丽鱼",
    "ルリシジミ": "琉璃小灰蝶",
    "ルリホシエイ": "蓝斑条尾魟",
    "レインボーシャイナー": "彩虹鱥",
    "レインボーパロットフィッシュ": "虹彩鹦嘴鱼",
    "レザージャケット": "革鲹",
    "レッドコウタイ": "红月雷龙",
    "レッドストライプドパーチ": "红纹鳜",
    "レッドティラピア": "彩虹鲷",
    "レッドライン・トーピードバルブ": "一眉道人鱼",
    "ロイヤルテトラ": "电光毒药灯",
    "ロックロブスター": "玫瑰龙虾",
    "ロブスター": "螯龙虾",
    "ワカサギ": "池沼公鱼",
    "ワダチザルガイ": "女神鸟尾蛤",
    "淡水シタビラメ": "费氏舌鳎",
    "雪だるまワラジムシ": "雪人鼠妇",
    # Shortened in-game dialogue forms observed in official Japanese catch lines
    "ヤシガイ": "椰子螺",
    "コブシガニ": "疙瘩拳蟹",
}

_SAFE_LONG_CHINESE_CREATURE_ALIASES: dict[str, str] = {
    **{
        alias: target
        for alias, target in {**CHINESE_FISH_ALIASES, **CHINESE_SHORE_INSECT_ALIASES}.items()
        if len(alias) >= 3 and target in _CATALOG
    },
    **{
        alias: target
        for alias, target in JAPANESE_CREATURE_ALIASES.items()
        if len(alias) >= 2 and target in _CATALOG
    },
}

_ENGLISH_CREATURE_PATTERN = "|".join(
    re.escape(alias) for alias in sorted(ALL_ENGLISH_CREATURE_ALIASES, key=len, reverse=True)
)
_ENGLISH_CREATURE_EXACT_RE = (
    re.compile(rf"\b(?P<name>{_ENGLISH_CREATURE_PATTERN})\b")
    if _ENGLISH_CREATURE_PATTERN
    else None
)


def normalize_creature_lookup_name(name: str | None) -> str:
    """Normalize a Chinese, zh-TW, or English creature label to its canonical key."""
    raw = str(name or "").strip()
    if not raw:
        return ""
    if raw in _CATALOG:
        return raw
    alias_hit = CHINESE_SHORE_INSECT_ALIASES.get(raw) or JAPANESE_CREATURE_ALIASES.get(raw)
    if alias_hit and alias_hit in _CATALOG:
        return alias_hit
    english_key = normalize_english_ocr_text(raw)
    if english_key:
        en_hit = ALL_ENGLISH_CREATURE_ALIASES.get(english_key)
        if en_hit and en_hit in _CATALOG:
            return en_hit
    fish_norm = normalize_fish_lookup_name(raw)
    if fish_norm in _CATALOG:
        return fish_norm
    return raw


def lookup_creature(
    name: str | None,
    *,
    allowed_kinds: Collection[CreatureKind] | None = None,
) -> CreatureEntry | None:
    """Look up a creature in the 317-species catalog (fish / shore / insect)."""
    norm = normalize_creature_lookup_name(name)
    if not norm:
        return None
    entry = _CATALOG.get(norm)
    if entry is None:
        return None
    if allowed_kinds is not None and entry.kind not in allowed_kinds:
        return None
    return entry


def resolve_creature_rarity(
    name: str | None,
    observed_rarity: str | None = None,
) -> str | None:
    """Resolve rarity (`gold` | `purple` | `normal`) from catalog or runtime toast color."""
    entry = lookup_creature(name)
    if entry is not None:
        return entry.rarity
    obs = str(observed_rarity or "").strip().lower()
    if obs in ("gold", "purple", "normal"):
        return obs
    if obs in RARE_TIERS:
        return obs
    return None


def resolve_truncated_creature_name(
    raw_name: str,
    *,
    observed_rarity: str | None = None,
    allowed_kinds: Collection[CreatureKind] | None = None,
) -> CreatureEntry | None:
    """Resolve an edge-clipped toast OCR fragment when it maps uniquely to one species."""
    cleaned = normalize_creature_lookup_name(raw_name)
    if cleaned in _CATALOG:
        entry = _CATALOG[cleaned]
        if allowed_kinds is None or entry.kind in allowed_kinds:
            return entry
        return None

    # Reuse the fish-specific heuristic when fish are allowed.
    if allowed_kinds is None or "fish" in allowed_kinds:
        fish_hit = resolve_truncated_fish_name(raw_name, observed_rarity=observed_rarity)
        if fish_hit is not None and fish_hit in _CATALOG:
            entry = _CATALOG[fish_hit]
            # Verify it does not also collide with a shore/insect suffix/prefix.
            other_hits = [
                c
                for c in _CATALOG.values()
                if c.kind != "fish"
                and (allowed_kinds is None or c.kind in allowed_kinds)
                and (c.name.endswith(cleaned) or c.name.startswith(cleaned))
                and (
                    observed_rarity not in ("gold", "purple", "normal")
                    or c.rarity == observed_rarity
                )
            ]
            if not other_hits:
                return entry

    if len(cleaned) < 2 or not _CJK_RE.search(cleaned):
        return None

    pool = [
        entry
        for entry in _CATALOG.values()
        if allowed_kinds is None or entry.kind in allowed_kinds
    ]
    obs = str(observed_rarity or "").strip().lower()
    if obs in ("gold", "purple", "normal"):
        narrowed = [entry for entry in pool if entry.rarity == obs]
        if narrowed:
            pool = narrowed

    suffix_matches = [entry for entry in pool if entry.name.endswith(cleaned)]
    if len(suffix_matches) == 1:
        return suffix_matches[0]
    prefix_matches = [entry for entry in pool if entry.name.startswith(cleaned)]
    if len(prefix_matches) == 1 and not suffix_matches:
        return prefix_matches[0]
    return None


def match_known_creature_at_tail(
    text: str,
    *,
    allowed_kinds: Collection[CreatureKind] | None = None,
) -> CreatureEntry | None:
    """Match an official creature name (or alias) anchored at the tail of `text`."""
    body = text.rstrip("。！？!…，,、 \t\r\n\"'”’」』】》）)")
    if len(body) < 2:
        return None
    max_len = min(22, len(body))
    for length in range(max_len, 1, -1):
        entry = lookup_creature(body[-length:], allowed_kinds=allowed_kinds)
        if entry is not None:
            return entry
    return None


def match_known_creature_in_text(
    text: str,
    *,
    prefer_rightmost: bool = True,
    allowed_kinds: Collection[CreatureKind] | None = None,
) -> CreatureEntry | None:
    """Match an official creature name inside `text` (rightmost & longest wins)."""
    if not text:
        return None
    if prefer_rightmost:
        tail_hit = match_known_creature_at_tail(text, allowed_kinds=allowed_kinds)
        if tail_hit is not None:
            return tail_hit
    direct = lookup_creature(text, allowed_kinds=allowed_kinds)
    if direct is not None:
        return direct

    best: tuple[int, int, CreatureEntry] | None = None
    for name, entry in _CATALOG.items():
        if allowed_kinds is not None and entry.kind not in allowed_kinds:
            continue
        pos = text.rfind(name) if prefer_rightmost else text.find(name)
        if pos < 0:
            continue
        end_pos = pos + len(name)
        score = (end_pos, len(name)) if prefer_rightmost else (len(name), -pos)
        if best is None or score > (best[0], best[1]):
            best = (score[0], score[1], entry)

    for alias, target in _SAFE_LONG_CHINESE_CREATURE_ALIASES.items():
        entry = _CATALOG.get(target)
        if entry is None:
            continue
        if allowed_kinds is not None and entry.kind not in allowed_kinds:
            continue
        pos = text.rfind(alias) if prefer_rightmost else text.find(alias)
        if pos < 0:
            continue
        end_pos = pos + len(alias)
        score = (end_pos, len(alias)) if prefer_rightmost else (len(alias), -pos)
        if best is None or score > (best[0], best[1]):
            best = (score[0], score[1], entry)

    return best[2] if best is not None else None


def match_english_creature_in_text(
    text: str,
    *,
    allowed_kinds: Collection[CreatureKind] | None = None,
) -> CreatureEntry | None:
    """Match an English creature name in OCR text (longest/rightmost match)."""
    if not text or _ENGLISH_CREATURE_EXACT_RE is None:
        return None
    normalized = normalize_english_ocr_text(text)
    if not normalized:
        return None
    direct = ALL_ENGLISH_CREATURE_ALIASES.get(normalized)
    if direct:
        entry = _CATALOG.get(direct)
        if entry is not None and (allowed_kinds is None or entry.kind in allowed_kinds):
            return entry
    best: CreatureEntry | None = None
    for match in _ENGLISH_CREATURE_EXACT_RE.finditer(normalized):
        target = ALL_ENGLISH_CREATURE_ALIASES.get(match.group("name"))
        if not target:
            continue
        entry = _CATALOG.get(target)
        if entry is not None and (allowed_kinds is None or entry.kind in allowed_kinds):
            best = entry
    return best
