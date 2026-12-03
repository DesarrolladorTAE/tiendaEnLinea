import React from "react";
import { Avatar, Box, IconButton, Stack, TableCell, TableRow, Tooltip, Typography } from "@mui/material";
import { DeleteOutline, EditOutlined } from "@mui/icons-material";
import { avatarSrc } from "../account/avatar.mjs";
import { moneyMXN } from "../../layouts/panelTheme";

export function agentName(agent) {
  return agent.nombre_completo || [agent.name || agent.nombre, agent.apellidos].filter(Boolean).join(" ") || "Agente";
}

export function agentBalance(agent) {
  const balance = agent.saldo ?? agent.saldo_asignado;
  return balance == null || balance === "" || !Number.isFinite(Number(balance)) ? null : Number(balance);
}

export const agentCode = (agent) => agent.codigo || agent.password || null;

export default function AgenteCard({ agente, onEdit, onDelete }) {
  const name = agentName(agente);
  const saldo = agentBalance(agente);
  const code = agentCode(agente);

  return (
    <TableRow hover>
      <TableCell component="th" scope="row" sx={{ overflowWrap: "anywhere", pl: { xs: 0.75, sm: 2 } }}>
        <Stack direction="row" alignItems="center" gap={1}>
          <Avatar src={avatarSrc(agente.avatar_url)} alt="" sx={{ width: 34, height: 34, flexShrink: 0, bgcolor: "action.selected", color: "primary.main", fontWeight: 800 }}>
            {name.trim().slice(0, 1).toUpperCase()}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={800}>{name}</Typography>
            {agente.phone && <Typography variant="caption" display="block" color="text.secondary">{agente.phone}</Typography>}
            <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "block", sm: "none" } }}>
              Saldo: {saldo == null ? "—" : moneyMXN(saldo)}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "block", sm: "none" } }}>Código: {code ?? "—"}</Typography>
          </Box>
        </Stack>
      </TableCell>
      <TableCell align="right" sx={{ display: { xs: "none", sm: "table-cell" }, whiteSpace: "nowrap" }}>
        {saldo == null ? "—" : moneyMXN(saldo)}
      </TableCell>
      <TableCell sx={{ display: { xs: "none", sm: "table-cell" }, overflowWrap: "anywhere" }}>{code ?? "—"}</TableCell>
      <TableCell align="right" sx={{ px: { xs: 0, sm: 1 } }}>
        <Stack direction="row" justifyContent="flex-end">
          <Tooltip title="Editar"><IconButton size="small" color="primary" aria-label={`Editar a ${name}`} onClick={() => onEdit(agente)}
            sx={{ width: 38, height: 38 }}><EditOutlined fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Eliminar"><IconButton size="small" color="error" aria-label={`Eliminar a ${name}`} onClick={() => onDelete(agente)}
            sx={{ width: 38, height: 38 }}><DeleteOutline fontSize="small" /></IconButton></Tooltip>
        </Stack>
      </TableCell>
    </TableRow>
  );
}
