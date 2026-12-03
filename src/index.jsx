import React from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "./App.jsx";
import { store } from "./store/store.jsx";
import PersistProvider from "./store/providers/persist-provider.jsx";
import { setProducts } from "./store/slices/product-slice.jsx";
import products from "./data/products.json";
import "animate.css";
import "swiper/swiper-bundle.min.css";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import "./assets/scss/style.scss";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "leaflet/dist/leaflet.css";
import { CssBaseline } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import ThemeToggle, { useColorMode } from "./components/ThemeToggle";
import { panelTheme, darkPanelTheme } from "./layouts/panelTheme";
import { HelmetProvider } from "react-helmet-async";
import NavidadToggle from "./components/NavidadToggle";

// 🧩 Inicializa los productos en Redux
store.dispatch(setProducts(products));

// 🧱 Render principal
const container = document.getElementById("root");
const root = createRoot(container);

function ThemedApp() {
  const mode = useColorMode();
  return (
    <ThemeProvider theme={mode === "dark" ? darkPanelTheme : panelTheme}>
      <CssBaseline enableColorScheme />
      <HelmetProvider><App /></HelmetProvider>
      <ThemeToggle floating />
    </ThemeProvider>
  );
}

root.render(
  <Provider store={store}>
    <PersistProvider>
          {/* 🎄 Botón y nieve global */}
      {/* <NavidadToggle /> */}
      <ThemedApp />
    </PersistProvider>
  </Provider>
);
