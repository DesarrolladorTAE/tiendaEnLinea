import React, { useEffect, useState } from "react";
import { Paper, Stack, Typography } from "@mui/material";
import { useDispatch, useSelector, useStore } from "react-redux";
import SEO from "../../components/seo";
import withAuth from "../../components/withAuth";
import AccountInfoPanel from "../../components/MyAccount/AccountInfoPanel";
import FiscalDataPanel from "../../components/MyAccount/FiscalDataPanel";
import PasswordPanel from "../../components/MyAccount/PasswordPanel";
import AvatarEditor from "../../components/account/AvatarEditor";
import { readAvatar } from "../../components/account/avatar.mjs";
import { updateUserAvatar } from "../../store/slices/userSlice";
import axios from "../../axiosConfig";

async function readProfileAvatar(options) {
  const { data } = await axios.get("/users/profile", { viewLoading: false, ...options });
  return readAvatar(data);
}

function MyAccount() {
  const { user, token } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const store = useStore();
  const [expanded, setExpanded] = useState("panel1");
  const name = user?.nombre_completo || [user?.nombre || user?.name, user?.apellidos].filter(Boolean).join(" ");

  useEffect(() => {
    if (!token || store.getState().user.user?.avatar_url !== undefined) return;
    const controller = new AbortController();
    readProfileAvatar({ signal: controller.signal }).then((url) => {
      const session = store.getState().user;
      if (!controller.signal.aborted && url !== undefined && session.token === token && session.user?.avatar_url === undefined) {
        dispatch(updateUserAvatar(url));
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [dispatch, store, token]);

  const handleChange = (panel) => (_, isExpanded) => setExpanded(isExpanded ? panel : false);

  return (
    <Stack spacing={2} sx={{ width: "100%", maxWidth: 960, mx: "auto" }}>
      <SEO titleTemplate="Mi cuenta" description="Administra tu perfil y seguridad en TeLoRecargo." />
      <Typography component="h1" variant="h4" className="tlr-panel-page-title">Mi cuenta</Typography>
      {user && (
        <Paper component="section" variant="outlined" sx={{ p: { xs: 1.75, sm: 2.5 }, borderRadius: "14px" }}>
          <Typography component="h2" variant="h6" sx={{ mb: 1.5 }}>Foto de perfil</Typography>
          <AvatarEditor key={token} name={name} avatarUrl={user.avatar_url}
            endpoint="/users/profile/avatar" readCurrent={readProfileAvatar}
            onChange={(url) => dispatch(updateUserAvatar(url))} />
        </Paper>
      )}
      {user && (
        <Stack component="section" aria-label="Configuración de la cuenta" sx={{ gap: 1.25 }}>
          <AccountInfoPanel expanded={expanded} handleChange={handleChange} user={user} />
          <FiscalDataPanel expanded={expanded} handleChange={handleChange} user={user} />
          <PasswordPanel expanded={expanded} handleChange={handleChange} user={user} />
        </Stack>
      )}
    </Stack>
  );
}

export default withAuth(MyAccount);
