// Konstanta [default] Bagian 1 — Tampilan & Layout
export const UI_DEFAULTS = {
  PC_BREAKPOINT_PX: 960,
  PC_WIDE_BREAKPOINT_PX: 1320,
  PC_SIDEBAR_WIDTH_PX: 268,
  PC_CONTENT_COLUMNS: 2,
  PC_WIDE_COLUMNS: 3,
  PC_STATUS_ALWAYS_VISIBLE: true,
  ICON_GRID_SIZE: 12,
  MODAL_SINGLE_MODE: true
};

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
}
