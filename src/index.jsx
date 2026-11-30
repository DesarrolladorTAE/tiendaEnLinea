<<<<<<< HEAD
import React from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";

import App from "./App.jsx";
import { store } from "./store/store.jsx";
import PersistProvider from "./store/providers/persist-provider.jsx";
import { AuthProvider } from "./context/AuthContext";
import "bootstrap-icons/font/bootstrap-icons.css";

import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

// import NavidadToggle from "./components/NavidadToggle";

// Estilos
import "swiper/swiper-bundle.min.css";
import "./assets/scss/style.scss";
import "./i18n";

// Montar la app
const container = document.getElementById("root");
const root = createRoot(container);

root.render(
  <Provider store={store}>
    <PersistProvider>
      <AuthProvider>
        {/* 🎄 Botón y nieve global */}
        {/* <NavidadToggle /> */}

        {/* Tu app normal */}
        <App />
      </AuthProvider>
    </PersistProvider>
  </Provider>
);
=======
import React from "react";
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import App from "./App.jsx";
import { store } from "./store/store.jsx";
import PersistProvider from "./store/providers/persist-provider.jsx";
import { setProducts } from "./store/slices/product-slice.jsx";
import 'animate.css';
import 'swiper/swiper-bundle.min.css';
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import "./assets/scss/style.scss";
import "./i18n";

// 2. Crea el root ANTES
const container = document.getElementById('root');
const root = createRoot(container);

// 3. Fetch de productos desde la API
const fetchProducts = async () => {
  try {
    const response = await fetch("https://mitiendaenlineamx.com.mx/api/products", {
      headers: {
        "X-Store-Name": "Tienda Zapatos MX",
        "Content-Type": "application/json"
      }
    });

    const data = await response.json();

    if (response.ok) {
      store.dispatch(setProducts(data));
    } else {
      console.error("Error del servidor:", data.error || data);
    }
  } catch (error) {
    console.error("Error al cargar productos desde la API:", error);
  }

  // 4. Renderiza la app
  root.render(
    <Provider store={store}>
      <PersistProvider>
        <App />
      </PersistProvider>
    </Provider>
  );
};

// 5. Llama a la función
fetchProducts();
>>>>>>> 227dd02b00f7b0a336962987c866f0b3f77aba4b
