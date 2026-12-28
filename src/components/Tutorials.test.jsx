import React, { act } from "react";
import { createRoot } from "react-dom/client";
import Tutorials from "./Tutorials";

test("loads videos on demand and resets the player on section changes and close", () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const render = section => act(() => root.render(<Tutorials section={section} />));
  const open = () => act(() => host.querySelector("button").click());
  const player = () => document.querySelector("iframe");
  try {
    render("/admin/products/edit/42");
    expect(player()).toBeNull();
    open();
    expect(player().src).toContain("EFblwUdjvrM");
    act(() => document.querySelectorAll(".MuiListItemButton-root")[1].click());
    expect(player().src).toContain("je8lfxf36sI");
    render("credito_fiado");
    expect(player()).toBeNull();
    open();
    expect(player().src).toContain("pGzXdkbG1J0");
    act(() => document.querySelector('[aria-label="Cerrar tutoriales"]').click());
    expect(player()).toBeNull();
    render("/admin/services");
    expect(host.querySelector("button")).toBeNull();
  } finally {
    act(() => root.unmount());
    host.remove();
    delete global.IS_REACT_ACT_ENVIRONMENT;
  }
});
