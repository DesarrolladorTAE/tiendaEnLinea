import React, { useEffect, useId } from "react";
import { Box, Button, Dialog, DialogActions, DialogTitle } from "@mui/material";
import { FaRegSmileBeam, FaSmileWink } from "react-icons/fa";
import confetti from "canvas-confetti";

export default function AnimatedModal({ isOpen, onRequestClose, message = "¡Hasta luego!", tipo = "bye" }) {
  const titleId = useId();
  useEffect(() => {
    if (!isOpen) return;
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#005d9c", "#38b6ff", "#e6f4ff"],
      disableForReducedMotion: true,
    });
  }, [isOpen]);

  const Icon = tipo === "bye" ? FaSmileWink : FaRegSmileBeam;
  return (
    <Dialog open={isOpen} onClose={onRequestClose} aria-labelledby={titleId} maxWidth="xs" fullWidth>
      <DialogTitle id={titleId} sx={{ textAlign: "center" }}>
        <Box sx={{ color: "primary.main", mb: 1.5 }}><Icon size={48} aria-hidden="true" /></Box>
        {message}
      </DialogTitle>
      <DialogActions sx={{ justifyContent: "center" }}>
        <Button onClick={onRequestClose} variant="contained">Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
}
