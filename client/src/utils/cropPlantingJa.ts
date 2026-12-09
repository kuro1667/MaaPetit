import type { FertilizerId } from './cropPlanting';
import type { MutantColorTag } from './cropPlantingData';

export const JA_COLOR_TAG_LABELS: Record<MutantColorTag, string> = {
  '变异红': '変異・赤',
  '变异黄': '変異・黄',
  '变异绿': '変異・緑',
  '变异青': '変異・シアン',
  '变异蓝': '変異・青',
  '变异紫': '変異・紫',
};

export const JA_FERTILIZER_TYPES: Record<
  FertilizerId,
  { name: string; condSummary: string; effect: string; pitfall: string }
> = {
  PROLIFIC: {
    name: '豊作どっさり肥料',
    condSummary: '基本重み 50%（上質／速成の条件を満たさないときに最優先）',
    effect: '収穫スコア +60。1 株から複数の果実が実る確率が大幅アップ',
    pitfall: '「豊作（巨大化）」と「夢幻／輝くフルーツキング」には無効（常に 1 個収穫）',
  },
  SUPERIOR: {
    name: '特選クオリティ肥料',
    condSummary: '隠し条件：窒素 N ≥ 8 かつ カリウム K ≥ 2 → 追加 +20%（最優先）',
    effect: '品質スコア +100。満水やり時の金★3 確率を 4% → 8% に倍増',
    pitfall: '1 周期につき 1 回のみ施肥可能。金品質やキング狙いの最有力',
  },
  FASTER: {
    name: '速成グングン肥料',
    condSummary: '隠し条件：リン P ≥ 6 かつ カリウム K ≥ 2 → 追加 +20%（上質未発動時）',
    effect: '成長日数を 1 日短縮し、スキップした 1 日分の品質スコア +1000 を補填',
    pitfall: '単日成熟の 5 作物（小麦・お米・トウガラシ・ニンニク・ドラゴンフルーツ）には無効',
  },
};

export const JA_FERTILIZER_MATERIALS: Record<string, { name: string; examples: string }> = {
  withered: {
    name: '枯れ苗／不思議な料理',
    examples: '連作 3 回収穫後の枯れ苗（N/P/K すべて +5 の最強万能素材！）',
  },
  grass: {
    name: '雑草・野草',
    examples: '惑星の雑草、ティカの除草箱から毎日入手（カリウム K 補給の最安枠！）',
  },
  bush: {
    name: '低木・茂み',
    examples: '各種低木（カリウム K を供給し、雑草の 4 倍の数量スコア）',
  },
  tree: {
    name: '木・果樹',
    examples: '通常の果樹・苗木（高カリウム K 素材）',
  },
  crop_fruit: {
    name: '作物・果樹の実',
    examples: '小粒／通常作物、木から落としたリンゴ・スモモ・マンゴー（高窒素 N）',
  },
  mushroom: {
    name: 'きのこ',
    examples: 'フィールド採取の各種きのこ（高窒素 N）',
  },
  wood_flower_ore: {
    name: '木材／花／鉱石',
    examples: '小枝・余った通常の花・一般的な石材（低窒素 N のスコア調整用）',
  },
  resin: {
    name: '樹液・松脂',
    examples: '木を叩いて落ちる樹液（低窒素 N ながら数量スコアが非常に高い）',
  },
  fish_bug_sea: {
    name: '魚類／虫／潮干狩り生物',
    examples: '余った低星魚・虫・カニや貝（最高のリン P＋高数量スコア）',
  },
  beach_shell: {
    name: '砂浜の拾得物（貝殻等）',
    examples: '海辺で拾える貝殻・ヒトデ（コストゼロのリン P 調整用）',
  },
};

export const JA_PLANTING_LEVELS: Record<
  number,
  { requirements: string[]; unlocks: string[] }
> = {
  1: {
    requirements: ['ルカの木を Lv.2 に昇格'],
    unlocks: ['変異／豊作作物を解放', 'お米・トウガラシの種を解放', '1 回の堆肥上限 15→20 袋'],
  },
  2: {
    requirements: ['作物を累計 20 株収穫'],
    unlocks: ['肥料バケツ＆豊作どっさり肥料を解放', '小麦・トマトの種を解放', '1 回の堆肥上限 20→25 袋'],
  },
  3: {
    requirements: ['作物を累計 40 株収穫'],
    unlocks: ['特選クオリティ肥料を解放', 'ジャガイモ・ニンジン・パイナップルの種を解放', '1 回の堆肥上限 25→30 袋'],
  },
  4: {
    requirements: ['作物を累計 40 株収穫', '変異作物を 2 株収穫'],
    unlocks: ['メロン・トウモロコシの種を解放', '1 回の堆肥上限 30→35 袋'],
  },
  5: {
    requirements: ['作物を累計 40 株収穫', '豊作作物を 2 株収穫'],
    unlocks: ['速成グングン肥料を解放', 'キャベツ・ナスの種を解放', '1 回の堆肥上限 35→40 袋'],
  },
  6: {
    requirements: ['作物を累計 60 株収穫'],
    unlocks: ['夢幻フルーツキング（2×2 豊作＋変異）を解放', 'キュウリ・イチゴの種を解放', '1 回の堆肥上限 40→45 袋'],
  },
  7: {
    requirements: ['作物を累計 180 株収穫'],
    unlocks: ['1 回の堆肥上限 45→50 袋'],
  },
  8: {
    requirements: ['作物を累計 180 株収穫', '変異作物を 5 株収穫'],
    unlocks: ['1 回の堆肥上限 50→55 袋'],
  },
  9: {
    requirements: ['作物を累計 250 株収穫', '累計 80 回施肥'],
    unlocks: ['1 回の堆肥上限 55→60 袋'],
  },
  10: {
    requirements: ['作物を累計 300 株収穫', '累計 100 回施肥'],
    unlocks: ['1 回の堆肥上限 60→65 袋'],
  },
  11: {
    requirements: ['変異作物を 10 株収穫', '豊作作物を 10 株収穫'],
    unlocks: ['1 回の堆肥上限 65→70 袋'],
  },
  12: {
    requirements: ['作物を累計 350 株収穫', '金品質／フルーツキングを 1 株収穫'],
    unlocks: ['全 68 種の輝くフルーツキング（レア素材 17 種含む）を解放', '称号：大ベテラン農家', '1 回の堆肥上限 70→75 袋'],
  },
};

export const JA_CROP_NAMES: Record<string, string> = {
  '小麦': '小麦',
  '水稻': 'お米',
  '番茄': 'トマト',
  '土豆': 'ジャガイモ',
  '胡萝卜': 'ニンジン',
  '辣椒': 'トウガラシ',
  '大蒜': 'ニンニク',
  '菠萝': 'パイナップル',
  '甜瓜': 'メロン',
  '玉米': 'トウモロコシ',
  '卷心菜': 'キャベツ',
  '茄子': 'ナス',
  '黄瓜': 'キュウリ',
  '草莓': 'イチゴ',
  '火龙果': 'ドラゴンフルーツ',
  '百香果': 'パッションフルーツ',
  '牛油果': 'アボカド',
};

const JA_FRUIT_PREFIXES: ReadonlyArray<readonly [string, string]> = [
  ['瘦小', '小粒'],
  ['奇异', '変異'],
  ['丰硕', '豊作'],
  ['梦幻果王', '夢幻キング'],
  ['果王', 'キング'],
];

export function translateCropNameJa(name: string): string {
  return JA_CROP_NAMES[name] ?? name;
}

export function translateCropFruitNameJa(name: string): string {
  if (JA_CROP_NAMES[name]) return JA_CROP_NAMES[name];
  let result = name;
  for (const [zhCrop, jaCrop] of Object.entries(JA_CROP_NAMES)) {
    if (result.endsWith(zhCrop)) {
      const prefix = result.slice(0, -zhCrop.length);
      let jaPrefix = prefix;
      for (const [zhP, jaP] of JA_FRUIT_PREFIXES) {
        jaPrefix = jaPrefix.replace(zhP, jaP);
      }
      return jaPrefix ? `${jaPrefix}・${jaCrop}` : jaCrop;
    }
  }
  return result;
}
