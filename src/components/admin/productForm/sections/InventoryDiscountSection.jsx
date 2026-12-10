import React from "react";
import Box from "@mui/material/Box";
import ProductField from "../../../admin/ProductField";
import SatFields from "../SatFields";

const panelClass = "rounded-3 px-3 py-2 h-100";

export default function InventoryDiscountSection({
  register,
  errors,
  watch,
  setValue,
  hasVariants,
  batchTrackingEnabled = false,
  control,
  isEdit = false,
}) {
  const discount = watch("discount");
  const useWarehouses = watch("use_warehouse_inventory");
  const detailInventory = hasVariants || useWarehouses;
  const sellWithoutStock = watch("sell_without_stock");
  const soldByWeight = watch("sold_by_weight");
  const trackBatches = watch("batch_tracking_enabled");
  const batchInventory = batchTrackingEnabled || trackBatches;
  const incompatibleInventory = detailInventory || batchInventory;

  return (
    <Box className="row g-2 text-white" sx={{
      colorScheme: "dark",
      "& section": { backgroundColor: "rgba(255,255,255,.035)" },
      "& h3, & label, & p, & small, & .form-control, & .form-control:focus": { color: "#fff !important" },
      "& .form-label": { mb: 0.5 },
      "& .form-control": { py: 0.5, fontSize: "0.875rem" },
      "& .form-control::placeholder": { color: "#fff", opacity: 0.8 },
      "& .discount-fields > div": { width: "100%", mb: "0 !important" },
      "& .product-sat-option": { overflowWrap: "anywhere" },
      "& .product-sat-option:hover": { backgroundColor: "rgba(255,255,255,.12)" },
    }}>
      <div className="col-12 col-lg-6">
        <section className={panelClass} aria-labelledby="inventory-sale-heading">
          <h3 id="inventory-sale-heading" className="h6 fw-bold mb-2">Cómo se vende</h3>
          <div className="form-check form-switch mb-2">
            <input id="sell-without-stock" type="checkbox" className="form-check-input"
              aria-describedby="sell-without-stock-help" aria-disabled={!sellWithoutStock && !!incompatibleInventory}
              {...register("sell_without_stock", {
                onChange: event => {
                  if (event.target.checked && incompatibleInventory) {
                    setValue("sell_without_stock", false, { shouldDirty: true });
                  }
                },
              })} />
            <label htmlFor="sell-without-stock" className="form-check-label fw-semibold">Vender sin controlar existencias</label>
            <small id="sell-without-stock-help" className="d-block mt-1">
              {!sellWithoutStock && incompatibleInventory
                ? "Disponible para productos sin variantes, almacenes ni lotes."
                : "Permite vender con stock en cero. Las ventas y devoluciones no cambian el saldo."}
            </small>
          </div>
          <div className="form-check form-switch">
            <input id="sold-by-weight" type="checkbox" className="form-check-input"
              aria-describedby={soldByWeight ? "sold-by-weight-help" : undefined}
              {...register("sold_by_weight", {
                onChange: event => {
                  if (event.target.checked && !sellWithoutStock) {
                    setValue("use_warehouse_inventory", true, { shouldDirty: true });
                  }
                },
              })} />
            <label htmlFor="sold-by-weight" className="form-check-label fw-semibold">Vender por peso (kg)</label>
            {soldByWeight && (
              <small id="sold-by-weight-help" className="d-block mt-1">
                Elige la unidad kg y captura el precio por kilo.
              </small>
            )}
          </div>
        </section>
      </div>

      <div className="col-12 col-lg-6">
        <section className={panelClass} aria-labelledby="inventory-stock-heading">
          <h3 id="inventory-stock-heading" className="h6 fw-bold mb-2">Existencias</h3>
          {sellWithoutStock && <p className="small mb-0">Control de existencias desactivado.</p>}
          {!batchInventory && !detailInventory && (
            <div className={sellWithoutStock ? "d-none" : "mb-2"}>
              <label htmlFor="product-stock" className="form-label">Stock</label>
              <input id="product-stock" type="number" step="0.01" min="0" inputMode="decimal"
                className="form-control bg-secondary border-secondary text-light"
                readOnly={sellWithoutStock}
                {...register("stock", {
                  shouldUnregister: true,
                  required: !sellWithoutStock ? "El stock es obligatorio" : false,
                  valueAsNumber: true,
                  min: { value: 0, message: "El stock no puede ser negativo" },
                })} />
              {errors?.stock && <small className="text-danger">{errors.stock.message}</small>}
            </div>
          )}
          {!sellWithoutStock && (
            <>
              {batchInventory ? (
                <p className="small mb-2">Registra existencias en Lotes y Entradas.</p>
              ) : detailInventory && (
                <p className="small mb-2">
                  Administra las existencias en {useWarehouses ? "Multi-almacenes" : "Variantes"}.
                </p>
              )}
              <div className="form-check form-switch">
                <input id="batch-tracking-enabled" type="checkbox" className="form-check-input" {...register("batch_tracking_enabled")} />
                <label htmlFor="batch-tracking-enabled" className="form-check-label fw-semibold">Controlar existencias por lote</label>
              </div>
              {trackBatches && (
                <div className="mt-2 ms-3">
                  <label className="form-check">
                    <input type="checkbox" className="form-check-input" {...register("expiration_required")} />
                    <span className="form-check-label">Pedir fecha de caducidad en entradas</span>
                  </label>
                  <p className="small mt-2 mb-0">
                    {isEdit ? "Si ya tienes stock, usa Apertura conciliada en Administrar lotes."
                      : "El producto inicia en cero. Registra el stock en Entradas."}
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <div className="col-12 col-lg-8">
        <section className={panelClass} aria-labelledby="inventory-fiscal-heading">
          <h3 id="inventory-fiscal-heading" className="h6 fw-bold mb-2">Unidad y datos fiscales</h3>
          <Box sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr))" },
            gap: 1,
            "& > div": { minWidth: 0 },
          }}>
            <SatFields register={register} setValue={setValue} watch={watch} control={control} errors={errors} />
          </Box>
        </section>
      </div>

      <div className="col-12 col-lg-4">
        <section className={panelClass} aria-labelledby="inventory-discount-heading">
          <h3 id="inventory-discount-heading" className="h6 fw-bold mb-2">Descuento</h3>
          <div className="row g-2 discount-fields">
            <ProductField label="Descuento (%)" name="discount" type="number" register={register} errors={errors} />
            {Number(discount) > 0 && (
              <ProductField label="Fin de la oferta" name="offerEnd" type="datetime-local" register={register} errors={errors} />
            )}
          </div>
        </section>
      </div>
    </Box>
  );
}
