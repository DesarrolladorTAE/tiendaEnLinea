import React, { useEffect, useState } from "react";
import LinearProgress from "@mui/material/LinearProgress";
import { LuDatabase, LuPackagePlus } from "react-icons/lu";
import { Action, Section } from "./ProjectUI";
import { FeatureVisual } from "./ProjectVisuals";
import { baseTables, modules } from "./projectConfig";

const initialModules = Object.fromEntries(modules.filter(module => module.installed)
  .map(module => [module.id, { version: module.installed, active: true }]));

export default function ModuleCenter() {
  const [installed, setInstalled] = useState(initialModules);
  const [job, setJob] = useState(null);
  const [notice, setNotice] = useState("");
  const [schemaPreview, setSchemaPreview] = useState([]);
  const displayedTables = modules.filter(module => module.tables.length && (installed[module.id] || schemaPreview.includes(module.id)));

  useEffect(() => {
    if (!job) return undefined;
    const { module, progress } = job;
    const timer = setTimeout(() => {
      if (progress < 100) {
        setJob({ module, progress: progress + 25 });
        return;
      }
      setInstalled(previous => ({
        ...previous,
        [module.id]: { version: module.version, active: previous[module.id]?.active ?? true },
      }));
      setJob(null);
      setNotice("Paquete aplicado en la demostración. " + module.name + " · " + module.version);
    }, 220);
    return () => clearTimeout(timer);
  }, [job]);

  function toggle(module, active) {
    setInstalled(previous => ({ ...previous, [module.id]: { ...previous[module.id], active } }));
    setNotice(module.name + (active ? " · Activación simulada" : " · Desactivación simulada"));
  }

  return <>
    <Section id="modulos" eyebrow="Extensiones" title="MTELMX Module Center"
      description="Administra paquetes de ejemplo. Las versiones y la compatibilidad son ilustrativas y las acciones se ejecutan en la demostración.">
      <div className="dp-market">
        {modules.map(module => {
          const entry = installed[module.id];
          const update = entry && entry.version !== module.version;
          const dependencyReady = !module.requires || installed[module.requires]?.active;
          const hasActiveDependents = modules.some(candidate => candidate.requires === module.id && installed[candidate.id]?.active);
          const status = entry ? (entry.active ? "Activo" : "Desactivado") : "Disponible";
          const ModuleIcon = module.Icon;
          return <article className="dp-module" key={module.id}>
            <div className="dp-module-icon"><ModuleIcon aria-hidden="true" /></div>
            <div className="dp-module-copy">
              <h3>{module.name}</h3><p>{module.description}</p>
              <details><summary>Información del módulo</summary>
                <p>Dependencia · {module.dependency}{dependencyReady ? "" : " (requiere activación)"}</p>
                <p>Compatibilidad ilustrativa · Windows / Núcleo 1.x</p>
                <p>Versión disponible · {module.version}</p>
              </details>
            </div>
            <div className="dp-module-status"><span className="dp-tag">{status}</span><small>v{entry?.version ?? module.version}</small></div>
            <div className="dp-module-actions">
              {(!entry || update) && <Action primary disabled={Boolean(job) || !dependencyReady}
                onClick={() => { setNotice(""); setJob({ module, progress: 0 }); }}>{update ? "Actualizar" : "Instalar"}</Action>}
              {entry && <Action disabled={Boolean(job) || (entry.active ? hasActiveDependents : !dependencyReady)}
                onClick={() => toggle(module, !entry.active)}>{entry.active ? "Desactivar" : "Activar"}</Action>}
              {!dependencyReady && <small>Requiere {module.dependency} activo</small>}
              {hasActiveDependents && <small>En uso por otro módulo</small>}
            </div>
            {job?.module.id === module.id && <div className="dp-install-progress">
              <span>Aplicando paquete · {job.progress}%</span>
              <LinearProgress variant="determinate" value={job.progress} aria-label={"Progreso de " + module.name} />
            </div>}
          </article>;
        })}
      </div>
      <p className="dp-notice" role="status">{notice}</p>
    </Section>
    <Section id="datos" eyebrow="Persistencia local" title="Evolución dinámica de la base de datos"
      description="Explora el efecto de una migración o instala un paquete en el Module Center. En el sistema propuesto, el núcleo aplicaría migraciones versionadas con respaldos, validaciones y mecanismos de recuperación.">
      <div className="dp-schema">
        <div><FeatureVisual variant="local" Icon={LuDatabase} /><h3>SQLite</h3><p>Esquema base y extensiones</p></div>
        <div>
          <div className="dp-actions">
            {modules.filter(module => module.tables.length).map(module => <Action key={module.id}
              disabled={Boolean(installed[module.id]) || schemaPreview.includes(module.id)}
              onClick={() => setSchemaPreview(previous => [...previous, module.id])}>
              <LuPackagePlus aria-hidden="true" /> Ver tablas de {module.id === "quotes" ? "cotizaciones" : "fidelización"}
            </Action>)}
            {schemaPreview.length > 0 && <Action onClick={() => setSchemaPreview([])}>Restablecer vista previa</Action>}
          </div>
          <div aria-live="polite">
            <ul className="dp-tables" aria-label="Tablas iniciales">{baseTables.map(table => <li key={table}><code>{table}</code></li>)}</ul>
            {displayedTables.map(module => <div className="dp-schema-addition" key={module.id}>
              <h4>{module.name} · {installed[module.id] ? "Módulo instalado" : "Vista previa"}</h4>
              <ul className="dp-tables">{module.tables.map(table => <li key={table}><code>{table}</code></li>)}</ul>
            </div>)}
          </div>
        </div>
      </div>
    </Section>
  </>;
}

