import React, { useEffect, useState } from "react";
import {
  buscarClavesProducto,
  buscarClavesUnidad,
  buscarUnidadesMedida,
} from "../../../services/taecontaApi";
import { useDebounce } from "../../../hooks/useDebounce";

export default function SatFields({ register, setValue, watch }) {
  const soldByWeight = watch("sold_by_weight");
  const [opcionesClaveProducto, setOpcionesClaveProducto] = useState([]);
  const [opcionesClaveUnidad, setOpcionesClaveUnidad] = useState([]);
  const [opcionesUnidadMedida, setOpcionesUnidadMedida] = useState([]);

  const claveProductoRHF = watch("clave_producto_servicio") || "";
  const claveUnidadRHF = watch("clave_unidad") || "";
  const unidadMedidaTextoRHF = watch("unidad_medida_texto") || "";
  const unidadMedidaIdRHF = watch("unidad_medida_id") || "";

  const [claveProdInput, setClaveProdInput] = useState("");
  const [claveUnidadInput, setClaveUnidadInput] = useState("");
  const [unidadMedidaInput, setUnidadMedidaInput] = useState("");

  // ✅ valores con debounce
  const debClaveProd = useDebounce(claveProdInput, 350);
  const debClaveUnidad = useDebounce(claveUnidadInput, 350);
  const debUnidadMedida = useDebounce(unidadMedidaInput, 350);

  // ✅ Sync al cargar/editar
  useEffect(() => {
    if (claveProductoRHF && claveProdInput === "") setClaveProdInput(String(claveProductoRHF));
    if (claveUnidadRHF && claveUnidadInput === "") setClaveUnidadInput(String(claveUnidadRHF));
    if (unidadMedidaTextoRHF && unidadMedidaInput === "") setUnidadMedidaInput(String(unidadMedidaTextoRHF));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveProductoRHF, claveUnidadRHF, unidadMedidaTextoRHF, unidadMedidaIdRHF]);

  // ✅ Buscar Unidad de Medida (debounced)
  useEffect(() => {
    let alive = true;

    (async () => {
      const q = (debUnidadMedida || "").trim();
      if (q.length < 2) {
        setOpcionesUnidadMedida([]);
        return;
      }
      try {
        const res = await buscarUnidadesMedida(q);
        if (alive) setOpcionesUnidadMedida((res || []).filter(item => !soldByWeight || String(item.simbolo).trim().toLowerCase() === "kg"));
      } catch (e) {
        if (alive) setOpcionesUnidadMedida([]);
      }
    })();

    return () => {
      alive = false;
    };
  }, [debUnidadMedida, soldByWeight]);

  // ✅ Buscar Clave Producto SAT (debounced)
  useEffect(() => {
    let alive = true;

    (async () => {
      const q = (debClaveProd || "").trim();
      if (q.length < 2) {
        setOpcionesClaveProducto([]);
        return;
      }
      try {
        const res = await buscarClavesProducto(q);
        if (alive) setOpcionesClaveProducto(res || []);
      } catch (e) {
        if (alive) setOpcionesClaveProducto([]);
      }
    })();

    return () => {
      alive = false;
    };
  }, [debClaveProd]);

  // ✅ Buscar Clave Unidad SAT (debounced)
  useEffect(() => {
    let alive = true;

    (async () => {
      const q = (debClaveUnidad || "").trim();
      if (q.length < 2) {
        setOpcionesClaveUnidad([]);
        return;
      }
      try {
        const res = await buscarClavesUnidad(q);
        if (alive) setOpcionesClaveUnidad(res || []);
      } catch (e) {
        if (alive) setOpcionesClaveUnidad([]);
      }
    })();

    return () => {
      alive = false;
    };
  }, [debClaveUnidad]);

  return (
    <>
      {/* Unidad de Medida */}
      <div className="position-relative">
        <label htmlFor="product-unit-search" className="form-label text-white">Unidad de medida</label>
        <input
          id="product-unit-search"
          type="text"
          className="form-control bg-secondary border-secondary text-white"
          placeholder="Pieza o kg"
          value={unidadMedidaInput}
          onChange={(e) => {
            const value = e.target.value;
            setUnidadMedidaInput(value);

            setValue("unidad_medida_texto", value);
            setValue("unidad_medida_id", "");
            setValue("unidad_medida", null);
          }}
        />

        <input type="hidden" {...register("unidad_medida_id")} />
        <input type="hidden" {...register("unidad_medida_texto")} />

        {opcionesUnidadMedida.length > 0 && (
          <div className="position-absolute bg-dark border border-secondary rounded shadow text-white"
            style={{ zIndex: 10, top: "100%", left: 0, right: 0, maxHeight: "200px", overflowY: "auto" }}>
            {opcionesUnidadMedida.map((item) => (
              <div
                key={item.id}
                className="px-2 py-1 product-sat-option"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  const valor = `${item.simbolo} - ${item.texto}`;
                  setUnidadMedidaInput(valor);
                  setValue("unidad_medida_id", item.id);
                  setValue("unidad_medida", null);
                  setValue("unidad_medida_texto", valor);
                  setOpcionesUnidadMedida([]);
                }}
              >
                {item.simbolo} - {item.texto}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clave Producto SAT */}
      <div className="position-relative">
        <label htmlFor="product-sat-search" className="form-label text-white">Clave SAT de producto</label>
        <input
          id="product-sat-search"
          type="text"
          className="form-control bg-secondary border-secondary text-white"
          placeholder="Ej. 10101502"
          value={claveProdInput}
          onChange={(e) => {
            const value = e.target.value;
            setClaveProdInput(value);
            setValue("clave_producto_servicio", value);
          }}
        />
        <input type="hidden" {...register("clave_producto_servicio")} />

        {opcionesClaveProducto.length > 0 && (
          <div className="position-absolute bg-dark border border-secondary rounded shadow text-white"
            style={{ zIndex: 10, top: "100%", left: 0, right: 0, maxHeight: "200px", overflowY: "auto" }}>
            {opcionesClaveProducto.map((item) => (
              <div
                key={item.clave}
                className="px-2 py-1 product-sat-option"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  const valor = `${item.clave} - ${item.descripcion}`;
                  setClaveProdInput(valor);
                  setValue("clave_producto_servicio", item.clave);
                  setOpcionesClaveProducto([]);
                }}
              >
                {item.clave} - {item.descripcion}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clave Unidad SAT */}
      <div className="position-relative">
        <label htmlFor="product-sat-unit-search" className="form-label text-white">Clave SAT de unidad</label>
        <input
          id="product-sat-unit-search"
          type="text"
          className="form-control bg-secondary border-secondary text-white"
          placeholder="Ej. KGM"
          value={claveUnidadInput}
          onChange={(e) => {
            const value = e.target.value;
            setClaveUnidadInput(value);
            setValue("clave_unidad", value);
          }}
        />
        <input type="hidden" {...register("clave_unidad")} />

        {opcionesClaveUnidad.length > 0 && (
          <div className="position-absolute bg-dark border border-secondary rounded shadow text-white"
            style={{ zIndex: 10, top: "100%", left: 0, right: 0, maxHeight: "200px", overflowY: "auto" }}>
            {opcionesClaveUnidad.map((item) => (
              <div
                key={item.clave}
                className="px-2 py-1 product-sat-option"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  const valor = `${item.clave} - ${item.descripcion}`;
                  setClaveUnidadInput(valor);
                  setValue("clave_unidad", item.clave);
                  setOpcionesClaveUnidad([]);
                }}
              >
                {item.clave} - {item.descripcion}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
