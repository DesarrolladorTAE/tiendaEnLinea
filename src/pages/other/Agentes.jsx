import React, { useEffect, useState } from "react";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  LinearProgress, Paper, Stack, Typography,
} from "@mui/material";
import { AccountBalanceWalletOutlined, GroupsOutlined, PersonAddOutlined } from "@mui/icons-material";
import { useSelector } from "react-redux";
import axios from "../../axiosConfig";
import SEO from "../../components/seo";
import withAuth from "../../components/withAuth";
import Swal from "../../layouts/panelAlert";
import { moneyMXN } from "../../layouts/panelTheme";
import AvatarEditor from "../../components/account/AvatarEditor";
import { readAvatar } from "../../components/account/avatar.mjs";
import AgenteForm from "../../components/agentes/AgenteForm";
import AgenteList from "../../components/agentes/AgenteList";
import AgenteModal from "../../components/agentes/AgenteModal";
import { agentBalance, agentName } from "../../components/agentes/AgenteCard";

const emptyForm = { name: "", apellidos: "", phone: "", saldo: "", codigo: "" };
const agentPath = (id) => `/agents/${encodeURIComponent(id)}`;

async function listAgents(options) {
  const { data } = await axios.get("/agents", { viewLoading: false, ...options });
  const agents = Array.isArray(data) ? data : data?.agents ?? data?.data?.agents ?? data?.data;
  if (!Array.isArray(agents)) throw new Error("No se recibió la lista de agentes.");
  return agents;
}

function AgentManager() {
  const [agents, setAgents] = useState([]);
  const [listState, setListState] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [registering, setRegistering] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [formError, setFormError] = useState("");
  const [avatarBusy, setAvatarBusy] = useState(false);
  const editingAgent = agents.find((agent) => agent.id === editing?.id);

  function editAgent(agent) {
    setFormError("");
    setEditing({ id: agent.id, name: agent.name ?? agent.nombre ?? "", apellidos: agent.apellidos ?? "", phone: agent.phone ?? "", saldo: "", codigo: "" });
  }

  useEffect(() => {
    const controller = new AbortController();
    listAgents({ signal: controller.signal }).then((items) => {
      if (controller.signal.aborted) return;
      setAgents(items);
      setListState("ready");
    }).catch(() => {
      if (!controller.signal.aborted) setListState("error");
    });
    return () => controller.abort();
  }, [attempt]);

  async function createAgent() {
    if (saving) return;
    setSaving(true);
    setFormError("");
    try {
      const { data } = await axios.post("/agents", { ...form, saldo: parseFloat(form.saldo) });
      const agent = data?.agent ?? data?.data?.agent ?? data?.data ?? data;
      setAgents((items) => [...items, agent]);
      setForm(emptyForm);
      setRegistering(false);
      setNotice({ severity: "success", text: "Agente registrado." });
      if (agent?.id != null) editAgent(agent);
    } catch (error) {
      setFormError(error.response?.data?.message || "No se pudo registrar al agente.");
    } finally {
      setSaving(false);
    }
  }

  async function saveAgent() {
    if (saving || avatarBusy || !editing) return;
    setSaving(true);
    setFormError("");
    try {
      const { id, name, apellidos, phone, saldo, codigo } = editing;
      const { data } = await axios.put(agentPath(id), {
        name, apellidos, phone, ...(saldo !== "" && { saldo: Number(saldo) }), ...(codigo.trim() && { codigo: codigo.trim() }),
      });
      const updated = data?.agent ?? data?.data?.agent ?? data?.data ?? data;
      setAgents((items) => items.map((agent) => agent.id === id ? { ...agent, ...updated } : agent));
      setEditing(null);
      setNotice({ severity: "success", text: "Datos del agente guardados." });
    } catch (error) {
      setFormError(error.response?.data?.message || "No se pudo actualizar al agente.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAgent(agent) {
    const { isConfirmed } = await Swal.fire({
      title: `¿Eliminar a ${agentName(agent)}?`,
      text: "Esta acción es permanente.",
      icon: "warning",
      showCancelButton: true,
      destructive: true,
      confirmButtonText: "Eliminar",
      cancelButtonText: "Cancelar",
    });
    if (!isConfirmed) return;
    try {
      await axios.delete(agentPath(agent.id));
      setAgents((items) => items.filter((item) => item.id !== agent.id));
      setNotice({ severity: "success", text: "Agente eliminado." });
    } catch (error) {
      setNotice({ severity: "error", text: error.response?.data?.message || "No se pudo eliminar al agente." });
    }
  }

  const balances = agents.map(agentBalance).filter((value) => value != null);
  const assigned = balances.length ? moneyMXN(balances.reduce((sum, amount) => sum + amount, 0)) : "—";

  return (
    <Stack spacing={2}>
      <Typography component="h1" variant="h4" className="tlr-panel-page-title">Agentes</Typography>
      {notice && <Alert severity={notice.severity} onClose={() => setNotice(null)}>{notice.text}</Alert>}

      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.25 }}>
        {[["Agentes registrados", listState === "ready" ? agents.length : "—", GroupsOutlined],
          ["Saldo de agentes", assigned, AccountBalanceWalletOutlined]].map(([label, value, Icon]) => (
          <Paper key={label} variant="outlined" sx={{ p: 1.5, borderRadius: "14px", minWidth: 0 }}>
            <Stack direction="row" alignItems="center" gap={0.75}>
              <Icon color="primary" fontSize="small" />
              <Typography variant="body2" color="text.secondary">{label}</Typography>
            </Stack>
            <Typography className="tlr-panel-number" fontWeight={800} fontSize={{ xs: 17, sm: 22 }} sx={{ overflowWrap: "anywhere" }}>{value}</Typography>
          </Paper>
        ))}
      </Box>

      <Paper component="section" variant="outlined" sx={{ p: { xs: 1.5, md: 2 }, borderRadius: "14px" }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={1.25}>
          <Typography component="h2" variant="h6">Mi equipo</Typography>
          <Button variant="contained" size="small" disabled={listState !== "ready"} startIcon={<PersonAddOutlined />}
            onClick={() => { setNotice(null); setFormError(""); setRegistering(true); }}>Nuevo agente</Button>
        </Stack>
        {listState === "loading" && <LinearProgress aria-label="Cargando agentes" />}
        {listState === "error" && <Alert severity="error" action={<Button color="inherit" onClick={() => { setListState("loading"); setAttempt((value) => value + 1); }}>Reintentar</Button>}>No se pudieron cargar los agentes.</Alert>}
        {listState === "ready" && <AgenteList agentes={agents} onDelete={deleteAgent} onEdit={editAgent} />}
      </Paper>

      <Dialog open={registering} onClose={() => !saving && setRegistering(false)} fullWidth maxWidth="sm" aria-labelledby="new-agent-title">
        <DialogTitle id="new-agent-title">Registrar agente</DialogTitle>
        <DialogContent>
          {formError && <Alert severity="error" sx={{ mb: 1.5 }}>{formError}</Alert>}
          <Box sx={{ pt: 1 }}>
            <AgenteForm form={form} loading={saving} handleChange={({ target }) => setForm((previous) => ({ ...previous, [target.name]: target.value }))}
              generarCodigo={() => setForm((previous) => ({ ...previous, codigo: String(Math.floor(10000000 + Math.random() * 90000000)) }))}
              handleSubmit={createAgent} />
          </Box>
        </DialogContent>
        <DialogActions><Button disabled={saving} onClick={() => setRegistering(false)}>Cancelar</Button></DialogActions>
      </Dialog>

      {editingAgent && (
        <AgenteModal agent={editingAgent} draft={editing} handleClose={() => !saving && !avatarBusy && setEditing(null)}
          handleEditChange={({ target }) => setEditing((agent) => ({ ...agent, [target.name]: target.value }))}
          saveEditedAgente={saveAgent} saving={saving} avatarBusy={avatarBusy} error={formError} avatarEditor={
            <AvatarEditor key={editingAgent.id} name={agentName(editingAgent)} avatarUrl={editingAgent.avatar_url}
              endpoint={`${agentPath(editingAgent.id)}/avatar`}
              readCurrent={async () => readAvatar((await listAgents()).find((agent) => agent.id === editingAgent.id))}
              onBusy={setAvatarBusy}
              onChange={(url) => setAgents((items) => items.map((agent) => agent.id === editingAgent.id ? { ...agent, avatar_url: url } : agent))} />
          } />
      )}
    </Stack>
  );
}

function Agentes() {
  const token = useSelector((state) => state.user.token);
  return (
    <>
      <SEO titleTemplate="Agentes" description="Administra tus agentes en TeLoRecargo." />
      {token && <AgentManager key={token} />}
    </>
  );
}

export default withAuth(Agentes);
