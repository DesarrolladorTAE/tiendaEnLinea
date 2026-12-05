import React from "react";
import { Link } from "react-router-dom";
import LandingSeo from "../home/LandingSeo";
import { LuBlocks, LuCalendarDays, LuFolderOpen, LuMonitor, LuPanelsTopLeft, LuRefreshCw, LuUserRound } from "react-icons/lu";
import { PROJECTS_PATH, projects } from "./projectCatalog.mjs";
import ProjectsHeader from "./ProjectsHeader";
import "./projects.css";

const dateFormatter = new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeZone: "UTC" });

function ProjectCard({ project }) {
  return <article className="pc-card">
    <header className="pc-card-header">
      <div className="pc-project-icon"><LuMonitor aria-hidden="true" /></div>
      <div>
        <p className="pc-category">{project.category}</p>
        <h3>{project.name}</h3>
      </div>
    </header>
    <p className="pc-description">{project.description}</p>
    <dl className="pc-assignment">
      <div>
        <LuUserRound aria-hidden="true" />
        <dt>Residente</dt>
        <dd>{project.resident ?? "Sin residente asignado"}</dd>
      </div>
      <div>
        <LuCalendarDays aria-hidden="true" />
        <dt>Fecha de inicio</dt>
        <dd>{project.startDate
          ? <time dateTime={project.startDate}>{dateFormatter.format(new Date(project.startDate))}</time>
          : "Sin fecha de inicio"}</dd>
      </div>
    </dl>
    <Link className="pc-open" to={project.path} aria-label={"Ver proyecto " + project.name}>
      <LuPanelsTopLeft aria-hidden="true" /> Ver proyecto
    </Link>
  </article>;
}

export default function ProjectsPage() {
  return <>
    <LandingSeo pathname={PROJECTS_PATH} />
    <div className="pc" lang="es">
      <ProjectsHeader catalog />
      <main className="pc-container pc-main">
        <header className="pc-intro">
          <div>
            <p className="pc-kicker"><LuBlocks aria-hidden="true" /> Residencias profesionales</p>
            <h1>Proyectos de residencia</h1>
            <p>Consulta las iniciativas tecnológicas, sus fichas y los datos de cada residencia.</p>
          </div>
          <aside className="pc-method">
            <div className="pc-method-icon"><LuRefreshCw aria-hidden="true" /></div>
            <div>
              <h2>Metodología Scrum</h2>
              <p>Utilizamos Scrum en todos nuestros proyectos. Trabajamos en sprints, revisamos cada incremento y ajustamos el plan con la retroalimentación del equipo.</p>
            </div>
          </aside>
        </header>
        <section aria-labelledby="pc-directory">
          <header className="pc-directory">
            <h2 id="pc-directory"><LuFolderOpen aria-hidden="true" /> Catálogo de proyectos</h2>
            <span>{projects.length} {projects.length === 1 ? "proyecto" : "proyectos"}</span>
          </header>
          <div className="pc-list">
            {projects.map(project => <ProjectCard key={project.path} project={project} />)}
          </div>
        </section>
      </main>
    </div>
  </>;
}
