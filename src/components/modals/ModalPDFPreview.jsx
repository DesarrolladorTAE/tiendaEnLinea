import React, { useEffect, useState } from "react";
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";

const ModalPDFPreview = ({ open, onClose, pdfUrl, nombreArchivo = "factura.pdf" }) => {
  const [result, setResult] = useState(null);
  const current = result?.source === pdfUrl ? result : null;

  useEffect(() => {
    if (!open || !pdfUrl) return;
    const controller = new AbortController();
    let objectUrl;
    setResult(null);

    async function load() {
      try {
        const response = await fetch(pdfUrl, { signal: controller.signal });
        if (!response.ok) throw new Error("El servidor no devolvió el archivo.");
        const file = await response.blob();
        const header = await file.slice(0, 1024).text();
        if (!header.includes("%PDF-")) throw new Error("El archivo recibido no es un PDF.");
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(file.slice(0, file.size, "application/pdf"));
        setResult({ source: pdfUrl, url: objectUrl });
      } catch {
        if (!controller.signal.aborted) setResult({ source: pdfUrl, failed: true });
      }
    }

    void load();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, pdfUrl]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Vista previa PDF</DialogTitle>
      <DialogContent dividers sx={{ height: "80vh" }}>
        {current?.url ? (
          <iframe src={current.url} title="Factura PDF" width="100%" height="100%" style={{ border: 0, display: "block" }} />
        ) : current?.failed || !pdfUrl ? (
          <Alert severity="warning">No se pudo cargar la vista previa. Usa «Abrir PDF» para intentar abrir el archivo en otra pestaña.</Alert>
        ) : (
          <CircularProgress size={24} aria-label="Cargando PDF" />
        )}
      </DialogContent>
      <DialogActions>
        <Button component="a" href={current?.url || pdfUrl} disabled={!pdfUrl} target="_blank" rel="noopener noreferrer">
          Abrir PDF
        </Button>
        <Button component="a" href={current?.url} download={nombreArchivo} disabled={!current?.url} variant="contained" color="error">
          Descargar PDF
        </Button>
        <Button onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ModalPDFPreview;
