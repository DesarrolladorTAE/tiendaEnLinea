import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { LuArrowDownRight, LuArrowRight, LuArrowUp, LuMoon, LuSun, LuTarget } from "react-icons/lu";
import content from "./content.json";
import { featureIcons, navigation, objectiveIcons, pillarDetails } from "./projectConfig";
import { Action, Section } from "./ProjectUI";
import DesktopMockup from "./ProjectVisuals";
import { Architecture, PackageLifecycle } from "./Architecture";
import HybridSimulation from "./HybridSimulation";
import ModuleCenter from "./ModuleCenter";
import { Methodology, Scope, Technologies } from "./ProjectScope";
import "./desktop-project.css";

export default function DesktopProject() {
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const [darkOverride, setDarkOverride] = useState(null);
  const dark = darkOverride ?? systemDark;
  const theme = useMemo(() => createTheme({ palette: { mode: dark ? "dark" : "light" } }), [dark]);

  return <ThemeProvider theme={theme}>
    <HelmetProvider><Helmet><title>{content.title} | Proyecto de innovación</title><meta name="description" content={content.description} /></Helmet></HelmetProvider>
    <div className={"dp" + (dark ? " dp-night" : "")} lang="es" id="inicio-desktop">
      <a className="dp-skip" href="#contenido-desktop">Saltar al contenido</a>
      <header className="dp-top">
        <div className="dp-container dp-nav">
          <Link className="dp-brand" to="/" aria-label="Mi Tienda en Línea MX, inicio"><img src="/assets/logoc.png" alt="Mi Tienda en Línea MX" /></Link>
          <nav aria-label="Secciones de la presentación">
            {navigation.map(([id, label]) => <a key={id} href={"#" + id}>{label}</a>)}
          </nav>
          <button type="button" className="dp-theme" aria-label="Modo oscuro" aria-pressed={dark} onClick={() => setDarkOverride(!dark)}>
            {dark ? <LuSun aria-hidden="true" /> : <LuMoon aria-hidden="true" />}
          </button>
        </div>
      </header>
      <main id="contenido-desktop" tabIndex={-1}>
        <section className="dp-hero" aria-labelledby="dp-title">
          <div className="dp-container">
            <div className="dp-hero-layout">
              <div className="dp-hero-copy">
                <p className="dp-kicker">Proyecto de innovación tecnológica</p>
                <h1 id="dp-title">Mi Tienda en Línea MX <span>Desktop</span></h1>
                <p className="dp-subtitle">{content.subtitle}</p>
                <p>{content.description}</p>
                <div className="dp-actions">
                  <Action primary href="#proyecto">Conocer el proyecto <LuArrowDownRight aria-hidden="true" /></Action>
                  <Action href="#arquitectura">Explorar arquitectura</Action>
                  <a className="dp-inline-link" href="#alcance">Consultar alcance <LuArrowRight aria-hidden="true" /></a>
                </div>
              </div>
              <DesktopMockup />
            </div>
            <ul className="dp-indicators">{content.indicators.map((label, index) => {
              const Icon = featureIcons[index];
              return <li key={label}><Icon aria-hidden="true" />{label.replace(/\.$/, "")}</li>;
            })}</ul>
          </div>
        </section>
        <Section id="proyecto" eyebrow="Visión del proyecto" title="Una plataforma que evoluciona con el comercio"
          description="El punto de venta será el punto de partida de una plataforma de escritorio extensible. Los paquetes incorporarán funciones, actualizarán componentes y permitirán evolucionar de forma controlada el almacenamiento local.">
          <div className="dp-pillars">{content.pillars.map((label, index) => {
            const [Icon, detail] = pillarDetails[index];
            return <article key={label}><Icon aria-hidden="true" /><h3>{label.replace(/\.$/, "")}</h3><p>{detail}</p></article>;
          })}</div>
          <div className="dp-objective"><LuTarget aria-hidden="true" /><div><h3>Objetivo general</h3><p>{content.objective}</p></div></div>
          <h3 className="dp-objectives-title">Objetivos específicos</h3>
          <ol className="dp-objectives">{content.objectives.map(([name, description], index) => {
            const Icon = objectiveIcons[index];
            return <li key={name}><div><span>0{index + 1}</span><Icon aria-hidden="true" /></div><h4>{name}</h4><p>{description}</p></li>;
          })}</ol>
        </Section>
        <Architecture />
        <HybridSimulation />
        <ModuleCenter />
        <PackageLifecycle />
        <Methodology />
        <Technologies />
        <Scope />
      </main>
      <footer className="dp-footer"><div className="dp-container"><span>{content.title}</span><a href="#inicio-desktop">Volver arriba <LuArrowUp aria-hidden="true" /></a></div></footer>
    </div>
  </ThemeProvider>;
}

