import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "../../axiosConfig";
import withAuth from "../../components/withAuth";
import SEO from "../../components/seo";
import { motion } from "framer-motion";
import { Container, Box, Typography } from "@mui/material";
import Swal from "../../layouts/panelAlert";

// COMPONENTES
import RecargaDepositInfo from "../../components/saldorecarga/RecargaDepositInfo";
import RecargaForm from "../../components/saldorecarga/RecargaForm";
import RecargaHistory from "../../components/saldorecarga/RecargaHistory";



const SolicitarRecarga = () => {
  const user = useSelector((state) => state.user.user);
  const referencia = `TLR${user?.id}`;

  const [receiptFile, setReceiptFile] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [filtroEstado, setFiltroEstado] = useState("todos");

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

  const historyFiltrada = history.filter((item) => {
    if (filtroEstado === "todos") return true;
    return item.status === filtroEstado;
  });

  return (
    <>
      <SEO titleTemplate="Solicitar Recarga" />
      {/* FONDO BLANCO premium */}
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          py: 0,
          bgcolor: "background.default",
        }}
      >
        {/* blobs sutiles */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            bgcolor: "background.default",
          }}
        />

        <Container maxWidth={false} disableGutters sx={{ position: "relative", zIndex: 1 }}>
          {/* Header */}
          <Box className="tlr-dashboard-brand-card tlr-commission-hero" sx={{ mb: 1.5, p: { xs: 1.5, md: 2 }, borderRadius: "14px" }}>
            <Typography
              component="h1"
              variant="h5"
              sx={{
                fontWeight: 800,
              }}
            >
              Recargar saldo
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              Solicita saldo con tu comprobante de depósito o transferencia.
            </Typography>
          </Box>

          {/* Grid de Cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
              gap: 1.5,
              alignItems: "stretch",
              mb: 3,
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              style={{ height: "100%" }}
            >
              <RecargaDepositInfo bancos={bancos} referencia={referencia} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06 }}
              style={{ height: "100%" }}
            >
              <RecargaForm
                submitting={submitting}
                onSubmit={onSubmit}
                receiptFile={receiptFile}
                setReceiptFile={setReceiptFile}
              />
            </motion.div>
          </Box>

          {/* Historial dentro de card */}
          <Box
            sx={{
              borderRadius: "14px",
              overflow: "hidden",
              background: "var(--tlr-surface, #fff)",
              border: 1,
              borderColor: "divider",
            }}
          >
            <RecargaHistory
              historyFiltrada={historyFiltrada}
              loading={loading}
              filtroEstado={filtroEstado}
              setFiltroEstado={setFiltroEstado}
              fetchHistory={fetchHistory}
            />
          </Box>
        </Container>
      </Box>
    </>
  );
};

export default withAuth(SolicitarRecarga);
