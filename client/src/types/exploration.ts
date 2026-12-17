import type { OptionValue } from './interface';

export type ExplorationCategory = 'explore' | 'activity' | 'claim';

export const explorationFeatures = [
  {
    key: 'AssistDialogue',
    category: 'explore' as ExplorationCategory,
    label: '自動会話',
    description: '会話吹き出しを検出すると自動で会話を進め、設定に従って選択肢を選びます。',
    defaultValue: true,
  },
  {
    key: 'AssistPickup',
    category: 'explore' as ExplorationCategory,
    label: '自動拾得',
    description: '「[F] 拾う / 採集 / 収穫」表示を検出すると自動で操作キーを押します（NPC会話の誤操作を防止）。',
    defaultValue: false,
  },
  {
    key: 'AssistAutoJump',
    category: 'explore' as ExplorationCategory,
    label: '自動ジャンプ',
    description: '移動中に低い障害物や草むらで右側の黄色いジャンプ表示が出ると自動でスペースを押して飛び越えます。',
    defaultValue: false,
  },
  {
    key: 'AssistAutoSprint',
    category: 'explore' as ExplorationCategory,
    label: '自動ダッシュ',
    description: 'ゲームが前面にある際、移動中に右下のダッシュアイコンを認識して自動で Shift ダッシュします。',
    defaultValue: false,
  },
  {
    key: 'AssistAutoEat',
    category: 'explore' as ExplorationCategory,
    label: '自動食事',
    description: 'スタミナが 0 でクイック料理を設定している場合、自動で Z を押して食事します。未設定時はスキップします。',
    defaultValue: false,
  },
  {
    key: 'AssistFishing',
    category: 'activity' as ExplorationCategory,
    label: '自動釣り上げ',
    description: '手動キャスティング後にアタリ表示を監視し、自動で左クリック長押し＆赤ライン回避で釣り上げます（バックグラウンド対応）。',
    defaultValue: false,
  },
  {
    key: 'AssistAutoCatch',
    category: 'activity' as ExplorationCategory,
    label: '自動潮干狩り',
    description: '潮干狩り用トングを装備中に黄色の捕獲アイコンが表示されると自動で左クリックして捕獲します。',
    defaultValue: false,
  },
  {
    key: 'AssistAutoBug',
    category: 'activity' as ExplorationCategory,
    label: '自動虫取り',
    description: '虫取り網を装備中に黄色の蝶アイコンが表示されると自動で左クリックして捕獲します。',
    defaultValue: false,
  },
  {
    key: 'AssistHarvestStats',
    category: 'activity' as ExplorationCategory,
    label: '常驻收获统计',
    description: '常驻监测左侧获得提示与焕彩对白，自动记录手动或辅助获得的钓鱼、赶海与捕虫收获。',
    defaultValue: true,
  },
  {
    key: 'AssistRhythm',
    category: 'activity' as ExplorationCategory,
    label: '自動リズムチャレンジ',
    description: 'リズムチャレンジ参加時、司会の動きを視覚認識してテンポに合わせて自動でキーを押します（音声不要）。',
    defaultValue: false,
  },
  {
    key: 'AssistCooking',
    category: 'activity' as ExplorationCategory,
    label: '料理アシスト',
    description: '料理時に Esc で演出をスキップし、「アイテムゲット」画面を自動で閉じます（マウスを奪いません）。',
    defaultValue: false,
  },
  {
    key: 'AssistCrafting',
    category: 'activity' as ExplorationCategory,
    label: '辅助制作',
    description: '手工制作确认后自动按 Esc 跳过制作动画并点「继续制作」回到图桌列表，不误伤其他过场。',
    defaultValue: false,
  },
  {
    key: 'AssistFootprints',
    category: 'claim' as ExplorationCategory,
    label: 'ルミートレイル自動受取',
    description: 'トレイルノートを手動で開いた際、受取可能な報酬を自動で受け取ります（完了後に画面を閉じません）。',
    defaultValue: false,
  },
  {
    key: 'AssistEncyclopedia',
    category: 'claim' as ExplorationCategory,
    label: '万象フォリオ自動受取',
    description: '万象フォリオやカテゴリページを手動で開いた際、オレンジ色のギフト印と収集度報酬を自動で受け取ります。',
    defaultValue: false,
  },
] as const;

export type ExplorationFeature = typeof explorationFeatures[number]['key'];
export type ExplorationSettings = Record<ExplorationFeature, boolean>;
export const EXPLORATION_INSTANCE_ID = 'maapetit-exploration';

export function normalizeExplorationSettings(
  saved?: Partial<ExplorationSettings>,
  legacy?: Record<string, OptionValue>,
): ExplorationSettings {
  return Object.fromEntries(explorationFeatures.map(({ key, defaultValue }) => {
    const old = legacy?.[key];
    const value = typeof saved?.[key] === 'boolean' ? saved[key]
      : old?.type === 'switch' ? old.value
      : old?.type === 'select' ? old.caseName === 'Yes' : defaultValue;
    return [key, value];
  })) as ExplorationSettings;
}
