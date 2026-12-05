import React, { useState } from "react";
import Drawer from "@mui/material/Drawer";
import { Link } from "react-router-dom";
import { LuFolderOpen, LuHouse, LuMenu, LuX } from "react-icons/lu";
import { PROJECTS_PATH } from "./projectCatalog.mjs";
import "./projects-header.css";

const primaryLinks = [
  { label: "Inicio", to: "/", Icon: LuHouse },
  { label: "Proyectos", to: PROJECTS_PATH, Icon: LuFolderOpen },
];

function NavigationLinks({ links, close }) {
  return links.map(({ label, to, href, Icon, current }) => {
    const props = { className: "project-nav-link", onClick: close, "aria-current": current ? "page" : undefined };
    const content = <><Icon aria-hidden="true" />{label}</>;
    return to
      ? <Link key={to} to={to} {...props}>{content}</Link>
      : <a key={href} href={href} {...props}>{content}</a>;
  });
}

export default function ProjectsHeader({ sections = [], catalog = false }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const links = [
    ...primaryLinks.map(link => ({ ...link, current: catalog && link.to === PROJECTS_PATH })),
    ...sections,
  ];

  return <header className="project-nav">
    <div className="project-nav-inner">
      <Link className="project-nav-brand" to="/" aria-label="Mi Tienda en Línea MX, inicio">
        <img src="/assets/logoc.png" alt="Mi Tienda en Línea MX" width="160" />
      </Link>
      <nav className="project-nav-desktop" aria-label="Navegación de proyectos">
        <NavigationLinks links={links} />
      </nav>
      <button type="button" className="project-nav-toggle" aria-label="Abrir menú de proyectos"
        aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? "project-navigation-panel" : undefined}
        onClick={() => setOpen(true)}>
        <LuMenu aria-hidden="true" />
      </button>
    </div>
    <Drawer anchor="right" open={open} onClose={close}
      slotProps={{ paper: { className: "project-nav-panel", id: "project-navigation-panel", role: "dialog",
        "aria-modal": "true", "aria-labelledby": "project-navigation-title" } }}>
      <div className="project-nav-panel-head">
        <h2 id="project-navigation-title">Menú de proyectos</h2>
        <button type="button" className="project-nav-close" aria-label="Cerrar menú de proyectos" onClick={close}>
          <LuX aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Navegación móvil de proyectos">
        <NavigationLinks links={links} close={close} />
      </nav>
    </Drawer>
  </header>;
}
