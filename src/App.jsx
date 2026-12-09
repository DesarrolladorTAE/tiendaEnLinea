import { AccountProductsProvider } from "./components/account/AccountProducts";
import React, { Suspense, lazy, useEffect, useState } from "react";
import ViewReady from './components/loading/ViewReady';
import InstallPWAButton from './components/pwa/InstallPWAButton';
import AppLoading from './components/loading/AppLoading';
import ScrollToTop from "./helpers/scroll-top";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
  useMatch,
} from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  clearUser,
  loadUserFromStorage,
  setUser,
} from "./store/slices/userSlice";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import PublicOnlyRoute from "./routes/PublicOnlyRoute.jsx";
import TermsModal from "./components/modals/TermsModal";
import AvisosDialog from "./components/account/AvisosDialog";
import AdminRoutes from "./routes/AdminRoutes";
import AdminLayout from "./layouts/AdminLayout";
import PanelLayout from "./layouts/PanelLayout";
import Dashboard from "./pages/admin/Dashboard";
import axios from "../src/axiosConfig.js";
import SEO from "./components/seo";
import NotFound from "./pages/other/NotFound";
import SignalNotFound from "./pages/other/SignalNotFound";
import { LEGACY_ROUTES } from "./utils/publicSeo.mjs";
import { MARKETING_PAGES } from "./content/marketing.mjs";

// Home pages
const HomeFashionThree = lazy(() =>
  import("./pages/home/HomeFashionThree.jsx")
);

// Shop pages
const ShopGridRightSidebar = lazy(() =>
  import("./pages/shop/ShopGridRightSidebar.jsx")
);
const ShopGridPaquet = lazy(() => import("./pages/shop/ShopGridPaquet.jsx"));

// Product pages
const Product = lazy(() => import("./pages/shop-product/Product.jsx"));

// Other pages
const MyContacts = lazy(() => import("./pages/other/MyContacts.jsx"));
const MyAccount = lazy(() => import("./pages/other/MyAccount.jsx"));
const Wallet = lazy(() => import("./pages/other/Wallet.jsx"));
const Wishlist = lazy(() => import("./pages/other/Wishlist.jsx"));
const Compare = lazy(() => import("./pages/other/Compare.jsx"));
const HistorialRecargas = lazy(() =>
  import("./pages/other/HistorialRecargas.jsx")
);
const Integraciones = lazy(() => import("./pages/other/Integraciones.jsx"));
const PublicPackages = lazy(() => import("./pages/other/PublicPackages.jsx"));
const Agentes = lazy(() => import("./pages/other/Agentes.jsx"));
const Loginmui = lazy(() => import("./pages/other/loginmui.jsx"));
const SaldoRecarga = lazy(() => import("./pages/other/SaldoRecarga.jsx"));
const LegalTerms = lazy(() => import("./pages/other/LegalTerms.jsx"));
const LandingPage = lazy(() => import("./pages/landing/LandingPage.jsx"));

//Pages Admin
const Notifications = lazy(() => import("./pages/admin/Notifications.jsx"));
const Avisos = lazy(() => import("./pages/admin/Avisos.jsx"));
const Purchases = lazy(() => import("./pages/admin/Purchases.jsx"));
const Users = lazy(() => import("./pages/admin/Users.jsx"));

function MissingRoute() {
  const { isAuthenticated, sessionLoaded, user, token } = useSelector((state) => state.user);
  const adminPath = useMatch("/admin/*");
  const isPosSession = Boolean(token && token === localStorage.getItem("POS_TOKEN"));

  if (!sessionLoaded) return <AppLoading label="Recuperando tu sesión" />;
  if (!isAuthenticated) return <SignalNotFound />;
  if (adminPath && !isPosSession && ["admin", "superadmin"].includes(user?.role)) {
    return <AdminLayout><SignalNotFound embedded admin /></AdminLayout>;
  }
  return <PanelLayout><SignalNotFound embedded /></PanelLayout>;
}

const AppContent = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((state) => state.user.user);
  const token = useSelector((state) => state.user.token);
  const adminPath = useMatch("/admin/*");
  const pos = Boolean(token && token === localStorage.getItem("POS_TOKEN"));
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Detecta si estamos en la ruta de login
  const isLoginRoute = location.pathname === "/iniciar-sesion";

  // Cierra sesión y oculta el modal
  const handleLogout = () => {
    setShowTermsModal(false);
    dispatch(clearUser());
    navigate("/iniciar-sesion");
  };

  // Carga usuario al iniciar
  useEffect(() => {
    dispatch(loadUserFromStorage());
    if (!localStorage.getItem("token")) {
      dispatch(clearUser());
    }
  }, [dispatch]);

  // Muestra el modal solo si hay usuario y no ha aceptado términos
  useEffect(() => {
    if (user && !user.terminos) {
      setShowTermsModal(true);
    } else {
      setShowTermsModal(false);
    }
  }, [user]);

  // Acepta términos
  const aceptarTerminos = async () => {
    try {
      await axios.post(
        "/users/accept-terms",
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const updatedUser = { ...user, terminos: true };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      dispatch(setUser({ user: updatedUser, token }));
      setShowTermsModal(false);
    } catch (error) {
      console.error("Error al aceptar términos", error);
    }
  };

  return (
    <ScrollToTop>
      <SEO />
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
      {/* Solo renderiza el modal si hay usuario y NO estamos en la ruta de login */}
      {user && !isLoginRoute && (
        <TermsModal
          open={showTermsModal}
          onClose={handleLogout}
          onAccept={aceptarTerminos}
        />
      )}
      {user && token && (
        <AvisosDialog
          key={token}
          admin={Boolean(adminPath && !pos && ["admin", "superadmin"].includes(user.role))}
          pos={pos}
          bloqueado={isLoginRoute || !user.terminos || showTermsModal}
        />
      )}
      <ViewReady><Suspense fallback={<AppLoading />}>
        <Routes>
          {Object.entries(LEGACY_ROUTES).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={{ pathname: to, search: location.search, hash: location.hash }} replace />} />)}
          <Route path="/" element={<LandingPage />} />
          {Object.keys(MARKETING_PAGES).filter(path => path !== "/").map(path => <Route key={path} path={path} element={<LandingPage />} />)}
          <Route path="/paquetes" element={<PublicPackages />} />
          <Route path="/paquetes/companias/:companySlug" element={<PublicPackages />} />
          <Route path="/paquetes/recargas/:airtimeSlug" element={<PublicPackages />} />
          <Route path="/paquetes/:slug" element={<PublicPackages />} />
          <Route element={<PanelLayout />}>
            <Route path="/inicio" element={<HomeFashionThree />} />
            <Route path="/recargas" element={<ShopGridRightSidebar />} />
            <Route path="/ventas/paquetes" element={<ShopGridPaquet />} />
            <Route path="/product/:id" element={<Product />} />
            <Route path="/mi-cuenta" element={<MyAccount />} />
            <Route path="/monedero" element={<Wallet />} />
            <Route path="/recargar-saldo" element={<SaldoRecarga />} />
            <Route path="/contactos" element={<MyContacts />} />
            <Route path="/favoritos" element={<Wishlist />} />
            <Route path="/comparar" element={<Compare />} />
            <Route path="/ventas" element={<HistorialRecargas />} />
            <Route path="/tokens" element={<Integraciones />} />
            <Route path="/agentes" element={<Agentes />} />
          </Route>
          <Route path="/landing" element={<Navigate to="/" replace />} />
          <Route path="/terminos-condiciones" element={<LegalTerms />} />
          <Route
            path="/iniciar-sesion"
            element={
              <PublicOnlyRoute>
                <Loginmui />
              </PublicOnlyRoute>
            }
          />
          <Route element={<AdminRoutes />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="avisos" element={<Avisos />} />
              <Route path="purchases" element={<Purchases />} />
              <Route path="users" element={<Users />} />
            </Route>
          </Route>
          <Route path="*" element={<MissingRoute />} />
        </Routes>
      </Suspense></ViewReady>
      {!MARKETING_PAGES[location.pathname] && !location.pathname.startsWith("/paquetes") && <InstallPWAButton floating />}
    </ScrollToTop>
  );
};

class ScreenErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous) {
    if (this.state.failed && previous.locationKey !== this.props.locationKey) {
      this.setState({ failed: false });
    }
  }

  render() {
    return this.state.failed ? <NotFound systemError /> : this.props.children;
  }
}

function RoutedApp() {
  const { key } = useLocation();
  return (
    <ScreenErrorBoundary locationKey={key}>
      <AccountProductsProvider>
        <AppContent />
      </AccountProductsProvider>
    </ScreenErrorBoundary>
  );
}

const App = () => (
  <Router>
    <RoutedApp />
  </Router>
);

export default App;
