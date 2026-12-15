import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "../../axiosConfig";
import withAuth from "../../components/withAuth";
import SEO from "../../components/seo";
import { Box, LinearProgress, Paper, Stack, Typography } from "@mui/material";
import Swal from "../../layouts/panelAlert";

// COMPONENTES
import RecargaDepositInfo from "../../components/saldorecarga/RecargaDepositInfo";
import RecargaForm from "../../components/saldorecarga/RecargaForm";
import RecargaHistory from "../../components/saldorecarga/RecargaHistory";
import AvisoVacaciones from "../../layouts/AvisoVacaciones";
import useVacaciones from "../../utils/useVacaciones";
import { vacaciones } from "../../utils/vacaciones.mjs";
import { horarioSaldo } from "../../utils/horarioSaldo.mjs";



const SolicitarRecarga = () => {
  const estado = useVacaciones();
  const mostrarCierre = () => Swal.fire({
    icon: "info",
    title: "¡Ups!",
    text: "Las solicitudes estarán disponibles desde el 28 de diciembre de 2026.",
  });
  const user = useSelector((state) => state.user.user);
  const referencia = `TLR${user?.id}`;

  const [receiptFile, setReceiptFile] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const bancos = [
    {
      bank: "Santander",
      logo: "/assets/img/santander.png",
      accountNumber: "6551128849",
      clabe: "014261655112884941",
      oxxo: "5579-0890-0687-2124",
      beneficiary: "Tecnologías Administrativas ELAD S. de R.L. de C.V.",
    },
  ];

  useEffect(() => {
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get("/ver-recargastra");
      setHistory(data);
    } catch (error) {
      console.error("Error cargando historial", error);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async ({ amount }, reset) => {
    if (vacaciones() === "cerrado") return mostrarCierre();
    const { abierto, proxima } = horarioSaldo();
    if (!abierto) {
      const { isConfirmed } = await Swal.fire({
        icon: "question",
        title: "¿Deseas enviar tu solicitud fuera del horario de atención?",
        html: `El equipo está fuera de línea. Si envías tu solicitud ahora, quedará registrada y la revisaremos para validarla cuando retomemos la atención.
          <br><br>Inicio estimado de la revisión:<br><strong>${proxima}</strong><br>Hora de Ciudad de México.`,
        showCancelButton: true,
        confirmButtonText: "Sí, enviar solicitud",
        cancelButtonText: "Cancelar",
      });
      if (!isConfirmed) return;
      if (vacaciones() === "cerrado") return mostrarCierre();
    }
    setSubmitting(true);
    const cleanAmount = amount.replace(/[$,]/g, "");
    const formData = new FormData();
    formData.append("monto", cleanAmount);
    if (receiptFile) formData.append("comprobante", receiptFile);

    try {
      await axios.post("/recargar-saldo", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      Swal.fire({
        icon: "success",
        title: "🚀 Solicitud enviada",
        timer: 1500,
        showConfirmButton: false,
      }).then(() => {
        reset({ amount: "" });
        setReceiptFile(null);
        fetchHistory();
      });
    } catch (error) {
      if (error.code === "ERR_CANCELED" && vacaciones() === "cerrado") return mostrarCierre();
      Swal.fire({
        icon: "error",
        title: "❌ Error al solicitar recarga",
      }).then(() => {
        reset({ amount: "" });
        setReceiptFile(null);
        fetchHistory();
      });
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Stack spacing={1.5}>
      <SEO titleTemplate="Recargar saldo" />
      <Typography component="h1" variant="h4" className="tlr-panel-page-title">Recargar saldo</Typography>
      {estado && <AvisoVacaciones cerrado={estado === "cerrado"} />}

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 }}>
        <RecargaDepositInfo bancos={bancos} referencia={referencia} />
        <RecargaForm
          cerrado={estado === "cerrado"}
          mostrarCierre={mostrarCierre}
          submitting={submitting}
          onSubmit={onSubmit}
          receiptFile={receiptFile}
          setReceiptFile={setReceiptFile}
        />
      </Box>

      <Paper component="section" variant="outlined" sx={{ minWidth: 0, p: { xs: 1.5, sm: 2 } }}>
        {loading && <LinearProgress aria-label="Cargando historial" sx={{ mb: 1 }} />}
        <RecargaHistory historyFiltrada={history} fetchHistory={fetchHistory} />
      </Paper>
    </Stack>
  );
};

export default withAuth(SolicitarRecarga);
