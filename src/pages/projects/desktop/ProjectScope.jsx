import React from "react";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import { LuArrowRight, LuChevronDown, LuFileCheck2, LuCircleDashed } from "react-icons/lu";
import content from "./content.json";
import { futureIcons, modules, objectiveIcons, technologyIcons } from "./projectConfig";
import { Section } from "./ProjectUI";

export function Methodology() {
  return <Section id="metodologia" eyebrow="Organización del trabajo" title="Metodología Scrum"
    description="Cuatro actividades agrupan el trabajo de residencia. Consulta las tareas y recorre el ciclo de entrega de incrementos.">
    <div className="dp-scrum-layout">
      <div className="dp-accordions">{content.activities.map(([name, tasks], index) => {
        const Icon = objectiveIcons[index];
        return <Accordion key={name} disableGutters elevation={0} slotProps={{ transition: { timeout: 0 } }}>
          <AccordionSummary id={"dp-activity-" + index} aria-controls={"dp-tasks-" + index} expandIcon={<LuChevronDown />}>
            <Icon aria-hidden="true" /> <span>Actividad {index + 1}. {name}</span>
          </AccordionSummary>
          <AccordionDetails><ul>{tasks.map(task => <li key={task}>{task}</li>)}</ul></AccordionDetails>
        </Accordion>;
      })}</div>
      <div className="dp-scrum">
        <h3>Ciclo de Scrum</h3>
        <ol>{content.scrum.map((step, index) => <li key={step}>
          {index > 0 && <LuArrowRight aria-hidden="true" />}{step}
        </li>)}</ol>
      </div>
    </div>
  </Section>;
}

export function Technologies() {
  return <Section id="tecnologias" eyebrow="Propuesta técnica" title="Tecnologías propuestas"
    description="La selección se validará durante el análisis técnico. La arquitectura Microkernel o Plug-in Architecture orienta el diseño conceptual del núcleo y las extensiones.">
    <ul className="dp-tech-grid">{content.technologies.map((name, index) => {
      const Icon = technologyIcons[index];
      return <li key={name}><Icon aria-hidden="true" /><span>{name.replace(/\.$/, "")}</span></li>;
    })}</ul>
  </Section>;
}

export function Scope() {
  return <>
    <Section id="alcance" eyebrow="Alcance del proyecto" title="Entregables y criterios de aceptación"
      description="Resultados previstos para la plataforma nativa y condiciones que deberán comprobarse durante la validación.">
      <div className="dp-scope">
        <article><h3>Entregables previstos</h3><ul>{content.deliverables.map(item =>
          <li key={item}><LuFileCheck2 aria-hidden="true" />{item}</li>)}</ul></article>
        <article><h3>Criterios por validar</h3><ul>{content.acceptance.map(item =>
          <li key={item}><LuCircleDashed aria-hidden="true" />{item}</li>)}</ul></article>
      </div>
    </Section>
    <Section id="crecimiento" eyebrow="Evolución de la plataforma" title="Visión de crecimiento futuro"
      description="Los contratos de extensión permitirían agregar funciones sectoriales y operativas aprovechando el mismo núcleo.">
      <h3>Módulos contemplados</h3>
      <ul className="dp-module-tags">{modules.map(({ id, name, Icon }) => <li className="dp-tag" key={id}><Icon aria-hidden="true" />{name}</li>)}</ul>
      <h3>Posibilidades futuras</h3>
      <ul className="dp-tech-grid">{content.future.map((item, index) => {
        const Icon = futureIcons[index];
        return <li key={item}><Icon aria-hidden="true" />{item.replace(/\.$/, "")}</li>;
      })}</ul>
    </Section>
  </>;
}

