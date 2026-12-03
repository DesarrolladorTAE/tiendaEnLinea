import React from "react";
import { Accordion, AccordionDetails, AccordionSummary, Avatar, Stack, Typography } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

export default function AccountSection({ id, title, icon: Icon, expanded, onChange, children }) {
  return (
    <Accordion square disableGutters elevation={0} expanded={expanded} onChange={onChange}
      sx={{ borderRadius: "14px", border: 1, borderColor: "divider", bgcolor: "background.paper", overflow: "hidden",
        "&::before": { display: "none" } }}>
      <AccordionSummary id={`${id}-heading`} aria-controls={`${id}-content`} expandIcon={<ExpandMoreIcon />}
        sx={{ minHeight: 64, px: { xs: 1.5, sm: 2 }, "& .MuiAccordionSummary-content": { m: 0 } }}>
        <Stack direction="row" alignItems="center" gap={1.5}>
          <Avatar sx={{ width: 36, height: 36, bgcolor: "action.selected", color: "primary.main" }}><Icon fontSize="small" /></Avatar>
          <Typography component="h2" fontWeight={800} fontSize={{ xs: 16, md: 18 }}>{title}</Typography>
        </Stack>
      </AccordionSummary>
      <AccordionDetails sx={{ px: { xs: 1.5, sm: 2 }, pt: 0, pb: 2 }}>
        {children}
      </AccordionDetails>
    </Accordion>
  );
}
