// src/components/admin/productForm/sections/LocationsProductSection.jsx
import React, { useMemo } from "react";
import { useFieldArray, useWatch } from "react-hook-form";
import FactorPricePreview from "../FactorPricePreview";

/**
 * Multi-almacén (WAREHOUSES)
 *
 * defaultValues necesarios:
 *  use_warehouse_inventory: false,
 *  warehouse_inventories: [],
 *
 * Reglas:
 *  - SIN variantes: qty por almacén es la fuente de existencias
 *  - CON variantes: aquí solo seleccionas almacenes (sin qty),
 *    el stock/precio por almacén va por variante (en VariantsEditor)
 */
export default function LocationsProductSection({
  control,
  register,
  watch,
  setValue,
  warehouses = [],
}) {
  const soldByWeight = watch("sold_by_weight");
  const useWarehouses = watch("use_warehouse_inventory");
  const factorMode = useWatch({ control, name: "price_mode" }) === "factor";
  const factor = useWatch({ control, name: "profit_factor" });
  const iva = useWatch({ control, name: "iva" });
  const productCost = useWatch({ control, name: "costo_compra" });

  // ✅ re-render confiable
  const rows = useWatch({ control, name: "warehouse_inventories" }) || [];
  const variants = useWatch({ control, name: "variants" }) || [];
  const hasVariants = variants.length > 0;


  const { fields, append, remove } = useFieldArray({
    control,
    name: "warehouse_inventories",
  });

  const addRow = () => {
    append({ warehouse_id: "", qty: "", price: "", purchase_cost: "" });
  };

  const sumQty = useMemo(() => {
    return (rows || []).reduce((acc, r) => acc + (Number(r?.qty) || 0), 0);
  }, [rows]);

  const validation = useMemo(() => {
    if (!useWarehouses) {
      return {
        level: "info",
        msg: "Sin almacenes: las existencias se administran en cada variante o en el producto simple.",
        ok: true,
      };
    }

    // validación base (sirve para ambos)
    if (!fields.length) {
      return {
        level: "error",
        msg: "Agrega al menos un almacén.",
        ok: false,
      };
    }

    const idsAll = (rows || []).map((r) => String(r?.warehouse_id ?? "").trim());
    const ids = idsAll.filter(Boolean);

    const missing = idsAll.some((x) => !x);
    const dup = ids.find((id, i) => ids.indexOf(id) !== i);

    if (missing) {
      return {
        level: "error",
        msg: "Hay filas sin almacén seleccionado.",
        ok: false,
      };
    }

    if (dup) {
      const name =
        warehouses.find((w) => String(w.id) === String(dup))?.name || dup;
      return {
        level: "error",
        msg: `El almacén "${name}" está repetido. Solo puedes ponerlo una vez.`,
        ok: false,
      };
    }

    // ✅ CON VARIANTES: aquí no validamos qty (porque irá por variante)
    if (hasVariants) {
      return {
        level: "info",
        msg:
          "Producto con VARIANTES: aquí seleccionas los almacenes activos. " +
          "El stock/precio por almacén se asigna dentro de cada variante (Variants).",
        ok: true,
      };
    }

    // ✅ SIN VARIANTES: validación estricta de cantidades
    const invalidQty = (rows || []).some((r) => {
      const v = r?.qty;
      if (v === "" || v === null || v === undefined) return false;
      const n = Number(v);
      return !Number.isFinite(n) || n < 0;
    });

    if (invalidQty) {
      return {
        level: "error",
        msg: "Hay cantidades inválidas (deben ser números >= 0).",
        ok: false,
      };
    }

    return {
      level: "success",
      msg: `Existencias totales en almacenes: ${sumQty}.`,
      ok: true,
    };
  }, [
    useWarehouses,
    hasVariants,
    fields.length,
    rows,
    warehouses,
    sumQty,
  ]);

  const distributeEvenly = () => {
    const n = rows.length;
    if (!n) return;

    const total = sumQty;
    if (!Number.isFinite(total) || total <= 0) return;

    // reparto en enteros
    const units = Math.round(total * 1000);
    const base = Math.floor(units / n);
    let remainder = units - base * n;

    rows.forEach((_, i) => {
      let q = base;
      if (remainder > 0) {
        q += 1;
        remainder -= 1;
      }
      setValue(`warehouse_inventories.${i}.qty`, q / 1000, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    });
  };

  const alertClass =
    validation.level === "success"
      ? "alert alert-success"
      : validation.level === "warning"
      ? "alert alert-warning"
      : validation.level === "error"
      ? "alert alert-danger"
      : "alert alert-info";

  return (
    <div className="row">
      <div className="col-12 mb-2">
        <div className="form-check form-switch">
          <input
            className="form-check-input"
            type="checkbox"
            id="useWarehouseInventory"
            {...register("use_warehouse_inventory")}
          />
          <label
            className="form-check-label text-white"
            htmlFor="useWarehouseInventory"
          >
            Usar inventario por almacén (multi-almacén)
          </label>
        </div>
        <small className="text-muted">
          Administra las existencias directamente en cada almacén. Con variantes, utiliza el detalle de cada variante.
        </small>
      </div>

      {useWarehouses && (
        <div className="col-12 mt-2">
          <div className={alertClass} style={{ borderRadius: 10 }}>
            {validation.msg}
          </div>
        </div>
      )}

      {!useWarehouses ? null : (
        <>
          <div className="col-12 d-flex gap-2 flex-wrap mt-2 align-items-center">
            <button
              type="button"
              className="btn btn-outline-info"
              onClick={addRow}
            >
              + Agregar almacén
            </button>

            {/* ✅ Solo para SIN variantes */}
            {!hasVariants && (
              <button
                type="button"
                className="btn btn-outline-light"
                onClick={distributeEvenly}
                disabled={rows.length < 2 || !sumQty}
                title="Redistribuye el total actual de los almacenes entre las filas"
              >
                Repartir en partes iguales
              </button>
            )}

            <div className="ms-auto text-light">
              {!hasVariants ? (
                <>
                  <small className="text-white">Total asignado:</small>{" "}
                  <strong>{sumQty}</strong>
                </>
              ) : (
                <>
                  <small className="text-white">Almacenes activos:</small>{" "}
                  <strong>{fields.length}</strong>{" "}
                  <small className="text-white">/ Variantes:</small>{" "}
                  <strong>{variants.length}</strong>
                </>
              )}
            </div>
          </div>

          {fields.length === 0 ? (
            <div className="col-12 mt-3">
              <p className="text-muted mb-0">
                Agrega al menos un almacén para asignar inventario.
              </p>
            </div>
          ) : (
            <div className="col-12 mt-3">
              {fields.map((f, i) => (
                <div
                  key={f.id}
                  className="border rounded p-3 mb-3"
                  style={{ borderColor: "rgba(255,255,255,0.12)" }}
                >
                  <div className="d-flex justify-content-between align-items-center">
                    <strong className="text-white">Almacén #{i + 1}</strong>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => remove(i)}
                    >
                      Quitar
                    </button>
                  </div>

                  <div className="row mt-2">
                    <div className="col-md-5 mb-2">
                      <label className="form-label text-white">Almacén</label>
                      <select
                        className="form-control"
                        {...register(`warehouse_inventories.${i}.warehouse_id`)}
                      >
                        <option value="">Selecciona...</option>
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* ✅ SOLO SIN VARIANTES mostramos qty/precio/costo */}
                    {!hasVariants && (
                      <>
                        <div className="col-md-3 mb-2">
                          <label className="form-label text-white">
                            {soldByWeight ? "Existencia (kg)" : "Stock en almacén"}
                          </label>
                          <input
                            className="form-control"
                            type="number"
                            step="0.001"
                            min="0"
                            placeholder="0"
                            {...register(`warehouse_inventories.${i}.qty`)}
                          />
                        </div>

                        <div className="col-md-2 mb-2">
                          <label className="form-label text-white">
                            {soldByWeight ? "Precio por kg" : factorMode ? "Precio guardado" : "Precio (opcional)"}{" "}
                            <span title="Si vacío, usa el global">❓</span>
                          </label>
                          <input
                            className="form-control"
                            type="number"
                            step="0.01"
                            readOnly={factorMode}
                            placeholder="si vacío: global"
                            {...register(`warehouse_inventories.${i}.price`)}
                          />
                        </div>

                        <div className="col-md-2 mb-2">
                          <label className="form-label text-white">
                            Costo (opcional){" "}
                            <span title="Si vacío, usa el global">❓</span>
                          </label>
                          <input
                            className="form-control"
                            type="number"
                            step="0.01"
                            placeholder="purchase_cost"
                            {...register(`warehouse_inventories.${i}.purchase_cost`)}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {!hasVariants ? (
                    <div>
                      {factorMode ? <FactorPricePreview cost={rows[i]?.purchase_cost} fallbackCost={productCost} factor={factor} iva={iva} /> : <small className="text-white">Si dejas precio/costo vacío, se usa el global.</small>}
                    </div>
                  ) : (
                    <small className="text-white">
                      Con variantes: el stock/precio por almacén se define dentro
                      de cada variante.
                    </small>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
