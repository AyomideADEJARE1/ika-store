// Small control icons, drawn in one stroke weight to match the shop's other icons (cart, search, pin).
const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, "aria-hidden": true };

export const CloseIcon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} {...base}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const MinusIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} {...base}><path d="M5 12h14" /></svg>
);
export const PlusIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} {...base}><path d="M12 5v14M5 12h14" /></svg>
);
