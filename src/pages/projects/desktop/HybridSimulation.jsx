import React, { useEffect, useState } from "react";
import { LuArrowRight, LuCloud, LuDatabase, LuLaptop, LuShieldCheck } from "react-icons/lu";
import { Action, Choice, Section } from "./ProjectUI";
import { FeatureVisual } from "./ProjectVisuals";
import { syncModes } from "./projectConfig";

export default function HybridSimulation() {
  const [state, setState] = useState({ mode: "online", authorized: true, pending: 0, received: 0 });
  const { mode, authorized, pending, received } = state;
  const current = syncModes.find(option => option.id === mode);

  useEffect(() => {
    if (mode !== "sync") return undefined;
    const timer = setTimeout(() => setState(previous => ({
      ...previous,
      mode: previous.pending > 1 ? "sync" : "online",
      authorized: true,
      pending: Math.max(0, previous.pending - 1),
      received: previous.received + (previous.pending > 0 ? 1 : 0),
    })), 750);
    return () => clearTimeout(timer);
  }, [mode, pending]);

  function selectMode(next) {
    setState(previous => ({
      ...previous,
      authorized: next === "online" ? true : previous.authorized,
      mode: next === "online" && previous.pending ? "sync" : next,
    }));
  }

  function registerSale() {
    setState(previous => {
      if (previous.mode === "online") return { ...previous, received: previous.received + 1 };
      if (previous.mode === "offline" && previous.authorized) return { ...previous, pending: previous.pending + 1 };
      return previous;
    });
  }

  return <Section id="demostraciones" eyebrow="Laboratorio interactivo" title="Operación híbrida"
    description="Demostración conceptual. Registra ventas de ejemplo, interrumpe la conexión y observa qué sucede con las operaciones.">
    <div className="dp-simulation" data-mode={mode}>
      <div className="dp-choice-row" role="group" aria-label="Estado de conexión">
        {syncModes.map(({ id, label, Icon }) => <Choice key={id} pressed={mode === id} onClick={() => selectMode(id)}>
          <Icon aria-hidden="true" />{label}
        </Choice>)}
      </div>
      <div className="dp-sync-flow">
        {[[LuLaptop, "Terminal de venta", "terminal"], [LuDatabase, "SQLite y cola local", "local"], [LuCloud, "Servidor central", "cloud"]].map(([Icon, label, variant], index) =>
          <React.Fragment key={label}>
            {index > 0 && <LuArrowRight className="dp-sync-arrow" aria-hidden="true" />}
            <div className="dp-sync-node"><FeatureVisual variant={variant} Icon={Icon} /><strong>{label}</strong></div>
          </React.Fragment>
        )}
      </div>
      <div className="dp-sync-summary" aria-live="polite">
        <p>{current.description}</p>
        <div><b>{pending}</b> Pendientes <b>{received}</b> Confirmadas</div>
        <p className="dp-license"><LuShieldCheck aria-hidden="true" /> Autorización offline {authorized ? "vigente" : "vencida"}</p>
        {!authorized && mode === "offline" && <p>El vencimiento bloquea las nuevas ventas. Las operaciones pendientes se conservan.</p>}
      </div>
      <div className="dp-actions">
        <Action primary onClick={registerSale} disabled={mode === "sync" || (mode === "offline" && !authorized)}>Registrar venta de ejemplo</Action>
        {mode === "offline" && <Action disabled={!authorized} onClick={() => setState(previous => ({ ...previous, authorized: false }))}>Simular vencimiento</Action>}
      </div>
    </div>
  </Section>;
}

