import React, { useState } from "react";
import { LuArrowLeftRight, LuArrowRight, LuLayers3, LuPackageOpen } from "react-icons/lu";
import content from "./content.json";
import { architectureDetails, architectureIcons, packageDetails, packageFiles } from "./projectConfig";
import { Section, Choice } from "./ProjectUI";

export function Architecture() {
  const [[groupIndex, itemIndex], select] = useState([1, 0]);
  return <Section id="arquitectura" eyebrow="Diseño de la plataforma" title="Arquitectura tecnológica"
    description="El núcleo Windows coordina los módulos, conserva la operación en SQLite e intercambia información con la infraestructura SaaS. Selecciona un componente para consultar su función." dark>
    <div className="dp-architecture">
      {content.architecture.map(([name, items], group) => {
        const Icon = architectureIcons[group];
        return <article className={"dp-node dp-node-" + group} key={name}>
          <h3><Icon aria-hidden="true" />{name}</h3>
          <div>
            {items.map((item, index) => <Choice key={item} pressed={groupIndex === group && itemIndex === index}
              onClick={() => select([group, index])}>{item}</Choice>)}
          </div>
        </article>;
      })}
      <div className="dp-connector dp-connector-cloud" aria-hidden="true"><LuArrowLeftRight /></div>
      <div className="dp-connector dp-connector-modules" aria-hidden="true"><LuArrowLeftRight /></div>
      <div className="dp-connector dp-connector-local" aria-hidden="true"><LuArrowLeftRight /></div>
    </div>
    <div className="dp-node-detail" aria-live="polite">
      <LuLayers3 aria-hidden="true" />
      <div><h3>{content.architecture[groupIndex][1][itemIndex]}</h3><p>{architectureDetails[groupIndex][itemIndex]}</p></div>
    </div>
    <p className="dp-architecture-note">Modelo conceptual Microkernel / Plug-in Architecture</p>
  </Section>;
}

export function PackageLifecycle() {
  const [stage, setStage] = useState(0);
  return <Section id="paquetes" eyebrow="Distribución y control" title="Ciclo de instalación de paquetes"
    description="Cada paquete se valida antes de incorporarse al núcleo. Recorre las etapas para explorar el proceso propuesto.">
    <div className="dp-package-layout">
      <div>
        <ol className="dp-stages">{content.packageStages.map((name, index) =>
          <li key={name}><Choice pressed={stage === index} onClick={() => setStage(index)}>
            <span>{index + 1}</span>{name}<LuArrowRight aria-hidden="true" />
          </Choice></li>
        )}</ol>
        <p className="dp-inset" aria-live="polite">{packageDetails[stage]}</p>
      </div>
      <div className="dp-package">
        <LuPackageOpen aria-hidden="true" />
        <h3>cotizaciones.mtelpkg</h3>
        <ul>{packageFiles.map(file => <li key={file}><code>{file}</code></li>)}</ul>
      </div>
    </div>
  </Section>;
}

