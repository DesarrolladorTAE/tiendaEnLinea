import React, { useState } from "react";
import { InputAdornment, Pagination, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import AgenteCard, { agentName } from "./AgenteCard";

const pageSize = 10;

export default function AgenteList({ agentes, onEdit, onDelete }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = search.trim().toLocaleLowerCase("es-MX");
  const visible = agentes.filter((agent) => agentName(agent).toLocaleLowerCase("es-MX").includes(query) || String(agent.phone ?? "").includes(query));
  const count = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, count);
  const offset = (current - 1) * pageSize;

  return (
    <Stack spacing={1.25}>
      <TextField label="Buscar por nombre o teléfono" size="small" value={search}
        onChange={(event) => { setSearch(event.target.value); setPage(1); }}
        sx={{ width: { xs: "100%", sm: 320 } }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchOutlined fontSize="small" /></InputAdornment> } }} />
      <TableContainer>
        <Table size="small" aria-label="Agentes" sx={{ tableLayout: "fixed" }}>
          <TableHead><TableRow>
            <TableCell>Agente</TableCell>
            <TableCell align="right" sx={{ display: { xs: "none", sm: "table-cell" }, width: "23%" }}>Saldo</TableCell>
            <TableCell sx={{ display: { xs: "none", sm: "table-cell" }, width: "19%" }}>Código</TableCell>
            <TableCell align="right" sx={{ width: { xs: 92, sm: 120 } }}>Acciones</TableCell>
          </TableRow></TableHead>
          <TableBody>
            {visible.slice(offset, offset + pageSize).map((agent) => <AgenteCard key={agent.id} agente={agent} onEdit={onEdit} onDelete={onDelete} />)}
            {!visible.length && <TableRow><TableCell colSpan={4} sx={{ py: 3, color: "text.secondary" }}>
              {query ? "No hay agentes que coincidan con la búsqueda." : "No hay agentes registrados."}
            </TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableContainer>
      {visible.length > 0 && <Stack direction={{ xs: "column", sm: "row" }} alignItems="center" justifyContent="space-between" gap={1}>
        <Typography variant="caption" color="text.secondary">{offset + 1}–{Math.min(offset + pageSize, visible.length)} de {visible.length}</Typography>
        {count > 1 && <Pagination count={count} page={current} onChange={(_, value) => setPage(value)} size="small" siblingCount={0} color="primary" />}
      </Stack>}
    </Stack>
  );
}
