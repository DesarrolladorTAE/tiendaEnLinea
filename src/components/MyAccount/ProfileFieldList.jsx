import React from "react";
import { Box, Typography } from "@mui/material";

export default function ProfileFieldList({ rows }) {
  return (
    <Box component="dl" sx={{ m: 0 }}>
      {rows.map(({ label, value, editor, id }) => (
        <Box key={label} sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "minmax(135px, 1fr) minmax(0, 2fr)" },
          alignItems: "center", gap: { xs: 0.5, sm: 2 }, py: 1.25, borderTop: 1, borderColor: "divider" }}>
          <Typography component="dt" variant="body2" color="text.secondary" id={editor ? `${id}-label` : undefined}>
            {editor ? <label htmlFor={id}>{label}</label> : label}
          </Typography>
          <Box component="dd" sx={{ m: 0, minWidth: 0, overflowWrap: "anywhere" }}>
            {editor ?? <Typography variant="body2" fontWeight={750}>{value == null || value === "" ? "No registrado" : value}</Typography>}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
