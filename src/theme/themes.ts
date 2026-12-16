// Each appearance supplies a complete surface and status palette. Keep the
// component tokens stable so future tools can share the same controls.
export type ThemeId = "dark" | "light";
type Pair = [background: string, foreground: string];
interface Palette {
  id: ThemeId;
  label: string;
  isDark: boolean;
  canvas: string;
  rail: string;
  surface: string;
  raised: string;
  inset: string;
  line: string;
  strongLine: string;
  ink: string;
  muted: string;
  soft: string;
  accent: string;
  accentInk: string;
  accentWash: string;
  accentLine: string;
  action: Pair;
  amber: Pair;
  green: Pair;
  red: Pair;
  blue: Pair;
  teal: Pair;
  violet: Pair;
  orange: Pair;
}

function createTheme(p: Palette) {
  const shadow = p.isDark ? "0 1px 3px rgb(0 0 0 / .12)" : "0 1px 3px rgb(23 29 36 / .045)";
  const floating = p.isDark ? "0 16px 54px rgb(0 0 0 / .4)" : "0 16px 54px rgb(24 28 34 / .14)";
  const redLine = `color-mix(in srgb, ${p.red[1]} 26%, transparent)`;
  return {
    id: p.id, label: p.label, isDark: p.isDark,
    displayFont: '"Space Grotesk", "Inter", sans-serif',
    appBg: p.canvas, sidebarBg: p.rail, sidebarBorderRight: p.line, sidebarDivider: p.line,
    navSectionLabel: p.muted, navActiveText: p.accentInk, navActiveBg: p.accentWash,
    navActiveBorder: "transparent", navInactiveText: p.muted, navActiveBarColor: p.accent,
    navBadgeBg: p.inset, navBadgeBorder: p.line, navBadgeText: p.ink,
    portalLinkColor: p.muted, urgentAlertBg: p.red[0], urgentAlertBorder: redLine,
    urgentAlertIconColor: p.red[1], urgentAlertText: p.red[1],
    userWidgetName: p.ink, userWidgetRole: p.muted, collapseBorder: p.line,
    brandAccent: p.accent, brandAccentText: p.accentInk, brandAccentBg: p.accentWash,
    brandAccentBorder: p.accentLine,
    ctaBg: p.action[0], ctaText: p.action[1], ctaBorder: p.action[0],
    headerBg: `color-mix(in srgb, ${p.canvas} 88%, transparent)`,
    headerBorder: p.line, headerTitle: p.ink, headerSubtitle: p.muted,
    searchBg: p.surface, searchBorder: p.line, searchColor: p.ink,
    notifBg: p.raised, notifBorder: p.strongLine, notifShadow: floating, notifItemHoverBg: p.soft,
    statCardBg: p.surface, statCardBorder: p.line, statCardHoverBg: p.soft,
    statCardHoverBorder: p.strongLine, statCardValue: p.ink, statCardLabel: p.muted, statCardShadow: shadow,
    panelBg: p.surface, panelBorder: p.line, panelTitle: p.ink, panelCount: p.muted,
    panelHeaderBorder: p.line, panelShadow: shadow,
    filterIcon: p.muted, filterBtnBg: p.surface, filterBtnBorder: p.strongLine, filterBtnText: p.muted,
    filterBtnActiveBg: p.accentWash, filterBtnActiveBorder: p.accentLine, filterBtnActiveText: p.accentInk,
    filterDivider: p.line, chipBg: p.accentWash, chipBorder: p.accentLine, chipText: p.accentInk,
    chipRemove: p.accentInk, clearBg: p.red[0], clearBorder: redLine, clearText: p.red[1],
    selectBg: p.surface, selectBorder: p.strongLine, selectColor: p.ink,
    tableHeaderBg: p.inset, tableHeaderText: p.muted, rowBorder: p.line, rowHoverBg: p.soft,
    rowSelectedBg: p.accentWash, rowAvatarBg: p.inset, rowAvatarBorder: p.line, rowAvatarColor: p.ink,
    rowTitle: p.ink, rowTitleSelected: p.accentInk, rowRequester: p.muted,
    approveBtnBg: p.green[0], approveBtnBorder: `color-mix(in srgb, ${p.green[1]} 30%, transparent)`,
    approveBtnColor: p.green[1], rejectBtnBg: p.red[0], rejectBtnBorder: redLine, rejectBtnColor: p.red[1],
    badgePendingBg: p.amber[0], badgePendingText: p.amber[1],
    badgeApprovedBg: p.green[0], badgeApprovedText: p.green[1],
    badgeCompletedBg: p.blue[0], badgeCompletedText: p.blue[1],
    badgeRejectedBg: p.red[0], badgeRejectedText: p.red[1],
    badgeTravelBg: p.blue[0], badgeTravelText: p.blue[1],
    badgeEquipmentBg: p.violet[0], badgeEquipmentText: p.violet[1],
    badgeShippingBg: p.teal[0], badgeShippingText: p.teal[1],
    badgePurchaseBg: p.orange[0], badgePurchaseText: p.orange[1],
    chartTickColor: p.muted, progressTrackBg: p.inset,
    emptyIconBg: p.inset, emptyIconBorder: p.line, emptyTitle: p.ink, emptySub: p.muted,
    drawerBg: p.raised, drawerBorder: p.strongLine, drawerShadow: floating, drawerHeaderBorder: p.line,
    drawerIdBg: p.inset, drawerTitle: p.ink, drawerMeta: p.muted, drawerActionBorder: p.line,
    drawerCloseBg: p.inset, drawerCloseBorder: p.line, drawerCloseColor: p.muted,
    drawerDesc: p.ink, drawerPillIcon: p.muted, drawerDetailKey: p.muted, drawerDetailValue: p.ink,
  };
}

export type ThemeTokens = ReturnType<typeof createTheme>;

export const THEMES: Record<ThemeId, ThemeTokens> = {
  dark: createTheme({
    id: "dark", label: "Graphite", isDark: true,
    canvas: "#101113", rail: "#161719", surface: "#1A1C1F", raised: "#222428",
    inset: "#2A2D31", soft: "#24272B", line: "#2D3034", strongLine: "#43474D",
    ink: "#F5F5F4", muted: "#AEB3BB",
    accent: "#F28896", accentInk: "#FFAABA", accentWash: "#35262D", accentLine: "#794452",
    action: ["#F995A2", "#2A111A"],
    amber: ["#382E20", "#F0C080"], green: ["#1B342D", "#80D5B0"], red: ["#432323", "#FF8A7C"],
    blue: ["#202F42", "#A0C6FC"], teal: ["#183639", "#7CD4D2"], violet: ["#302941", "#C8B5EE"],
    orange: ["#3B2B21", "#FFB27A"],
  }),
  light: createTheme({
    id: "light", label: "Porcelain", isDark: false,
    canvas: "#F7F8F9", rail: "#FFFFFF", surface: "#FFFFFF", raised: "#FFFFFF",
    inset: "#EEF0F2", soft: "#F3F5F6", line: "#E1E4E7", strongLine: "#CDD2D8",
    ink: "#1D2127", muted: "#57616C",
    accent: "#CB465F", accentInk: "#A83049", accentWash: "#FCECEF", accentLine: "#E8B6BF",
    action: ["#F997A4", "#32101B"],
    amber: ["#FFF3DC", "#855007"], green: ["#E4F6EE", "#186446"], red: ["#FEECEC", "#AA302F"],
    blue: ["#E9F1FC", "#285890"], teal: ["#DFF4F3", "#166664"], violet: ["#F1ECFD", "#644190"],
    orange: ["#FFF0E4", "#974308"],
  }),
};
