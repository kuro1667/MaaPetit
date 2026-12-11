import type { FlowerCategoryId, FlowerColorId, FlowerFamilyId } from './flowerHybrid';

export const JA_FLOWER_CATEGORIES: Record<FlowerCategoryId | 'all', string> = {
  all: 'すべての花種',
  permanent: '常設の花',
  starsea: '星海の花',
  seasonal: 'シーズン限定',
};

export const JA_FLOWER_FAMILY_NAMES: Record<FlowerFamilyId, string> = {
  daisy: 'デイジー',
  moon_rose: 'バラ',
  lily: 'ユリ',
  sunflower: 'ヒマワリ',
  king_protea: 'キングプロテア',
  amaryllis: 'アマリリス',
  dahlia: 'ダリア',
  bellflower: 'フウリンソウ',
  violet: 'ストック',
  canna: 'カンナ',
  portulaca: 'マツバボタン',
  agapanthus: 'アガパンサス',
  winter_adonis: 'フクジュソウ',
  petunia: 'ペチュニア',
};

export const JA_FAMILY_COLOR_NAMES: Partial<
  Record<FlowerFamilyId, Partial<Record<FlowerColorId, string>>>
> = {
  bellflower: {
    coral: '淡ピンク',
    sky_blue: '淡ブルー',
    rose_pink: 'ローズピンク',
    starlace: 'スターレース',
  },
  amaryllis: { orange: 'みかん' },
  winter_adonis: { sky_blue: 'アイスブルー' },
  agapanthus: { baby_blue: 'ゆりかごブルー' },
  portulaca: { sunset: '夕焼けローズ' },
  violet: {
    fuchsia: 'フューシャ',
    primrose: 'プリムローズ',
    twilight: 'トワイライト',
    black_velvet: 'ミストベルベット',
  },
};

export const JA_COLOR_NAMES: Record<FlowerColorId, string> = {
  white: '白',
  yellow: '黄',
  teal: 'ティール',
  champagne: 'シャンパン',
  lime: 'ライム',
  deep_violet: 'ディープバイオレット',
  pink: 'ピンク',
  blue: '青',
  mauve: 'モーブ',
  cream: 'クリーム',
  black_velvet: 'ブラックベルベット',
  golden_yellow: 'ゴールド',
  red: '赤',
  tangerine: 'タンジェリン',
  green: '緑',
  pastel_pink: 'パステルピンク',
  purple: '紫',
  blush: 'ブラッシュピーチ',
  russet: 'ラセット',
  sunset: 'サンセット',
  orange: 'オレンジ',
  canary: 'カナリア',
  amethyst: 'アメジスト',
  coral: 'コーラル',
  sky_blue: 'スカイブルー',
  rose_pink: 'ローズピンク',
  starlace: 'スターレース',
  fuchsia: 'フューシャ',
  primrose: 'プリムローズ',
  twilight: 'トワイライト',
  night_star: 'ナイトスター',
  saffron: 'サフラン',
  blue_and_white: 'ブルー＆ホワイト',
  baby_blue: 'サファイア',
  frostwhite: 'フロストホワイト',
  jade_gold: 'ジェイドゴールド',
  pink_sunset: 'ピンクサンセット',
  light_purple: 'ライトパープル',
  morning_glory: 'モーニンググローリー',
  light_blue: 'ライトブルー',
};
