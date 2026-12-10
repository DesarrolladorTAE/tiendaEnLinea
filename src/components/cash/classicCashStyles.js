import { classicProductAction } from "../POS/ClassicProductCard";
import { posClassicSectionHeader, posSectionIcon } from "../POS/posSectionStyles";

export const classicCashAccent = "#2647a5";
const classicBorder = "#cfe0f5";

export const classicCashCard = {
  borderRadius: 4,
  border: `1px solid ${classicBorder}`,
  bgcolor: "#fff",
  boxShadow: "0 8px 24px rgba(38,71,165,.08)",
  minWidth: 0,
};

export const classicCashHeader = {
  ...posClassicSectionHeader,
  ...classicCashCard,
  mb: 0,
  background: "linear-gradient(125deg, #e8f2fe, #f9fcff)",
  borderTop: `3px solid ${classicCashAccent}`,
};

export const classicCashIcon = {
  ...posSectionIcon,
  bgcolor: "#e3edfd",
  color: classicCashAccent,
};

export const classicCashPrimary = {
  ...classicProductAction,
  minHeight: 44,
  bgcolor: classicCashAccent,
  color: "#fff",
  boxShadow: "none",
  "&:hover": { bgcolor: "#1c3784", boxShadow: "none" },
};

export const classicCashOutline = {
  ...classicProductAction,
  minHeight: 44,
  bgcolor: "#fff",
  color: classicCashAccent,
  borderColor: "#b7ccea",
  "&:hover": { bgcolor: "#edf5ff", borderColor: classicCashAccent },
};

export const classicCashInset = {
  p: 1.5,
  minWidth: 0,
  bgcolor: "#f2f7ff",
  border: `1px solid ${classicBorder}`,
  borderRadius: 2.5,
};
