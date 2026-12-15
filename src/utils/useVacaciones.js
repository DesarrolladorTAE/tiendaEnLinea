import { useEffect, useState } from "react";
import { vacaciones } from "./vacaciones.mjs";

export default function useVacaciones() {
  const [estado, setEstado] = useState(vacaciones);
  useEffect(() => {
    if (!estado) return;
    const actualizar = () => setEstado(vacaciones());
    const timer = setInterval(actualizar, 1000);
    window.addEventListener("focus", actualizar);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", actualizar);
    };
  }, [estado]);
  return estado;
}
