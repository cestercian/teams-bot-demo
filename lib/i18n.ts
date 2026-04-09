export type Lang = "en" | "ja";

const ui = {
  appName: { en: "HIT Database", ja: "HITデータベース" },
  appSub: { en: "HIT Sample Database — Centralized Knowledge Base", ja: "HITサンプルデータベース — 統合ナレッジベース" },
  live: { en: "Live", ja: "接続中" },
  notConfigured: { en: "Not configured", ja: "未接続" },
  search: { en: "Search by client, industry, title…", ja: "顧客名・業種・タイトルで検索…" },
  newEntry: { en: "+ New", ja: "+ 新規" },
  seed: { en: "Seed", ja: "サンプル" },
  wipe: { en: "Wipe", ja: "全削除" },
  wipeConfirm: { en: "Wipe all entries and proposals?", ja: "全てのエントリと提案を削除しますか？" },
  noEntries: { en: "No entries yet. Click Seed to load demo data.", ja: "エントリがありません。サンプルを読み込んでください。" },
  noVisible: { en: "No entries visible to this role.", ja: "このロールには表示可能なエントリがありません。" },
  hiddenCount: { en: (n: number) => `${n} entr${n === 1 ? "y" : "ies"} hidden from this role`, ja: (n: number) => `${n}件がこのロールには非表示` },
  roleAccess: { en: "Role Access", ja: "ロール別アクセス" },
  salesDesc: { en: "Public only", ja: "公開のみ" },
  managerDesc: { en: "Public + Internal", ja: "公開 + 社内限定" },
  adminDesc: { en: "Everything", ja: "すべて" },
  proposals: { en: "Proposal History", ja: "提案履歴" },
  noProposals: { en: "No proposals yet.", ja: "提案がありません。" },
  proposalCount: { en: (n: number) => `${n} proposal${n > 1 ? "s" : ""}`, ja: (n: number) => `${n}件の提案` },
  demoTip: { en: "Demo Tip", ja: "デモのヒント" },
  demoTipText: { en: "Switch roles to show how the same data reveals or hides itself based on permission labels.", ja: "ロールを切り替えると、同じデータが権限ラベルに基づいて表示・非表示されます。" },
  title: { en: "Title", ja: "タイトル" },
  client: { en: "Client", ja: "顧客" },
  industry: { en: "Industry", ja: "業種" },
  summary: { en: "Summary", ja: "概要" },
  saveEntry: { en: "Save entry", ja: "保存" },
  capturedBy: { en: "Captured by", ja: "記録者" },
  visibleTo: { en: "visible to", ja: "閲覧可能" },
  public: { en: "Public", ja: "公開" },
  internal: { en: "Internal", ja: "社内限定" },
  restricted: { en: "Restricted", ja: "制限付き" },
  sales: { en: "Sales", ja: "営業" },
  manager: { en: "Manager", ja: "マネージャー" },
  admin: { en: "Admin", ja: "管理者" },
  dashboard: { en: "Dashboard", ja: "ダッシュボード" },
  entries: { en: "Entries", ja: "エントリ" },
  analytics: { en: "Analytics", ja: "分析" },
  settings: { en: "Settings", ja: "設定" },
  totalEntries: { en: "Total Entries", ja: "全エントリ数" },
  visibleEntries: { en: "Visible", ja: "表示可能" },
  hiddenEntries: { en: "Hidden", ja: "非表示" },
  recentActivity: { en: "Recent Activity", ja: "最近のアクティビティ" },
  won: { en: "Won", ja: "受注" },
  lost: { en: "Lost", ja: "失注" },
  pending: { en: "Pending", ja: "検討中" },
  memo: { en: "memo", ja: "メモ" },
  audio: { en: "audio", ja: "音声" },
  manual: { en: "manual", ja: "手動" },
  teams: { en: "teams", ja: "Teams" },
} as const;

type UiKey = keyof typeof ui;
type UiVal<K extends UiKey> = (typeof ui)[K]["en"];

export function t(key: UiKey, lang: Lang): UiVal<typeof key> {
  return ui[key][lang] as UiVal<typeof key>;
}

export const ENTRY_TRANSLATIONS: Record<string, { title: string; summary: string; client: string; industry: string; fields?: Record<string, string> }> = {
  "Acme Corp — Q2 expansion interest": {
    title: "Acme Corp — 第2四半期の拡大関心",
    client: "Acme Corp",
    industry: "小売",
    summary: "CTOがQ3までにAPACで3つの新倉庫を計画していると言及。オートメーション提案に前向き。",
    fields: { "連絡先": "ジョン・パーク（CTO）", "予算目安": "1億4400万円", "次のステップ": "来週フォローアップ" },
  },
  "Globex — signed renewal": {
    title: "Globex — 契約更新締結",
    client: "Globex",
    industry: "製造",
    summary: "2年契約を更新。公開事例として紹介可能。",
    fields: { "契約額": "年間5,760万円", "事例掲載": "可" },
  },
  "Initech — internal politics": {
    title: "Initech — 社内政治問題",
    client: "Initech",
    industry: "金融",
    summary: "VP Opsが当社チャンピオンとの個人的対立により取引をブロック中。絶対に外部共有禁止。",
    fields: { "ブロッカー": "VP Ops", "チャンピオン": "エンジニアリング部長", "リスク": "高" },
  },
  "Umbrella Health — pilot kickoff": {
    title: "Umbrella Health — パイロット開始",
    client: "Umbrella Health",
    industry: "ヘルスケア",
    summary: "6週間のパイロットが月曜開始。成功基準：受付時間30%短縮。",
    fields: { "開始日": "2026-04-13", "KPI": "受付時間-30%" },
  },
  "Stark Industries — case study published": {
    title: "Stark Industries — 事例公開済み",
    client: "Stark Industries",
    industry: "製造",
    summary: "共同事例がサイト上で公開中。見込み客と自由に共有可能。",
  },
  "Wayne Enterprises — pricing leak concern": {
    title: "Wayne Enterprises — 価格情報漏洩の懸念",
    client: "Wayne Enterprises",
    industry: "コングロマリット",
    summary: "法務が競合他社に価格表が見られた可能性を指摘。配布を制限。",
    fields: { "法務チケット": "LEG-4421", "ステータス": "審査中" },
  },
  "Hooli — expansion to EU": {
    title: "Hooli — EU進出",
    client: "Hooli",
    industry: "テクノロジー",
    summary: "ドイツとフランスに拡大予定。ローカライズされたオンボーディングを希望。",
    fields: { "地域": "ドイツ、フランス", "スケジュール": "2026年Q3" },
  },
  "Pied Piper — new logo win": {
    title: "Pied Piper — 新規顧客獲得",
    client: "Pied Piper",
    industry: "テクノロジー",
    summary: "ARR 2,640万円で成約。来週の公式発表OK。",
  },
};

export const PROPOSAL_TRANSLATIONS: Record<string, { title: string; client: string; industry: string }> = {
  "Warehouse automation v1": { title: "倉庫オートメーション v1", client: "Acme Corp", industry: "小売" },
  "POS modernization": { title: "POSモダナイゼーション", client: "Acme Corp", industry: "小売" },
  "IoT monitoring": { title: "IoTモニタリング", client: "Globex", industry: "製造" },
  "Data platform": { title: "データプラットフォーム", client: "Hooli", industry: "テクノロジー" },
  "Risk dashboard": { title: "リスクダッシュボード", client: "Initech", industry: "金融" },
  "Patient intake AI": { title: "患者受付AI", client: "Umbrella Health", industry: "ヘルスケア" },
};
