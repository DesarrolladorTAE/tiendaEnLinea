import React from "react";
import LocalPhoneIcon from "@mui/icons-material/LocalPhone";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import { Box } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";

const iconMap = {
  1: <LocalPhoneIcon sx={{ fontSize: 18 }} />,
  2: <AutorenewIcon sx={{ fontSize: 18 }} />,
  3: <DoneAllIcon sx={{ fontSize: 18 }} />,
};

const RecargaStepIcon = (props) => {
  const { active, completed, icon } = props;
  const { palette } = useTheme();
  const color = completed ? palette.success.main : active ? palette.primary.main : palette.text.secondary;
  const ring = alpha(color, 0.3);

  return (
    <Box
      sx={{
        width: 34,
        height: 34,
        borderRadius: "50%",
        display: "grid",
        placeItems: "center",
        color,
        backgroundColor: alpha(color, 0.13),
        boxShadow: `0 14px 30px ${ring}`,
        border: `1px solid ${ring}`,
        transition: "transform .18s ease",
        transform: active ? "translateY(-1px)" : "none",
      }}
    >
      {iconMap[icon]}
    </Box>
  );
};

export default RecargaStepIcon;
