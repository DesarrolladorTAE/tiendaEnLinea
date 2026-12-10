import React, { useEffect, useState } from "react";
import { Box, Stack, Typography } from "@mui/material";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import client from "../../config/axiosClientPOS";
import { getPOSProductImage } from "../../utils/posInventory";
import { quickSaleName, quickSaleProductId } from "../../utils/posQuickSale";

export default function QuickSalePhoto({ product, posId, catalogImage, classic }) {
  const productId = quickSaleProductId(product);
  const knownImage = getPOSProductImage(product) ?? catalogImage;
  const [detailImage, setDetailImage] = useState(null);
  const [failedImage, setFailedImage] = useState(null);
  const source = knownImage ?? detailImage;

  useEffect(() => {
    if (knownImage || !Number.isSafeInteger(productId) || productId <= 0) return;
    const controller = new AbortController();
    client.get(`/pos/products/${productId}`, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted || quickSaleProductId(data?.product) !== productId ||
            (data?.pos?.id != null && Number(data.pos.id) !== Number(posId))) return;
        setDetailImage(getPOSProductImage(data.product));
      })
      .catch(() => { /* The photo is optional for checkout. */ });
    return () => controller.abort();
  }, [knownImage, posId, productId]);

  return (
    <Box component="figure" sx={{
      position: "relative", display: "grid", placeItems: "center", m: 0, minWidth: 0,
      aspectRatio: "16 / 9", maxHeight: 230, overflow: "hidden",
      border: "1px solid", borderColor: classic ? "#cfe3fa" : "#eadcb8", borderRadius: classic ? 4 : 3,
      background: classic ? "linear-gradient(145deg, #edf5ff, #f8fbff)" : "linear-gradient(145deg, #fff7df, #fffdf7)",
      "@container quick-sale (min-width: 580px)": { aspectRatio: "1 / 1", maxHeight: "none" },
    }}>
      {source && source !== failedImage ? (
        <Box component="img" src={source} alt={quickSaleName(product)} onError={() => setFailedImage(source)}
          sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", boxSizing: "border-box", p: 1.25, objectFit: "contain" }} />
      ) : (
        <Stack alignItems="center" spacing={0.5} sx={{ color: classic ? "#46688d" : "#79612e" }}>
          <Inventory2OutlinedIcon aria-hidden="true" sx={{ fontSize: 42 }} />
          <Typography variant="body2" color="inherit">Sin foto</Typography>
        </Stack>
      )}
    </Box>
  );
}
