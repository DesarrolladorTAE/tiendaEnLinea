import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import DesktopProject from "./DesktopProject";

let container;
let root;

beforeEach(() => {
  jest.useFakeTimers();
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <DesktopProject />
    </MemoryRouter>
  ));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

function control(scope, label) {
  const button = [...container.querySelectorAll(scope + " button")]
    .find(element => element.textContent.trim() === label);
  expect(button).toBeDefined();
  return button;
}

function click(scope, label) {
  act(() => control(scope, label).click());
}

function advance(ms) {
  act(() => jest.advanceTimersByTime(ms));
}

it("conserva la cola al vencer la autorización y confirma cada venta al reconectar", () => {
  const scope = "#demostraciones";
  const sale = "Registrar venta de ejemplo";
  click(scope, "Offline");
  click(scope, sale);
  click(scope, sale);
  click(scope, "Simular vencimiento");
  expect(control(scope, sale).disabled).toBe(true);
  expect(container.querySelector(scope).textContent).toContain("2 Pendientes");
  click(scope, "Online");
  expect(control(scope, "Sincronizando").getAttribute("aria-pressed")).toBe("true");
  advance(750);
  expect(container.querySelector(scope).textContent).toContain("1 Pendientes");
  advance(750);
  expect(container.querySelector(scope).textContent).toContain("0 Pendientes 2 Confirmadas");
  expect(control(scope, "Online").getAttribute("aria-pressed")).toBe("true");
});

it("aplica paquetes, conserva tablas y protege dependencias activas", () => {
  const scope = "#modulos";
  const moduleScope = name => {
    const names = [...container.querySelectorAll(scope + " article h3")];
    return scope + " article:nth-child(" + (names.findIndex(node => node.textContent === name) + 1) + ")";
  };
  const quotes = moduleScope("Cotizaciones");
  const wallet = moduleScope("Monedero electrónico");
  const loyalty = moduleScope("Puntos de fidelización");
  expect(control(loyalty, "Instalar").disabled).toBe(true);
  click(quotes, "Instalar");
  expect(container.querySelector('[role="progressbar"]')).not.toBeNull();
  for (let step = 0; step < 5; step += 1) advance(220);
  expect(container.querySelector("#datos").textContent).toContain("quote_items");
  click(quotes, "Desactivar");
  expect(container.querySelector("#datos").textContent).toContain("quote_items");
  click(quotes, "Activar");
  click(wallet, "Instalar");
  for (let step = 0; step < 5; step += 1) advance(220);
  click(loyalty, "Instalar");
  for (let step = 0; step < 5; step += 1) advance(220);
  expect(control(wallet, "Desactivar").disabled).toBe(true);
  const schema = container.querySelector("#datos").textContent;
  ["users", "quote_items", "loyalty_rules"].forEach(table => expect(schema).toContain(table));
});

it("ofrece enlaces internos, detalles del diagrama y el selector de tema", () => {
  container.querySelectorAll('.dp a[href^="#"]').forEach(link => {
    expect(container.querySelector(link.getAttribute("href"))).not.toBeNull();
  });
  click("#arquitectura", "Base de datos SQLite.");
  expect(container.querySelector(".dp-node-detail").textContent).toContain("esquema activo");
  act(() => container.querySelector(".dp-theme").click());
  expect(container.querySelector(".dp").classList.contains("dp-night")).toBe(true);
  expect(container.querySelector(".dp-brand img").getAttribute("src")).toBe("/assets/logoc.png");
});

