export const classicQuotePanel = {
  borderColor: "#cfe3fa", borderTop: "1px solid #cfe3fa", bgcolor: "#fff", boxShadow: "0 8px 22px #1734570d",
};

export const classicQuoteButton = { minHeight: 44, borderRadius: 2, textTransform: "none", fontWeight: 800 };

export const quoteDialogLayout = {
  position: "fixed", inset: 0,
  "& .MuiDialog-container": {
    display: "grid", placeItems: "center", boxSizing: "border-box", width: "100%", height: "100%",
    p: { xs: 1.5, sm: 3 }, minWidth: 0, minHeight: 0,
    gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: "minmax(0, 1fr)",
  },
  "& .MuiDialog-paper": {
    display: "flex", flexDirection: "column", boxSizing: "border-box", m: 0, width: "100%", minWidth: 0, minHeight: 0,
    maxHeight: "100%", overflow: "hidden", borderRadius: { xs: 2, sm: 3 },
  },
  "& .MuiDialog-paper > form": { display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: 0, minWidth: 0 },
  "& .MuiDialogTitle-root": { flexShrink: 0, px: { xs: 1.5, sm: 2.5 }, py: 1.5, overflowWrap: "anywhere" },
  "& .MuiDialogContent-root": {
    flex: "1 1 auto", minHeight: 0, minWidth: 0, px: { xs: 1.5, sm: 2.5 }, py: 1.5,
    overflowX: "hidden", overflowY: "auto", overflowWrap: "anywhere", overscrollBehavior: "contain",
  },
  "& .MuiDialogActions-root": {
    display: { xs: "grid", sm: "flex" }, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", flexShrink: 0,
    flexWrap: "wrap", p: 1.5, gap: 0.75, "& > :not(:first-of-type)": { ml: 0 },
    "& .MuiButton-root": { whiteSpace: "normal", minWidth: 0, lineHeight: 1.2, minHeight: 44 },
  },
};

export const classicQuoteDialog = [quoteDialogLayout, {
  "& .MuiDialog-paper": classicQuotePanel,
  "& .MuiDialogContent-root": { bgcolor: "#f5f8fb" },
  "& .MuiButton-root": classicQuoteButton,
  "& .MuiOutlinedInput-root": { bgcolor: "#fff", borderRadius: 2 },
}];

export const classicQuoteDialogTitle = {
  display: "flex", alignItems: "center", gap: 1, bgcolor: "#fff", color: "#172033",
  borderBottom: "1px solid #cfe3fa", fontWeight: 900, px: { xs: 1.5, sm: 2.5 },
  "& .MuiSvgIcon-root": { color: "primary.main", flexShrink: 0 },
};

export const classicQuoteFilter = {
  "& .MuiInputLabel-root, & .MuiInputLabel-root.Mui-focused": { color: "#fdd835" },
  "& .MuiOutlinedInput-root": { bgcolor: "#1a1a1a", color: "#fff", borderRadius: "12px",
    "& fieldset, &:hover fieldset, &.Mui-focused fieldset": { borderColor: "#fff" },
  },
  "& .MuiSvgIcon-root": { color: "#fff" },
  "& input[type=month]": { colorScheme: "dark" },
};
