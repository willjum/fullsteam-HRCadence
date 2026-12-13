// ─── Theme Token Interface ───────────────────────────────────────────────────

export type ThemeId = "dark" | "light" | "dark-hc" | "light-warm" | "dark-rose" | "light-rose";

export interface ThemeTokens {
  id: ThemeId;
  isDark: boolean;
  label: string;

  // ── App shell ────────────────────────────────────────────────────────────
  appBg: string;
  ambientGlow1: string;
  ambientGlow2: string;
  ambientGlow3: string;

  // ── Sidebar ──────────────────────────────────────────────────────────────
  sidebarBg: string;
  sidebarBorderRight: string;
  sidebarTopGlow: string;
  sidebarDivider: string;

  brandName: string;
  brandSub: string;
  navSectionLabel: string;

  navActiveText: string;
  navActiveBg: string;
  navActiveBorder: string;
  navInactiveText: string;
  navActiveIconColor: string;
  navInactiveIconColor: string;
  navActiveBarColor: string;

  navBadgeBg: string;
  navBadgeBorder: string;
  navBadgeText: string;
  navDotBg: string;
  navDotBorder: string;

  portalLinkColor: string;
  portalLinkBorder: string;
  portalLinkHoverBg: string;
  portalLinkHoverColor: string;

  urgentAlertBg: string;
  urgentAlertBorder: string;
  urgentAlertIconColor: string;
  urgentAlertText: string;
  urgentAlertSub: string;

  userWidgetBg: string;
  userWidgetBorder: string;
  userWidgetHoverBg: string;
  userWidgetName: string;
  userWidgetRole: string;
  userWidgetSettings: string;

  collapseColor: string;
  collapseBorder: string;
  collapseHoverBg: string;
  collapseHoverColor: string;
  onlineDotBorder: string;

  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  tooltipSub: string;

  // New request CTA in sidebar
  // HrCadence identity (ember-rose + display face) — see DASHBOARD-REWORK §7
  brandAccent: string;
  brandAccentText: string;
  brandAccentBg: string;
  brandAccentBorder: string;
  displayFont: string;

  ctaBg: string;
  ctaBorder: string;
  ctaIconBg: string;
  ctaIconColor: string;
  ctaText: string;
  ctaHoverBg: string;
  ctaHoverBorder: string;

  // ── Header ───────────────────────────────────────────────────────────────
  headerBg: string;
  headerBorder: string;
  headerTitle: string;
  headerSubtitle: string;

  searchBg: string;
  searchBorder: string;
  searchColor: string;
  searchIconColor: string;
  searchFocusBg: string;
  searchFocusBorder: string;
  searchFocusShadow: string;
  kbdBg: string;
  kbdBorder: string;
  kbdColor: string;

  bellBg: string;
  bellBorder: string;
  bellColor: string;
  bellActiveBg: string;
  bellActiveBorder: string;
  bellActiveColor: string;
  bellHoverBg: string;
  bellHoverColor: string;
  bellBadgeBorder: string;

  headerDivider: string;

  userPillBg: string;
  userPillBorder: string;
  userPillHoverBg: string;
  userPillText: string;
  userPillCaret: string;

  notifBg: string;
  notifBorder: string;
  notifShadow: string;
  notifHeaderBorder: string;
  notifTitle: string;
  notifPendingBadgeBg: string;
  notifPendingBadgeBorder: string;
  notifPendingBadgeColor: string;
  notifMarkRead: string;
  notifUrgentBg: string;
  notifUrgentBorder: string;
  notifUrgentText: string;
  notifItemBorder: string;
  notifItemHoverBg: string;
  notifItemTitle: string;
  notifItemMeta: string;
  notifAvatarBg: string;
  notifAvatarBorder: string;
  notifAvatarColor: string;
  notifViewAll: string;
  notifViewAllHoverBg: string;

  // ── Ops ribbon ───────────────────────────────────────────────────────────
  ribbonBg: string;
  ribbonBorder: string;
  ribbonLiveText: string;
  ribbonDivider: string;
  ribbonPendingValue: string;
  ribbonPendingText: string;
  ribbonUrgentValue: string;
  ribbonUrgentText: string;
  ribbonUpdatedText: string;
  ribbonUpdatedValue: string;
  ribbonOrgText: string;

  // ── Stat cards ───────────────────────────────────────────────────────────
  statCardBg: string;
  statCardBorder: string;
  statCardHoverBg: string;
  statCardHoverBorder: string;
  statCardValue: string;
  statCardLabel: string;
  statCardShadow: string;

  typeNavText: string;
  typeNavSub: string;

  // ── Panels ───────────────────────────────────────────────────────────────
  panelBg: string;
  panelBorder: string;
  panelTitle: string;
  panelCount: string;
  panelHeaderBorder: string;
  panelShadow: string;

  // ── Tabs ─────────────────────────────────────────────────────────────────
  tabBorder: string;
  tabActive: string;
  tabInactive: string;
  tabLine: string;
  tabCountActionActiveBg: string;
  tabCountActionActiveBorder: string;
  tabCountActionActiveColor: string;
  tabCountOtherActiveBg: string;
  tabCountOtherActiveBorder: string;
  tabCountOtherActiveColor: string;
  tabCountInactiveBg: string;
  tabCountInactiveColor: string;

  // ── Sort bar ─────────────────────────────────────────────────────────────
  sortBg: string;
  sortBorder: string;
  sortText: string;

  // ── Filter bar ───────────────────────────────────────────────────────────
  filterBarBorder: string;
  filterIcon: string;
  filterBtnBg: string;
  filterBtnBorder: string;
  filterBtnText: string;
  filterBtnHoverBg: string;
  filterBtnActiveBg: string;
  filterBtnActiveBorder: string;
  filterBtnActiveText: string;
  filterMenuBg: string;
  filterMenuBorder: string;
  filterMenuShadow: string;
  filterMenuText: string;
  filterMenuActiveText: string;
  filterMenuActiveBg: string;
  filterMenuHoverBg: string;
  filterDivider: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  chipRemove: string;
  chipRemoveHover: string;
  clearBg: string;
  clearBorder: string;
  clearText: string;

  selectBg: string;
  selectBorder: string;
  selectColor: string;

  // ── Table header ─────────────────────────────────────────────────────────
  tableBg: string;
  tableBorder: string;
  tableShadow: string;
  tableHeaderBg: string;
  tableHeaderBorder: string;
  tableHeaderText: string;

  // ── Queue rows ───────────────────────────────────────────────────────────
  rowBorder: string;
  rowHoverBg: string;
  rowHoverShadow: string;
  rowSelectedBg: string;
  rowNewBg: string;
  rowAvatarBg: string;
  rowAvatarBorder: string;
  rowAvatarColor: string;
  rowAvatarHoverBg: string;
  rowAvatarHoverBorder: string;
  rowAvatarHoverColor: string;
  rowTitle: string;
  rowTitleSelected: string;
  rowRequester: string;
  rowDot: string;
  rowBranch: string;
  rowAmount: string;
  rowAmountEmpty: string;
  rowAge: string;
  rowChevron: string;
  rowChevronActive: string;
  rowNewTagBg: string;
  rowNewTagBorder: string;
  rowNewTagText: string;
  priorityLowBar: string;

  // ── Quick action buttons (approve / reject) ──────────────────────────────
  approveBtnBg: string;
  approveBtnBorder: string;
  approveBtnColor: string;
  approveBtnHoverBg: string;
  rejectBtnBg: string;
  rejectBtnBorder: string;
  rejectBtnColor: string;
  rejectBtnHoverBg: string;

  // ── Status / Type badge backgrounds (light-aware) ────────────────────────
  badgePendingBg: string;
  badgeApprovedBg: string;
  badgeCompletedBg: string;
  badgeRejectedBg: string;
  badgeTravelBg: string;
  badgeEquipmentBg: string;
  badgeShippingBg: string;
  badgePurchaseBg: string;
  // Hue-matched text for the glass badge backgrounds above — pairing these
  // with the translucent Bg tokens is what makes badges "pop" on dark glass.
  badgePendingText: string;
  badgeApprovedText: string;
  badgeCompletedText: string;
  badgeRejectedText: string;
  badgeTravelText: string;
  badgeEquipmentText: string;
  badgeShippingText: string;
  badgePurchaseText: string;

  // ── Charts (Analytics) ───────────────────────────────────────────────────
  chartTickColor: string;
  chartGridColor: string;
  chartTooltipBg: string;
  chartTooltipBorder: string;
  chartTooltipShadow: string;
  chartTooltipLabel: string;
  chartTooltipText: string;
  chartTooltipValue: string;
  progressTrackBg: string;
  kpiTitle: string;
  kpiSub: string;

  // ── Empty states ─────────────────────────────────────────────────────────
  emptyIconBg: string;
  emptyIconBorder: string;
  emptyTitle: string;
  emptySub: string;

  // ── Workload Mix ─────────────────────────────────────────────────────────
  wlBarBg: string;
  wlRangeBg: string;
  wlRangeBorder: string;
  wlRangeColor: string;
  wlRangeActiveBg: string;
  wlRangeActiveBorder: string;
  wlRangeActiveColor: string;
  wlItemBg: string;
  wlItemBorder: string;
  wlItemHoverBg: string;
  wlItemHoverBorder: string;
  wlItemLabel: string;
  wlItemCount: string;
  wlFilterBg: string;
  wlFilterBorder: string;
  wlFilterText: string;
  wlFilterClear: string;
  wlFilterClearHover: string;
  wlEmpty: string;
  wlTotal: string;

  // ── Ticket Drawer ────────────────────────────────────────────────────────
  drawerBg: string;
  drawerBorder: string;
  drawerShadow: string;
  drawerHeaderBorder: string;
  drawerIdBg: string;
  drawerIdBorder: string;
  drawerIdColor: string;
  drawerTitle: string;
  drawerMeta: string;
  drawerAssignedBg: string;
  drawerAssignedBorder: string;
  drawerAssignedColor: string;
  drawerAmount: string;
  drawerActionBorder: string;
  drawerTabBorder: string;
  drawerTabActive: string;
  drawerTabInactive: string;
  drawerTabLine: string;
  drawerCloseBg: string;
  drawerCloseBorder: string;
  drawerCloseColor: string;
  drawerCloseHoverBg: string;
  drawerCloseHoverColor: string;
  drawerSectionLabel: string;
  drawerDesc: string;
  drawerPillBg: string;
  drawerPillBorder: string;
  drawerPillColor: string;
  drawerPillIcon: string;
  drawerTagBg: string;
  drawerTagBorder: string;
  drawerTagColor: string;
  drawerDetailTableBg: string;
  drawerDetailTableBorder: string;
  drawerDetailRowBorder: string;
  drawerDetailKey: string;
  drawerDetailValue: string;

  // ── Timeline ─────────────────────────────────────────────────────────────
  tlLine: string;
  tlNoteAvatarBg: string;
  tlNoteAvatarBorder: string;
  tlNoteAvatarColor: string;
  tlEmailAvatarBg: string;
  tlEmailAvatarColor: string;
  tlStatusAvatarBg: string;
  tlStatusAvatarColor: string;
  tlAuthor: string;
  tlTime: string;
  tlNoteBg: string;
  tlNoteBorder: string;
  tlNoteText: string;
  tlEmailBg: string;
  tlEmailBorder: string;
  tlEmailSubject: string;
  tlEmailBody: string;
  tlStatusText: string;

  // ── Assign dropdown ──────────────────────────────────────────────────────
  assignMenuBg: string;
  assignMenuBorder: string;
  assignMenuShadow: string;
  assignMenuLabel: string;
  assignMenuMember: string;
  assignMenuMemberHoverBg: string;
  assignMenuAvatarBg: string;
  assignMenuAvatarColor: string;
}

// ─── Dark Theme ──────────────────────────────────────────────────────────────

export const darkTheme: ThemeTokens = {
  id: "dark",
  isDark: true,
  label: "Dark",

  appBg: "#07070f",
  ambientGlow1: "radial-gradient(ellipse, rgba(99,102,241,0.07) 0%, transparent 65%)",
  ambientGlow2: "radial-gradient(ellipse, rgba(139,92,246,0.05) 0%, transparent 65%)",
  ambientGlow3: "radial-gradient(ellipse, rgba(59,130,246,0.03) 0%, transparent 65%)",

  sidebarBg: "rgba(8,8,17,0.97)",
  sidebarBorderRight: "rgba(255,255,255,0.06)",
  sidebarTopGlow: "radial-gradient(ellipse at 50% -20%, rgba(99,102,241,0.12) 0%, transparent 70%)",
  sidebarDivider: "rgba(255,255,255,0.05)",

  brandName: "#fff",
  brandSub: "rgba(255,255,255,0.35)",
  navSectionLabel: "rgba(255,255,255,0.56)",

  navActiveText: "#f2a1a9",
  navActiveBg: "rgba(232,112,123,0.15)",
  navActiveBorder: "rgba(232,112,123,0.2)",
  navInactiveText: "rgba(255,255,255,0.56)",
  navActiveIconColor: "#ee8d96",
  navInactiveIconColor: "rgba(255,255,255,0.4)",
  navActiveBarColor: "#e8707b",

  navBadgeBg: "rgba(251,191,36,0.15)",
  navBadgeBorder: "rgba(251,191,36,0.2)",
  navBadgeText: "#fbbf24",
  navDotBg: "#f59e0b",
  navDotBorder: "rgba(8,8,17,0.97)",

  portalLinkColor: "rgba(255,255,255,0.35)",
  portalLinkBorder: "rgba(255,255,255,0.06)",
  portalLinkHoverBg: "rgba(255,255,255,0.05)",
  portalLinkHoverColor: "rgba(255,255,255,0.55)",

  urgentAlertBg: "rgba(239,68,68,0.08)",
  urgentAlertBorder: "rgba(239,68,68,0.15)",
  urgentAlertIconColor: "#f87171",
  urgentAlertText: "#f87171",
  urgentAlertSub: "rgba(255,255,255,0.3)",

  userWidgetBg: "rgba(255,255,255,0.04)",
  userWidgetBorder: "rgba(255,255,255,0.07)",
  userWidgetHoverBg: "rgba(255,255,255,0.07)",
  userWidgetName: "rgba(255,255,255,0.8)",
  userWidgetRole: "rgba(255,255,255,0.56)",
  userWidgetSettings: "rgba(255,255,255,0.25)",

  collapseColor: "rgba(255,255,255,0.3)",
  collapseBorder: "rgba(255,255,255,0.06)",
  collapseHoverBg: "rgba(255,255,255,0.05)",
  collapseHoverColor: "rgba(255,255,255,0.5)",
  onlineDotBorder: "rgba(8,8,17,0.97)",

  tooltipBg: "rgba(15,15,28,0.98)",
  tooltipBorder: "rgba(255,255,255,0.1)",
  tooltipText: "#fff",
  tooltipSub: "rgba(255,255,255,0.3)",

  brandAccent: "#e8707b",
  brandAccentText: "#f2a1a9",
  brandAccentBg: "rgba(232,112,123,0.12)",
  brandAccentBorder: "rgba(232,112,123,0.3)",
  displayFont: '"Space Grotesk", "Inter", sans-serif',
  ctaBg: "linear-gradient(135deg, rgba(232,112,123,0.2) 0%, rgba(244,114,182,0.15) 100%)",
  ctaBorder: "rgba(232,112,123,0.3)",
  ctaIconBg: "rgba(232,112,123,0.35)",
  ctaIconColor: "#f2a1a9",
  ctaText: "#f2a1a9",
  ctaHoverBg: "linear-gradient(135deg, rgba(232,112,123,0.3) 0%, rgba(244,114,182,0.25) 100%)",
  ctaHoverBorder: "rgba(232,112,123,0.5)",

  headerBg: "rgba(8,8,17,0.85)",
  headerBorder: "rgba(255,255,255,0.06)",
  headerTitle: "#fff",
  headerSubtitle: "rgba(255,255,255,0.56)",

  searchBg: "rgba(255,255,255,0.05)",
  searchBorder: "rgba(255,255,255,0.07)",
  searchColor: "#fff",
  searchIconColor: "rgba(255,255,255,0.25)",
  searchFocusBg: "rgba(255,255,255,0.08)",
  searchFocusBorder: "rgba(99,102,241,0.4)",
  searchFocusShadow: "0 0 0 3px rgba(99,102,241,0.08)",
  kbdBg: "rgba(255,255,255,0.07)",
  kbdBorder: "rgba(255,255,255,0.1)",
  kbdColor: "rgba(255,255,255,0.3)",

  bellBg: "rgba(255,255,255,0.05)",
  bellBorder: "rgba(255,255,255,0.07)",
  bellColor: "rgba(255,255,255,0.45)",
  bellActiveBg: "rgba(255,255,255,0.09)",
  bellActiveBorder: "rgba(255,255,255,0.12)",
  bellActiveColor: "rgba(255,255,255,0.8)",
  bellHoverBg: "rgba(255,255,255,0.09)",
  bellHoverColor: "rgba(255,255,255,0.8)",
  bellBadgeBorder: "rgba(8,8,17,0.97)",

  headerDivider: "rgba(255,255,255,0.08)",

  userPillBg: "rgba(255,255,255,0.05)",
  userPillBorder: "rgba(255,255,255,0.07)",
  userPillHoverBg: "rgba(255,255,255,0.08)",
  userPillText: "rgba(255,255,255,0.65)",
  userPillCaret: "rgba(255,255,255,0.25)",

  notifBg: "rgba(13,13,24,0.98)",
  notifBorder: "rgba(255,255,255,0.1)",
  notifShadow: "0 24px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04)",
  notifHeaderBorder: "rgba(255,255,255,0.06)",
  notifTitle: "#fff",
  notifPendingBadgeBg: "rgba(251,191,36,0.15)",
  notifPendingBadgeBorder: "rgba(251,191,36,0.2)",
  notifPendingBadgeColor: "#fbbf24",
  notifMarkRead: "#818cf8",
  notifUrgentBg: "rgba(239,68,68,0.06)",
  notifUrgentBorder: "rgba(239,68,68,0.1)",
  notifUrgentText: "#f87171",
  notifItemBorder: "rgba(255,255,255,0.04)",
  notifItemHoverBg: "rgba(255,255,255,0.03)",
  notifItemTitle: "rgba(255,255,255,0.85)",
  notifItemMeta: "rgba(255,255,255,0.35)",
  notifAvatarBg: "rgba(99,102,241,0.12)",
  notifAvatarBorder: "rgba(99,102,241,0.15)",
  notifAvatarColor: "#818cf8",
  notifViewAll: "#818cf8",
  notifViewAllHoverBg: "rgba(255,255,255,0.03)",

  ribbonBg: "rgba(255,255,255,0.015)",
  ribbonBorder: "rgba(255,255,255,0.04)",
  ribbonLiveText: "rgba(255,255,255,0.35)",
  ribbonDivider: "rgba(255,255,255,0.07)",
  ribbonPendingValue: "#fbbf24",
  ribbonPendingText: "rgba(255,255,255,0.3)",
  ribbonUrgentValue: "#f87171",
  ribbonUrgentText: "rgba(255,255,255,0.3)",
  ribbonUpdatedText: "rgba(255,255,255,0.3)",
  ribbonUpdatedValue: "rgba(255,255,255,0.5)",
  ribbonOrgText: "rgba(255,255,255,0.2)",

  statCardBg: "rgba(255,255,255,0.025)",
  statCardBorder: "rgba(255,255,255,0.07)",
  statCardHoverBg: "rgba(255,255,255,0.04)",
  statCardHoverBorder: "rgba(255,255,255,0.1)",
  statCardValue: "#fff",
  statCardLabel: "rgba(255,255,255,0.56)",
  statCardShadow: "none",

  typeNavText: "rgba(255,255,255,0.85)",
  typeNavSub: "rgba(255,255,255,0.3)",

  panelBg: "rgba(255,255,255,0.018)",
  panelBorder: "rgba(255,255,255,0.07)",
  panelTitle: "#fff",
  panelCount: "rgba(255,255,255,0.56)",
  panelHeaderBorder: "rgba(255,255,255,0.06)",
  panelShadow: "none",

  tabBorder: "rgba(255,255,255,0.06)",
  tabActive: "#a5b4fc",
  tabInactive: "rgba(255,255,255,0.38)",
  tabLine: "#6366f1",
  tabCountActionActiveBg: "rgba(248,113,113,0.18)",
  tabCountActionActiveBorder: "rgba(248,113,113,0.2)",
  tabCountActionActiveColor: "#f87171",
  tabCountOtherActiveBg: "rgba(99,102,241,0.18)",
  tabCountOtherActiveBorder: "rgba(99,102,241,0.2)",
  tabCountOtherActiveColor: "#a5b4fc",
  tabCountInactiveBg: "rgba(255,255,255,0.07)",
  tabCountInactiveColor: "rgba(255,255,255,0.3)",

  sortBg: "rgba(255,255,255,0.01)",
  sortBorder: "rgba(255,255,255,0.04)",
  sortText: "rgba(255,255,255,0.3)",

  filterBarBorder: "rgba(255,255,255,0.04)",
  filterIcon: "rgba(255,255,255,0.25)",
  filterBtnBg: "rgba(255,255,255,0.04)",
  filterBtnBorder: "rgba(255,255,255,0.08)",
  filterBtnText: "rgba(255,255,255,0.56)",
  filterBtnHoverBg: "rgba(255,255,255,0.08)",
  filterBtnActiveBg: "rgba(99,102,241,0.12)",
  filterBtnActiveBorder: "rgba(99,102,241,0.25)",
  filterBtnActiveText: "#a5b4fc",
  filterMenuBg: "rgba(12,12,20,0.98)",
  filterMenuBorder: "rgba(255,255,255,0.1)",
  filterMenuShadow: "0 16px 40px rgba(0,0,0,0.6)",
  filterMenuText: "rgba(255,255,255,0.6)",
  filterMenuActiveText: "#a5b4fc",
  filterMenuActiveBg: "rgba(99,102,241,0.1)",
  filterMenuHoverBg: "rgba(255,255,255,0.04)",
  filterDivider: "rgba(255,255,255,0.08)",
  chipBg: "rgba(99,102,241,0.12)",
  chipBorder: "rgba(99,102,241,0.22)",
  chipText: "#a5b4fc",
  chipRemove: "rgba(165,180,252,0.6)",
  chipRemoveHover: "#f87171",
  clearBg: "rgba(239,68,68,0.07)",
  clearBorder: "rgba(239,68,68,0.12)",
  clearText: "#f87171",

  selectBg: "rgba(255,255,255,0.07)",
  selectBorder: "rgba(255,255,255,0.1)",
  selectColor: "#fff",

  tableBg: "rgba(255,255,255,0.018)",
  tableBorder: "rgba(255,255,255,0.07)",
  tableShadow: "none",
  tableHeaderBg: "rgba(255,255,255,0.015)",
  tableHeaderBorder: "rgba(255,255,255,0.06)",
  tableHeaderText: "rgba(255,255,255,0.56)",

  rowBorder: "rgba(255,255,255,0.04)",
  rowHoverBg: "rgba(255,255,255,0.038)",
  rowHoverShadow: "0 2px 12px rgba(0,0,0,0.25)",
  rowSelectedBg: "rgba(99,102,241,0.09)",
  rowNewBg: "rgba(99,102,241,0.04)",
  rowAvatarBg: "rgba(99,102,241,0.1)",
  rowAvatarBorder: "rgba(99,102,241,0.12)",
  rowAvatarColor: "#818cf8",
  rowAvatarHoverBg: "rgba(99,102,241,0.18)",
  rowAvatarHoverBorder: "rgba(99,102,241,0.3)",
  rowAvatarHoverColor: "#c7d2fe",
  rowTitle: "#f1f5f9",
  rowTitleSelected: "#e0e7ff",
  rowRequester: "rgba(255,255,255,0.56)",
  rowDot: "rgba(255,255,255,0.15)",
  rowBranch: "rgba(255,255,255,0.5)",
  rowAmount: "rgba(255,255,255,0.8)",
  rowAmountEmpty: "rgba(255,255,255,0.2)",
  rowAge: "rgba(255,255,255,0.35)",
  rowChevron: "rgba(255,255,255,0.15)",
  rowChevronActive: "#818cf8",
  rowNewTagBg: "rgba(99,102,241,0.15)",
  rowNewTagBorder: "rgba(99,102,241,0.25)",
  rowNewTagText: "#a5b4fc",
  priorityLowBar: "#334155",

  approveBtnBg: "rgba(34,197,94,0.12)",
  approveBtnBorder: "rgba(34,197,94,0.2)",
  approveBtnColor: "#4ade80",
  approveBtnHoverBg: "rgba(34,197,94,0.2)",
  rejectBtnBg: "rgba(239,68,68,0.1)",
  rejectBtnBorder: "rgba(239,68,68,0.18)",
  rejectBtnColor: "#f87171",
  rejectBtnHoverBg: "rgba(239,68,68,0.18)",

  badgePendingBg: "rgba(234,179,8,0.1)",
  badgeApprovedBg: "rgba(34,197,94,0.1)",
  badgeCompletedBg: "rgba(99,102,241,0.12)",
  badgeRejectedBg: "rgba(239,68,68,0.1)",
  badgeTravelBg: "rgba(59,130,246,0.1)",
  badgeEquipmentBg: "rgba(168,85,247,0.1)",
  badgeShippingBg: "rgba(20,184,166,0.1)",
  badgePurchaseBg: "rgba(249,115,22,0.1)",
  badgePendingText: "#facc15",
  badgeApprovedText: "#4ade80",
  badgeCompletedText: "#a5b4fc",
  badgeRejectedText: "#f87171",
  badgeTravelText: "#60a5fa",
  badgeEquipmentText: "#c084fc",
  badgeShippingText: "#2dd4bf",
  badgePurchaseText: "#fb923c",

  chartTickColor: "rgba(255,255,255,0.35)",
  chartGridColor: "rgba(255,255,255,0.06)",
  chartTooltipBg: "rgba(15,15,25,0.95)",
  chartTooltipBorder: "rgba(255,255,255,0.1)",
  chartTooltipShadow: "0 8px 32px rgba(0,0,0,0.4)",
  chartTooltipLabel: "rgba(255,255,255,0.5)",
  chartTooltipText: "rgba(255,255,255,0.7)",
  chartTooltipValue: "#fff",
  progressTrackBg: "rgba(255,255,255,0.06)",
  kpiTitle: "#fff",
  kpiSub: "rgba(255,255,255,0.3)",

  emptyIconBg: "rgba(255,255,255,0.04)",
  emptyIconBorder: "rgba(255,255,255,0.07)",
  emptyTitle: "rgba(255,255,255,0.5)",
  emptySub: "rgba(255,255,255,0.56)",

  wlBarBg: "rgba(255,255,255,0.06)",
  wlRangeBg: "rgba(255,255,255,0.04)",
  wlRangeBorder: "transparent",
  wlRangeColor: "rgba(255,255,255,0.4)",
  wlRangeActiveBg: "rgba(99,102,241,0.15)",
  wlRangeActiveBorder: "rgba(99,102,241,0.25)",
  wlRangeActiveColor: "#a5b4fc",
  wlItemBg: "rgba(255,255,255,0.02)",
  wlItemBorder: "rgba(255,255,255,0.05)",
  wlItemHoverBg: "rgba(255,255,255,0.05)",
  wlItemHoverBorder: "rgba(255,255,255,0.1)",
  wlItemLabel: "rgba(255,255,255,0.65)",
  wlItemCount: "rgba(255,255,255,0.5)",
  wlFilterBg: "rgba(99,102,241,0.08)",
  wlFilterBorder: "rgba(99,102,241,0.15)",
  wlFilterText: "#a5b4fc",
  wlFilterClear: "#a5b4fc",
  wlFilterClearHover: "#f87171",
  wlEmpty: "rgba(255,255,255,0.2)",
  wlTotal: "rgba(255,255,255,0.25)",

  drawerBg: "rgba(9,9,18,0.99)",
  drawerBorder: "rgba(255,255,255,0.09)",
  drawerShadow: "-8px 0 32px rgba(0,0,0,0.35)",
  drawerHeaderBorder: "rgba(255,255,255,0.07)",
  drawerIdBg: "rgba(255,255,255,0.05)",
  drawerIdBorder: "rgba(255,255,255,0.08)",
  drawerIdColor: "rgba(255,255,255,0.56)",
  drawerTitle: "#fff",
  drawerMeta: "rgba(255,255,255,0.56)",
  drawerAssignedBg: "rgba(168,85,247,0.1)",
  drawerAssignedBorder: "rgba(168,85,247,0.18)",
  drawerAssignedColor: "#c084fc",
  drawerAmount: "rgba(255,255,255,0.5)",
  drawerActionBorder: "rgba(255,255,255,0.06)",
  drawerTabBorder: "rgba(255,255,255,0.06)",
  drawerTabActive: "#a5b4fc",
  drawerTabInactive: "rgba(255,255,255,0.56)",
  drawerTabLine: "#6366f1",
  drawerCloseBg: "rgba(255,255,255,0.05)",
  drawerCloseBorder: "rgba(255,255,255,0.08)",
  drawerCloseColor: "rgba(255,255,255,0.56)",
  drawerCloseHoverBg: "rgba(255,255,255,0.1)",
  drawerCloseHoverColor: "#fff",
  drawerSectionLabel: "rgba(255,255,255,0.25)",
  drawerDesc: "rgba(255,255,255,0.7)",
  drawerPillBg: "rgba(255,255,255,0.05)",
  drawerPillBorder: "rgba(255,255,255,0.08)",
  drawerPillColor: "rgba(255,255,255,0.55)",
  drawerPillIcon: "rgba(255,255,255,0.25)",
  drawerTagBg: "rgba(255,255,255,0.04)",
  drawerTagBorder: "rgba(255,255,255,0.07)",
  drawerTagColor: "rgba(255,255,255,0.35)",
  drawerDetailTableBg: "rgba(255,255,255,0.02)",
  drawerDetailTableBorder: "rgba(255,255,255,0.07)",
  drawerDetailRowBorder: "rgba(255,255,255,0.05)",
  drawerDetailKey: "rgba(255,255,255,0.56)",
  drawerDetailValue: "rgba(255,255,255,0.75)",

  tlLine: "rgba(255,255,255,0.05)",
  tlNoteAvatarBg: "rgba(99,102,241,0.12)",
  tlNoteAvatarBorder: "rgba(255,255,255,0.08)",
  tlNoteAvatarColor: "#818cf8",
  tlEmailAvatarBg: "rgba(59,130,246,0.1)",
  tlEmailAvatarColor: "#60a5fa",
  tlStatusAvatarBg: "rgba(255,255,255,0.06)",
  tlStatusAvatarColor: "rgba(255,255,255,0.35)",
  tlAuthor: "rgba(255,255,255,0.65)",
  tlTime: "rgba(255,255,255,0.2)",
  tlNoteBg: "rgba(99,102,241,0.07)",
  tlNoteBorder: "rgba(99,102,241,0.12)",
  tlNoteText: "rgba(255,255,255,0.7)",
  tlEmailBg: "rgba(59,130,246,0.05)",
  tlEmailBorder: "rgba(59,130,246,0.1)",
  tlEmailSubject: "#60a5fa",
  tlEmailBody: "rgba(255,255,255,0.5)",
  tlStatusText: "rgba(255,255,255,0.3)",

  assignMenuBg: "rgba(12,12,20,0.98)",
  assignMenuBorder: "rgba(255,255,255,0.1)",
  assignMenuShadow: "0 -12px 32px rgba(0,0,0,0.5)",
  assignMenuLabel: "rgba(255,255,255,0.3)",
  assignMenuMember: "rgba(255,255,255,0.65)",
  assignMenuMemberHoverBg: "rgba(255,255,255,0.04)",
  assignMenuAvatarBg: "rgba(168,85,247,0.12)",
  assignMenuAvatarColor: "#c084fc",
};

// ─── Light Theme ─────────────────────────────────────────────────────────────
// Refined enterprise light: soft off-white surfaces, crisp 1px borders,
// stronger ink contrast on tables/filters, subtle layered shadows.

export const lightTheme: ThemeTokens = {
  id: "light",
  isDark: false,
  label: "Light",

  appBg: "#f3f5f9",
  ambientGlow1: "radial-gradient(ellipse, rgba(99,102,241,0.05) 0%, transparent 65%)",
  ambientGlow2: "radial-gradient(ellipse, rgba(139,92,246,0.03) 0%, transparent 65%)",
  ambientGlow3: "radial-gradient(ellipse, rgba(59,130,246,0.02) 0%, transparent 65%)",

  sidebarBg: "#ffffff",
  sidebarBorderRight: "rgba(15,23,42,0.09)",
  sidebarTopGlow: "radial-gradient(ellipse at 50% -20%, rgba(99,102,241,0.06) 0%, transparent 70%)",
  sidebarDivider: "rgba(15,23,42,0.07)",

  brandName: "#0f172a",
  brandSub: "#94a3b8",
  navSectionLabel: "#475569",

  navActiveText: "#b23c47",
  navActiveBg: "rgba(232,112,123,0.1)",
  navActiveBorder: "rgba(232,112,123,0.26)",
  navInactiveText: "#475569",
  navActiveIconColor: "#b23c47",
  navInactiveIconColor: "#64748b",
  navActiveBarColor: "#c4515d",

  navBadgeBg: "rgba(245,158,11,0.12)",
  navBadgeBorder: "rgba(245,158,11,0.25)",
  navBadgeText: "#b45309",
  navDotBg: "#f59e0b",
  navDotBorder: "#ffffff",

  portalLinkColor: "#64748b",
  portalLinkBorder: "rgba(15,23,42,0.08)",
  portalLinkHoverBg: "rgba(15,23,42,0.04)",
  portalLinkHoverColor: "#334155",

  urgentAlertBg: "rgba(220,38,38,0.07)",
  urgentAlertBorder: "rgba(220,38,38,0.18)",
  urgentAlertIconColor: "#b91c1c",
  urgentAlertText: "#b91c1c",
  urgentAlertSub: "#64748b",

  userWidgetBg: "rgba(15,23,42,0.03)",
  userWidgetBorder: "rgba(15,23,42,0.08)",
  userWidgetHoverBg: "rgba(15,23,42,0.05)",
  userWidgetName: "#0f172a",
  userWidgetRole: "#475569",
  userWidgetSettings: "#94a3b8",

  collapseColor: "#64748b",
  collapseBorder: "rgba(15,23,42,0.07)",
  collapseHoverBg: "rgba(15,23,42,0.04)",
  collapseHoverColor: "#334155",
  onlineDotBorder: "#ffffff",

  tooltipBg: "#0f172a",
  tooltipBorder: "rgba(255,255,255,0.1)",
  tooltipText: "#f1f5f9",
  tooltipSub: "rgba(241,245,249,0.55)",

  brandAccent: "#c4515d",
  brandAccentText: "#b23c47",
  brandAccentBg: "rgba(232,112,123,0.12)",
  brandAccentBorder: "rgba(196,81,93,0.3)",
  displayFont: '"Space Grotesk", "Inter", sans-serif',
  ctaBg: "rgba(232,112,123,0.1)",
  ctaBorder: "rgba(232,112,123,0.3)",
  ctaIconBg: "rgba(232,112,123,0.16)",
  ctaIconColor: "#b23c47",
  ctaText: "#b23c47",
  ctaHoverBg: "rgba(232,112,123,0.16)",
  ctaHoverBorder: "rgba(232,112,123,0.42)",

  headerBg: "rgba(255,255,255,0.92)",
  headerBorder: "rgba(15,23,42,0.09)",
  headerTitle: "#0f172a",
  headerSubtitle: "#475569",

  searchBg: "#ffffff",
  searchBorder: "rgba(15,23,42,0.12)",
  searchColor: "#0f172a",
  searchIconColor: "#94a3b8",
  searchFocusBg: "#ffffff",
  searchFocusBorder: "rgba(99,102,241,0.45)",
  searchFocusShadow: "0 0 0 3px rgba(99,102,241,0.1)",
  kbdBg: "rgba(15,23,42,0.06)",
  kbdBorder: "rgba(15,23,42,0.1)",
  kbdColor: "#64748b",

  bellBg: "#ffffff",
  bellBorder: "rgba(15,23,42,0.1)",
  bellColor: "#475569",
  bellActiveBg: "rgba(15,23,42,0.06)",
  bellActiveBorder: "rgba(15,23,42,0.14)",
  bellActiveColor: "#0f172a",
  bellHoverBg: "rgba(15,23,42,0.05)",
  bellHoverColor: "#0f172a",
  bellBadgeBorder: "#ffffff",

  headerDivider: "rgba(15,23,42,0.1)",

  userPillBg: "#ffffff",
  userPillBorder: "rgba(15,23,42,0.1)",
  userPillHoverBg: "rgba(15,23,42,0.04)",
  userPillText: "#334155",
  userPillCaret: "#94a3b8",

  notifBg: "#ffffff",
  notifBorder: "rgba(15,23,42,0.1)",
  notifShadow: "0 16px 48px rgba(15,23,42,0.14), 0 0 0 1px rgba(15,23,42,0.05)",
  notifHeaderBorder: "rgba(15,23,42,0.07)",
  notifTitle: "#0f172a",
  notifPendingBadgeBg: "rgba(245,158,11,0.1)",
  notifPendingBadgeBorder: "rgba(245,158,11,0.22)",
  notifPendingBadgeColor: "#b45309",
  notifMarkRead: "#4f46e5",
  notifUrgentBg: "rgba(220,38,38,0.05)",
  notifUrgentBorder: "rgba(220,38,38,0.12)",
  notifUrgentText: "#b91c1c",
  notifItemBorder: "rgba(15,23,42,0.06)",
  notifItemHoverBg: "rgba(15,23,42,0.03)",
  notifItemTitle: "#1e293b",
  notifItemMeta: "#64748b",
  notifAvatarBg: "rgba(99,102,241,0.1)",
  notifAvatarBorder: "rgba(99,102,241,0.18)",
  notifAvatarColor: "#4f46e5",
  notifViewAll: "#4f46e5",
  notifViewAllHoverBg: "rgba(99,102,241,0.05)",

  ribbonBg: "rgba(255,255,255,0.7)",
  ribbonBorder: "rgba(15,23,42,0.07)",
  ribbonLiveText: "#475569",
  ribbonDivider: "rgba(15,23,42,0.09)",
  ribbonPendingValue: "#b45309",
  ribbonPendingText: "#64748b",
  ribbonUrgentValue: "#b91c1c",
  ribbonUrgentText: "#64748b",
  ribbonUpdatedText: "#64748b",
  ribbonUpdatedValue: "#334155",
  ribbonOrgText: "#94a3b8",

  statCardBg: "#ffffff",
  statCardBorder: "rgba(15,23,42,0.09)",
  statCardHoverBg: "#fafbff",
  statCardHoverBorder: "rgba(15,23,42,0.14)",
  statCardValue: "#0f172a",
  statCardLabel: "#475569",
  statCardShadow: "0 1px 2px rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.02)",

  typeNavText: "#1e293b",
  typeNavSub: "#64748b",

  panelBg: "#ffffff",
  panelBorder: "rgba(15,23,42,0.09)",
  panelTitle: "#0f172a",
  panelCount: "#475569",
  panelHeaderBorder: "rgba(15,23,42,0.07)",
  panelShadow: "0 1px 2px rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.02)",

  tabBorder: "rgba(15,23,42,0.07)",
  tabActive: "#4338ca",
  tabInactive: "#64748b",
  tabLine: "#4f46e5",
  tabCountActionActiveBg: "rgba(220,38,38,0.1)",
  tabCountActionActiveBorder: "rgba(220,38,38,0.2)",
  tabCountActionActiveColor: "#b91c1c",
  tabCountOtherActiveBg: "rgba(99,102,241,0.1)",
  tabCountOtherActiveBorder: "rgba(99,102,241,0.22)",
  tabCountOtherActiveColor: "#4338ca",
  tabCountInactiveBg: "rgba(15,23,42,0.06)",
  tabCountInactiveColor: "#64748b",

  sortBg: "rgba(15,23,42,0.02)",
  sortBorder: "rgba(15,23,42,0.06)",
  sortText: "#64748b",

  filterBarBorder: "rgba(15,23,42,0.07)",
  filterIcon: "#94a3b8",
  filterBtnBg: "#ffffff",
  filterBtnBorder: "rgba(15,23,42,0.11)",
  filterBtnText: "#475569",
  filterBtnHoverBg: "rgba(15,23,42,0.04)",
  filterBtnActiveBg: "rgba(99,102,241,0.1)",
  filterBtnActiveBorder: "rgba(99,102,241,0.28)",
  filterBtnActiveText: "#4338ca",
  filterMenuBg: "#ffffff",
  filterMenuBorder: "rgba(15,23,42,0.1)",
  filterMenuShadow: "0 8px 32px rgba(15,23,42,0.12)",
  filterMenuText: "#475569",
  filterMenuActiveText: "#4338ca",
  filterMenuActiveBg: "rgba(99,102,241,0.08)",
  filterMenuHoverBg: "rgba(15,23,42,0.04)",
  filterDivider: "rgba(15,23,42,0.08)",
  chipBg: "rgba(99,102,241,0.1)",
  chipBorder: "rgba(99,102,241,0.24)",
  chipText: "#4338ca",
  chipRemove: "rgba(67,56,202,0.55)",
  chipRemoveHover: "#b91c1c",
  clearBg: "rgba(220,38,38,0.07)",
  clearBorder: "rgba(220,38,38,0.16)",
  clearText: "#b91c1c",

  selectBg: "#ffffff",
  selectBorder: "rgba(15,23,42,0.12)",
  selectColor: "#0f172a",

  tableBg: "#ffffff",
  tableBorder: "rgba(15,23,42,0.09)",
  tableShadow: "0 1px 2px rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.02)",
  tableHeaderBg: "#f8fafc",
  tableHeaderBorder: "rgba(15,23,42,0.09)",
  tableHeaderText: "#475569",

  rowBorder: "rgba(15,23,42,0.07)",
  rowHoverBg: "rgba(99,102,241,0.04)",
  rowHoverShadow: "0 1px 4px rgba(15,23,42,0.06)",
  rowSelectedBg: "rgba(99,102,241,0.08)",
  rowNewBg: "rgba(99,102,241,0.03)",
  rowAvatarBg: "rgba(99,102,241,0.1)",
  rowAvatarBorder: "rgba(99,102,241,0.16)",
  rowAvatarColor: "#4f46e5",
  rowAvatarHoverBg: "rgba(99,102,241,0.16)",
  rowAvatarHoverBorder: "rgba(99,102,241,0.28)",
  rowAvatarHoverColor: "#3730a3",
  rowTitle: "#0f172a",
  rowTitleSelected: "#312e81",
  rowRequester: "#475569",
  rowDot: "#cbd5e1",
  rowBranch: "#475569",
  rowAmount: "#0f172a",
  rowAmountEmpty: "#cbd5e1",
  rowAge: "#64748b",
  rowChevron: "#cbd5e1",
  rowChevronActive: "#4f46e5",
  rowNewTagBg: "rgba(99,102,241,0.1)",
  rowNewTagBorder: "rgba(99,102,241,0.22)",
  rowNewTagText: "#4338ca",
  priorityLowBar: "#cbd5e1",

  approveBtnBg: "rgba(34,197,94,0.12)",
  approveBtnBorder: "rgba(34,197,94,0.28)",
  approveBtnColor: "#15803d",
  approveBtnHoverBg: "rgba(34,197,94,0.2)",
  rejectBtnBg: "rgba(239,68,68,0.1)",
  rejectBtnBorder: "rgba(239,68,68,0.26)",
  rejectBtnColor: "#b91c1c",
  rejectBtnHoverBg: "rgba(239,68,68,0.18)",

  badgePendingBg: "rgba(245,158,11,0.14)",
  badgeApprovedBg: "rgba(34,197,94,0.14)",
  badgeCompletedBg: "rgba(99,102,241,0.12)",
  badgeRejectedBg: "rgba(239,68,68,0.12)",
  badgeTravelBg: "rgba(59,130,246,0.12)",
  badgeEquipmentBg: "rgba(168,85,247,0.12)",
  badgeShippingBg: "rgba(20,184,166,0.14)",
  badgePurchaseBg: "rgba(249,115,22,0.13)",
  badgePendingText: "#a16207",
  badgeApprovedText: "#15803d",
  badgeCompletedText: "#4338ca",
  badgeRejectedText: "#b91c1c",
  badgeTravelText: "#1d4ed8",
  badgeEquipmentText: "#7e22ce",
  badgeShippingText: "#0f766e",
  badgePurchaseText: "#c2410c",

  chartTickColor: "#64748b",
  chartGridColor: "rgba(15,23,42,0.08)",
  chartTooltipBg: "#ffffff",
  chartTooltipBorder: "rgba(15,23,42,0.1)",
  chartTooltipShadow: "0 12px 32px rgba(15,23,42,0.14)",
  chartTooltipLabel: "#64748b",
  chartTooltipText: "#475569",
  chartTooltipValue: "#0f172a",
  progressTrackBg: "rgba(15,23,42,0.07)",
  kpiTitle: "#0f172a",
  kpiSub: "#64748b",

  emptyIconBg: "rgba(15,23,42,0.04)",
  emptyIconBorder: "rgba(15,23,42,0.08)",
  emptyTitle: "#475569",
  emptySub: "#475569",

  wlBarBg: "rgba(15,23,42,0.07)",
  wlRangeBg: "rgba(15,23,42,0.04)",
  wlRangeBorder: "transparent",
  wlRangeColor: "#64748b",
  wlRangeActiveBg: "rgba(99,102,241,0.1)",
  wlRangeActiveBorder: "rgba(99,102,241,0.24)",
  wlRangeActiveColor: "#4338ca",
  wlItemBg: "rgba(15,23,42,0.025)",
  wlItemBorder: "rgba(15,23,42,0.08)",
  wlItemHoverBg: "rgba(15,23,42,0.05)",
  wlItemHoverBorder: "rgba(15,23,42,0.12)",
  wlItemLabel: "#334155",
  wlItemCount: "#475569",
  wlFilterBg: "rgba(99,102,241,0.08)",
  wlFilterBorder: "rgba(99,102,241,0.18)",
  wlFilterText: "#4338ca",
  wlFilterClear: "#4338ca",
  wlFilterClearHover: "#b91c1c",
  wlEmpty: "#94a3b8",
  wlTotal: "#64748b",

  drawerBg: "#ffffff",
  drawerBorder: "rgba(15,23,42,0.1)",
  drawerShadow: "-8px 0 32px rgba(15,23,42,0.12)",
  drawerHeaderBorder: "rgba(15,23,42,0.07)",
  drawerIdBg: "rgba(15,23,42,0.05)",
  drawerIdBorder: "rgba(15,23,42,0.09)",
  drawerIdColor: "#475569",
  drawerTitle: "#0f172a",
  drawerMeta: "#475569",
  drawerAssignedBg: "rgba(124,58,237,0.08)",
  drawerAssignedBorder: "rgba(124,58,237,0.2)",
  drawerAssignedColor: "#6d28d9",
  drawerAmount: "#334155",
  drawerActionBorder: "rgba(15,23,42,0.07)",
  drawerTabBorder: "rgba(15,23,42,0.07)",
  drawerTabActive: "#4338ca",
  drawerTabInactive: "#475569",
  drawerTabLine: "#4f46e5",
  drawerCloseBg: "rgba(15,23,42,0.05)",
  drawerCloseBorder: "rgba(15,23,42,0.09)",
  drawerCloseColor: "#475569",
  drawerCloseHoverBg: "rgba(15,23,42,0.09)",
  drawerCloseHoverColor: "#0f172a",
  drawerSectionLabel: "#94a3b8",
  drawerDesc: "#1e293b",
  drawerPillBg: "rgba(15,23,42,0.05)",
  drawerPillBorder: "rgba(15,23,42,0.09)",
  drawerPillColor: "#334155",
  drawerPillIcon: "#64748b",
  drawerTagBg: "rgba(15,23,42,0.04)",
  drawerTagBorder: "rgba(15,23,42,0.08)",
  drawerTagColor: "#475569",
  drawerDetailTableBg: "#f8fafc",
  drawerDetailTableBorder: "rgba(15,23,42,0.09)",
  drawerDetailRowBorder: "rgba(15,23,42,0.06)",
  drawerDetailKey: "#475569",
  drawerDetailValue: "#0f172a",

  tlLine: "rgba(15,23,42,0.09)",
  tlNoteAvatarBg: "rgba(99,102,241,0.1)",
  tlNoteAvatarBorder: "rgba(15,23,42,0.08)",
  tlNoteAvatarColor: "#4f46e5",
  tlEmailAvatarBg: "rgba(59,130,246,0.1)",
  tlEmailAvatarColor: "#2563eb",
  tlStatusAvatarBg: "rgba(15,23,42,0.05)",
  tlStatusAvatarColor: "#64748b",
  tlAuthor: "#334155",
  tlTime: "#94a3b8",
  tlNoteBg: "rgba(99,102,241,0.06)",
  tlNoteBorder: "rgba(99,102,241,0.16)",
  tlNoteText: "#1e293b",
  tlEmailBg: "rgba(59,130,246,0.05)",
  tlEmailBorder: "rgba(59,130,246,0.14)",
  tlEmailSubject: "#2563eb",
  tlEmailBody: "#475569",
  tlStatusText: "#64748b",

  assignMenuBg: "#ffffff",
  assignMenuBorder: "rgba(15,23,42,0.1)",
  assignMenuShadow: "0 -8px 24px rgba(15,23,42,0.12)",
  assignMenuLabel: "#64748b",
  assignMenuMember: "#1e293b",
  assignMenuMemberHoverBg: "rgba(15,23,42,0.04)",
  assignMenuAvatarBg: "rgba(124,58,237,0.1)",
  assignMenuAvatarColor: "#6d28d9",
};

// ─── Dark High Contrast ──────────────────────────────────────────────────────
// Same black shell as Dark, but every muted gray text token is brightened so
// secondary text (requester, branch, meta, timestamps, labels) is comfortably
// readable. Fixes the "gray on black ain't it" low-contrast complaint.
// Derived from darkTheme so it stays in sync with any future shell changes.

export const darkHighContrastTheme: ThemeTokens = {
  ...darkTheme,
  id: "dark-hc",
  label: "Dark High Contrast",

  // sidebar / brand
  brandSub: "rgba(255,255,255,0.62)",
  navSectionLabel: "rgba(255,255,255,0.56)",
  navInactiveText: "rgba(255,255,255,0.72)",
  navInactiveIconColor: "rgba(255,255,255,0.6)",
  portalLinkColor: "rgba(255,255,255,0.62)",
  userWidgetName: "rgba(255,255,255,0.95)",
  userWidgetRole: "rgba(255,255,255,0.6)",
  collapseColor: "rgba(255,255,255,0.6)",

  // header
  headerSubtitle: "rgba(255,255,255,0.64)",
  userPillText: "rgba(255,255,255,0.85)",

  // notifications
  notifItemTitle: "rgba(255,255,255,0.95)",
  notifItemMeta: "rgba(255,255,255,0.62)",

  // ops ribbon
  ribbonLiveText: "rgba(255,255,255,0.6)",
  ribbonPendingText: "rgba(255,255,255,0.58)",
  ribbonUrgentText: "rgba(255,255,255,0.58)",
  ribbonUpdatedText: "rgba(255,255,255,0.58)",
  ribbonUpdatedValue: "rgba(255,255,255,0.78)",
  ribbonOrgText: "rgba(255,255,255,0.5)",

  // stat cards / type nav / panels
  statCardLabel: "rgba(255,255,255,0.68)",
  typeNavText: "rgba(255,255,255,0.95)",
  typeNavSub: "rgba(255,255,255,0.6)",
  panelCount: "rgba(255,255,255,0.56)",

  // tabs / sort / filters / table header
  tabInactive: "rgba(255,255,255,0.62)",
  sortText: "rgba(255,255,255,0.58)",
  filterBtnText: "rgba(255,255,255,0.7)",
  filterMenuText: "rgba(255,255,255,0.78)",
  tableHeaderText: "rgba(255,255,255,0.58)",

  // queue rows
  rowRequester: "rgba(255,255,255,0.62)",
  rowBranch: "rgba(255,255,255,0.72)",
  rowAmount: "rgba(255,255,255,0.92)",
  rowAge: "rgba(255,255,255,0.62)",

  // charts / empty / workload
  kpiSub: "rgba(255,255,255,0.6)",
  emptyTitle: "rgba(255,255,255,0.7)",
  emptySub: "rgba(255,255,255,0.72)",
  wlItemLabel: "rgba(255,255,255,0.85)",
  wlItemCount: "rgba(255,255,255,0.72)",
  wlEmpty: "rgba(255,255,255,0.5)",
  wlTotal: "rgba(255,255,255,0.55)",

  // ticket drawer
  drawerMeta: "rgba(255,255,255,0.6)",
  drawerIdColor: "rgba(255,255,255,0.6)",
  drawerAmount: "rgba(255,255,255,0.72)",
  drawerSectionLabel: "rgba(255,255,255,0.55)",
  drawerDesc: "rgba(255,255,255,0.9)",
  drawerPillColor: "rgba(255,255,255,0.78)",
  drawerTagColor: "rgba(255,255,255,0.62)",
  drawerDetailKey: "rgba(255,255,255,0.6)",
  drawerDetailValue: "rgba(255,255,255,0.92)",

  // timeline
  tlAuthor: "rgba(255,255,255,0.85)",
  tlTime: "rgba(255,255,255,0.5)",
  tlNoteText: "rgba(255,255,255,0.9)",
  tlEmailBody: "rgba(255,255,255,0.75)",
  tlStatusText: "rgba(255,255,255,0.6)",

  // assign menu
  assignMenuLabel: "rgba(255,255,255,0.5)",
  assignMenuMember: "rgba(255,255,255,0.85)",
};

// ─── Warm Light (Paper) ──────────────────────────────────────────────────────
// A warm "paper" take on the light theme: cool grays and pure whites are shifted
// to warm cream/sepia tones, while brand indigo and status colors are preserved.
// Built by transforming lightTheme's values so it tracks future light-theme edits.

function warmify(value: string): string {
  return value
    // surfaces (cool white → warm paper)
    .replaceAll("#fafbff", "#f8f1e3")
    .replaceAll("#f8fafc", "#f4ecdc")
    .replaceAll("#f3f5f9", "#f1e8d6")
    .replaceAll("#ffffff", "#fdf8ee")
    // slate ink scale → warm browns
    .replaceAll("#0f172a", "#2e2820")
    .replaceAll("#1e293b", "#3a3327")
    .replaceAll("#334155", "#4a4234")
    .replaceAll("#475569", "#5c5341")
    .replaceAll("#64748b", "#8a7c63")
    .replaceAll("#94a3b8", "#a99c82")
    .replaceAll("#cbd5e1", "#dccfb6")
    // slate rgba borders/overlays/shadows → warm brown
    .replaceAll("15,23,42", "74,60,38");
}

export const warmLightTheme: ThemeTokens = {
  ...(Object.fromEntries(
    Object.entries(lightTheme).map(([k, v]) =>
      [k, typeof v === "string" ? warmify(v) : v]
    )
  ) as ThemeTokens),
  id: "light-warm",
  isDark: false,
  label: "Warm Light",
  appBg: "#f1e8d6",
};

/** Accent swap: the indigo brand family → rose, leaving every semantic
 *  status/badge hue (amber/green/red/blue/teal/purple/orange) untouched. */
function rosify(value: string): string {
  return value
    // indigo hex scale → rose scale
    .replaceAll("#eef2ff", "#fff1f2")
    .replaceAll("#e0e7ff", "#ffe4e6")
    .replaceAll("#c7d2fe", "#fecdd3")
    .replaceAll("#a5b4fc", "#fda4af")
    .replaceAll("#818cf8", "#fb7185")
    .replaceAll("#6366f1", "#f43f5e")
    .replaceAll("#4f46e5", "#e11d48")
    .replaceAll("#4338ca", "#be123c")
    // indigo rgba triplets → rose
    .replaceAll("99,102,241", "244,63,94")
    .replaceAll("129,140,248", "251,113,133")
    .replaceAll("165,180,252", "253,164,175");
}

export const darkRoseTheme: ThemeTokens = {
  ...(Object.fromEntries(
    Object.entries(darkTheme).map(([k, v]) =>
      [k, typeof v === "string" ? rosify(v) : v]
    )
  ) as ThemeTokens),
  id: "dark-rose",
  isDark: true,
  label: "Dark Rosé",
};

export const lightRoseTheme: ThemeTokens = {
  ...(Object.fromEntries(
    Object.entries(lightTheme).map(([k, v]) =>
      [k, typeof v === "string" ? rosify(v) : v]
    )
  ) as ThemeTokens),
  id: "light-rose",
  isDark: false,
  label: "Light Rosé",
};

export const THEMES: Record<ThemeId, ThemeTokens> = {
  dark: darkTheme,
  light: lightTheme,
  "dark-hc": darkHighContrastTheme,
  "light-warm": warmLightTheme,
  "dark-rose": darkRoseTheme,
  "light-rose": lightRoseTheme,
};
