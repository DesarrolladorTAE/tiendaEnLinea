import React, { Suspense, useState } from "react";
import { Avatar, Button, Drawer, IconButton, Menu, MenuItem, Tooltip } from "@mui/material";
import {
  AccountBalanceWalletOutlined, AdminPanelSettingsOutlined, CompareArrows,
  ContactsOutlined, FavoriteBorder, GroupsOutlined, History, HomeOutlined,
  HeadsetMicOutlined, LayersOutlined, Menu as MenuIcon, PersonOutline,
  PhoneAndroid, VpnKeyOutlined,
} from "@mui/icons-material";
import useVacaciones from "../utils/useVacaciones";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "../api";
import { clearUser } from "../store/slices/userSlice";
import { useAccountProducts } from "../components/account/AccountProducts";
import { avatarSrc } from "../components/account/avatar.mjs";
import PanelNotifications from "../components/account/PanelNotifications";
import SupportDialog from "../components/account/SupportDialog";
import AppLoading from "../components/loading/AppLoading";
import { moneyMXN } from "./panelTheme";
import { ThemeMenuItem, usePanelColorMode } from "../components/ThemeToggle";
import "./panel.css";
import "../pages/home/dashboard.css";

const groups = [
  ["Operación", [
  ["/inicio", "Inicio", HomeOutlined],
  ["/recargas", "Recargas", PhoneAndroid],
  ["/ventas/paquetes", "Paquetes", LayersOutlined],
  ["/ventas", "Historial", History],
  ["/recargar-saldo", "Mi cartera", AccountBalanceWalletOutlined],
  ]],
  ["Organización", [
  ["/favoritos", "Favoritos", FavoriteBorder],
  ["/comparar", "Comparar", CompareArrows],
  ["/contactos", "Contactos", ContactsOutlined],
  ]],
  ["Configuración", [
  ["/mi-cuenta", "Mi cuenta", PersonOutline],
  ["/agentes", "Agentes", GroupsOutlined],
  ["/tokens", "Tokens", VpnKeyOutlined],
  ["/admin/dashboard", "Administración", AdminPanelSettingsOutlined],
  ]],
];

export default function PanelLayout({ children }) {
  const { user, token, isAuthenticated } = useSelector((state) => state.user);
  usePanelColorMode(isAuthenticated);
  const { enabled, favoritos, comparaciones } = useAccountProducts();
  const [drawer, setDrawer] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const cerrado = useVacaciones() === "cerrado";
  const [accountMenu, setAccountMenu] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const { pathname } = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const name = user?.nombre_completo?.trim() || [user?.nombre || user?.name, user?.apellidos]
    .map((part) => part?.trim()).filter(Boolean).join(" ");
  const isHome = pathname === "/inicio";
  const hasSectionTitle = ["/mi-cuenta", "/agentes", "/contactos", "/recargas", "/ventas/paquetes", "/favoritos", "/comparar", "/monedero", "/tokens"].includes(pathname);
  const showMobileHeading = isHome && name;
  const role = user?.role;
  const pos = Boolean(token && token === localStorage.getItem("POS_TOKEN"));
  const isAdmin = !pos && ["admin", "superadmin"].includes(role);
  const balance = user?.saldo ?? user?.saldo_asignado;

  async function signOut() {
    setSigningOut(true);
    try {
      await logoutUser();
    } catch (error) {
      console.warn("No se pudo revocar la sesión en el servidor.", error.message);
    } finally {
      localStorage.removeItem("POS_TOKEN");
      dispatch(clearUser());
      navigate("/iniciar-sesion", { replace: true });
    }
  }

  const canShowLink = ([path]) =>
    (!["/favoritos", "/comparar"].includes(path) || !pos) &&
    (path !== "/agentes" || (user && role !== "agent" && !pos)) &&
    (path !== "/admin/dashboard" || isAdmin);
  const title = groups.flatMap(([, links]) => links).find(([path]) => path === pathname)?.[1] ||
    (pathname === "/monedero" ? "Mis tarjetas" : pathname.startsWith("/product/") ? "Detalle del producto" : "TeLoRecargo");
  const nav = (
    <nav className="tlr-panel-nav" aria-label="Menú del panel">
      {groups.map(([section, links]) => (
        <div className="tlr-panel-nav-group" key={section}>
          <div className="tlr-panel-nav-label">{section}</div>
          {links.filter(canShowLink).map(([path, label, Icon]) => {
        const count = path === "/favoritos" ? favoritos.ids.length : path === "/comparar" ? comparaciones.ids.length : 0;
        return (
          <NavLink key={path} end to={path} onClick={() => setDrawer(false)}>
            <Icon fontSize="small" /> <span>{label}</span>
            {count > 0 && <small>{count}</small>}
          </NavLink>
        );
          })}
        </div>
      ))}
    </nav>
  );
  const brand = (
    <Link className="tlr-panel-brand" to="/inicio" aria-label="TeLoRecargo, inicio" onClick={() => setDrawer(false)}>
      <svg viewBox="15 110 482 295" aria-hidden="true" focusable="false">
        <image href="/assets/img/logo3.png" width="512" height="512" />
      </svg>
    </Link>
  );
  const support = !cerrado && (
    <div className="tlr-panel-help">
      <HeadsetMicOutlined />
      <div><strong>¿Necesitas ayuda?</strong><span>Nuestro equipo te apoya.</span></div>
      <button type="button" onClick={() => { setDrawer(false); setSupportOpen(true); }}>Contactar soporte</button>
    </div>
  );

  return (
      <div className="tlr-panel">
        <aside className="tlr-panel-sidebar">
          {brand}
          {nav}
          {support}
        </aside>
        <div className="tlr-panel-body">
          <header className={`tlr-panel-topbar${showMobileHeading ? " tlr-panel-topbar--with-heading" : ""}`}>
            <div className="tlr-panel-mobile">
              <Tooltip title="Abrir menú">
                <IconButton aria-label="Abrir menú" onClick={() => setDrawer(true)}><MenuIcon /></IconButton>
              </Tooltip>
            </div>
            <div className="tlr-panel-heading">
              <strong role={hasSectionTitle ? "heading" : undefined} aria-level={hasSectionTitle ? 1 : undefined}>
                {isHome && name ? `¡Hola, ${name}!` : title}
              </strong>
            </div>
            <div className="tlr-panel-account">
              {user && (
                <Tooltip title="Saldo disponible · Mi cartera">
                  <Link className="tlr-panel-balance" to="/recargar-saldo">
                    <AccountBalanceWalletOutlined fontSize="small" aria-hidden="true" />
                    <span><small>Saldo disponible</small><strong>{balance == null ? "—" : moneyMXN(balance)}</strong></span>
                  </Link>
                </Tooltip>
              )}
              {enabled && <PanelNotifications />}
              {user ? (
                <>
                  <Tooltip title="Mi cuenta">
                    <Button aria-label="Menú de mi cuenta" aria-haspopup="menu" aria-expanded={Boolean(accountMenu)} onClick={(event) => setAccountMenu(event.currentTarget)}>
                      <Avatar src={avatarSrc(user.avatar_url)} alt="" sx={{ width: 32, height: 32, bgcolor: "action.selected", color: "text.primary" }}>{name[0]?.toUpperCase() || "U"}</Avatar>
                      <span className="tlr-panel-account-name">{name}</span>
                    </Button>
                  </Tooltip>
                  <Menu anchorEl={accountMenu} open={Boolean(accountMenu)} onClose={() => setAccountMenu(null)}>
                    {isAuthenticated && <ThemeMenuItem />}
                    <MenuItem disabled={signingOut} onClick={signOut}>Cerrar sesión</MenuItem>
                  </Menu>
                </>
              ) : <Button component={Link} to="/iniciar-sesion">Iniciar sesión</Button>}
            </div>
          </header>
          <main className="tlr-panel-content">
            <Suspense fallback={<AppLoading fullScreen={false} />}>
              {children ?? <Outlet />}
            </Suspense>
          </main>
        </div>
        <Drawer open={drawer} onClose={() => setDrawer(false)} slotProps={{ paper: { sx: { width: "min(280px, 85vw)", bgcolor: "background.default", p: 2 } } }}>
          {brand}
          {nav}
          {support}
        </Drawer>
        {!cerrado && <SupportDialog key={token} open={supportOpen} onClose={() => setSupportOpen(false)} name={name} />}
      </div>
  );
}
