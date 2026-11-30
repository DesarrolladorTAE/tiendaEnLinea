import React, { Suspense, lazy } from "react";
import StorefrontLoading from "./components/storefront/StorefrontLoading";
import ScrollToTop from "./helpers/scroll-top";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import AdminRoutes from "./routes/AdminRoutes";
import SuperAdminRoutes from "./routes/SuperAdminRoutes";
import WhatsappButton from "./components/WhatsappButton";
import { Toaster } from "react-hot-toast";
import GtmPageViewTracker from "./components/tracking/GtmPageViewTracker.jsx";
import { DESKTOP_PROJECT_PATH, PROJECTS_PATH } from "./pages/projects/projectCatalog.mjs";

const HomeFashionSix = lazy(() => import("./pages/home/HomeFashionSix.jsx"));
const HomeFurniture = lazy(() => import("./pages/home/HomeFurniture.jsx"));
const ShipmentTracking = lazy(() => import("./pages/shop/ShipmentTracking.jsx"));
const ProjectsPage = lazy(() => import("./pages/projects/ProjectsPage.jsx"));
const DesktopProject = lazy(() => import("./pages/projects/desktop/DesktopProject.jsx"));
const LandingPage = lazy(() => import("./pages/home/LandingPage.jsx"));
const HomePage = lazy(() => import("./pages/home/HomePage.jsx"));
const PlatformPage = lazy(() => import("./pages/home/PlatformPage.jsx"));
const FeaturesPage = lazy(() => import("./pages/home/FeaturesPage.jsx"));
const PlansPage = lazy(() => import("./pages/home/PlansPage.jsx"));
const ContactPage = lazy(() => import("./pages/home/ContactPage.jsx"));

// const LoginRegister = lazy(() => import("./pages/other/LoginRegister.jsx"));

/* =========================================================
   BLOGS
========================================================= */

const Blogs = lazy(() => import("./pages/home/components/Blogs.jsx"));
const BlogDetail = lazy(() => import("./pages/home/components/BlogDetail.jsx"));
const LoginRegister = lazy(() => import("./pages/other/LoginRegister.jsx"));
const Renovar = lazy(() => import("./pages/other/Renovar.jsx"));
const Terminos = lazy(() => import("./pages/other/TerminosCondiciones.jsx"));
const NotFound = lazy(() => import("./pages/other/NotFound.jsx"));
const PublicInvoicePage = lazy(() => import("./pages/facturacion/PublicInvoicePage.jsx"),);
const POSWrapper = lazy(() => import("./wrappers/POSWrapper"));
const PersonalizacionSitio = lazy(() => import("./pages/other/PersnalizacionSitio.jsx"),);
const ProductPdfImportPage = lazy(() => import("./pages/productos/ProductPdfImportPage.jsx"),);

/* =========================================================
   DOMINIOS PERSONALIZADOS
========================================================= */

const getCustomStore = () => {
  const hostname = window.location.hostname.toLowerCase().replace(/^www\./, "");

  const customDomains = {
    "latehuanita.mx": "la-tehuanita",
  };

  return customDomains[hostname] || null;
};

const App = () => {
  const customStoreSlug = getCustomStore();

  return (
    <Router>
      <GtmPageViewTracker />

      <ScrollToTop>
        <Toaster position="top-right" reverseOrder={false} />

        <Suspense
          fallback={
            customStoreSlug || window.location.pathname.startsWith("/tienda/") ? <StorefrontLoading storeSlug={customStoreSlug || decodeURIComponent(window.location.pathname.split("/")[2] || "")} /> : <div className="flone-preloader-wrapper">
              <div className="flone-preloader">
                <span />
                <span />
              </div>
            </div>
          }
        >
          <Routes>
            <Route path={PROJECTS_PATH} element={<ProjectsPage />} />
            <Route path={DESKTOP_PROJECT_PATH} element={<DesktopProject />} />
            <Route path="/seguimiento" element={<ShipmentTracking />} />
            <Route path="/tienda/:storeSlug/seguimiento" element={<ShipmentTracking />} />
            {/* ==========================================
                DOMINIO PERSONALIZADO
            ========================================== */}

            {customStoreSlug && (
              <Route
                path="/"
                element={
                  <PersonalizacionSitio customStoreSlug={customStoreSlug} />
                }
              />
            )}
            {customStoreSlug && <Route path="/producto/:productId" element={<PersonalizacionSitio customStoreSlug={customStoreSlug} />} />}

            {/* ==========================================
                LANDING PRINCIPAL
            ========================================== */}

            {!customStoreSlug && (
              <Route element={<LandingPage />}>
                <Route index element={<HomePage />} />
                <Route path="/platform" element={<PlatformPage />} />
                <Route path="/features" element={<FeaturesPage />} />
                <Route path="/services" element={<PlansPage />} />
                <Route path="/contact" element={<ContactPage />} />

                <Route
                  path="/contact"
                  element={<ContactPage />}
                />

                {/* ======================================
                    BLOGS
                ====================================== */}

                <Route
                  path="/blogs"
                  element={<Blogs />}
                />

                <Route
                  path="/blogs/:postSlug"
                  element={<BlogDetail />}
                />

              </Route>
            )}

            {/* ==========================================
                TIENDAS
            ========================================== */}

            <Route
              path="/tienda/:storeSlug"
              element={<PersonalizacionSitio />}
            />
            <Route path="/tienda/:storeSlug/producto/:productId" element={<PersonalizacionSitio />} />

            {/* ==========================================
                DEMÁS RUTAS
            ========================================== */}

            <Route path="/home-fashion-six" element={<HomeFashionSix />} />
            <Route path="/home-furniture" element={<HomeFurniture />} />
            <Route path="/login-register" element={<LoginRegister />} />
            <Route path="/renovar" element={<Renovar />} />
            <Route path="/terminos-y-condiciones" element={<Terminos />} />
            <Route
              path="/productos/importar-pdf"
              element={<ProductPdfImportPage />}
            />

            {AdminRoutes}

            {SuperAdminRoutes}

            <Route
              path="/prueba/pos"
              element={<POSWrapper />}
            />

            <Route
              path="/facturacion-publica/:token"
              element={<PublicInvoicePage />}
            />

            {/* ==========================================
                404
            ========================================== */}

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ScrollToTop>

      {!customStoreSlug && <WhatsappButton />}
    </Router>
  );
};

export default App;
