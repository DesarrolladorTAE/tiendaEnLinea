import React from "react";
import { LuLayoutDashboard, LuShoppingCart, LuPackage, LuScale, LuCloud, LuDatabase, LuArrowLeftRight, LuCheck, LuPanelTop, LuBlocks } from "react-icons/lu";

const items = [
  ["Café molido", "1", "$ 145.00"],
  ["Manzana roja", "1.250 kg", "$ 61.25"],
  ["Pan artesanal", "2", "$ 84.00"],
];

export function FeatureVisual({ variant, Icon }) {
  return <div className={"dp-visual dp-visual-" + variant} aria-hidden="true">
    <span className="dp-visual-orbit" />
    <span className="dp-visual-tile"><Icon /></span>
  </div>;
}

export default function DesktopMockup() {
  return <figure className="dp-mockup" aria-label="Prototipo conceptual de punto de venta con báscula conectada y sincronización con la nube">
    <div className="dp-halo" />
    <div className="dp-mockup-cloud" aria-hidden="true"><LuCloud /><LuArrowLeftRight /><LuDatabase /></div>
    <div className="dp-monitor" aria-hidden="true">
      <div className="dp-window-bar"><i /><i /><i /><span>MTELMX Desktop</span><LuPanelTop /></div>
      <div className="dp-window-body">
        <div className="dp-window-side"><LuLayoutDashboard /><LuShoppingCart /><LuPackage /><LuBlocks /></div>
        <div className="dp-window-content">
          <div className="dp-window-heading"><strong>Punto de venta</strong><span><LuCheck /> En línea</span></div>
          <div className="dp-window-table">
            <div><b>Producto</b><b>Cantidad</b><b>Importe</b></div>
            {items.map(([name, quantity, price]) => <div key={name}><span>{name}</span><span>{quantity}</span><span>{price}</span></div>)}
          </div>
          <div className="dp-window-total"><span>Total de venta</span><strong>$ 290.25</strong><b>Cobrar</b></div>
        </div>
      </div>
    </div>
    <div className="dp-monitor-stand" aria-hidden="true" />
    <div className="dp-scale" aria-hidden="true"><LuScale /><div><strong>1.250 kg</strong><span>Báscula conectada</span></div></div>
  </figure>;
}

