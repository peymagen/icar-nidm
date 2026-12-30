import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import { ADMIN_PATH } from "./api/client";
import { ReactNode } from "react";

import Home from "./pages/Home";
import BuyAnimals from "./pages/BuyAnimals";
import AnimalDetail from "./pages/AnimalDetail";
import Inputs from "./pages/Inputs";
import ProductDetail from "./pages/ProductDetail";
import Checkout from "./pages/Checkout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VendorRegister from "./pages/VendorRegister";
import VendorDashboard from "./pages/VendorDashboard";
import VendorProducts from "./pages/VendorProducts";
import VendorOrders from "./pages/VendorOrders";
import BuyerDashboard from "./pages/BuyerDashboard";
import SellerDashboard from "./pages/SellerDashboard";
import SellerListings from "./pages/SellerListings";
import ListingForm from "./pages/ListingForm";
import Certificates from "./pages/Certificates";
import CertificateApply from "./pages/CertificateApply";
import CertificateView from "./pages/CertificateView";
import Subscription from "./pages/Subscription";
import Admin from "./pages/Admin";
import AdminUserDetail from "./pages/AdminUserDetail";
import About from "./pages/About";
import KmsArticle from "./pages/KmsArticle";
import StaticPage from "./pages/StaticPage";
import Contact from "./pages/Contact";
import Faq from "./pages/Faq";
import Sitemap from "./pages/Sitemap";
import NotFound from "./pages/NotFound";

function Protected({ children, roles }: { children: ReactNode; roles?: string[] }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="loading">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={roleHome(user.role)} replace />;
  return <>{children}</>;
}

/** Each role's default landing. */
function roleHome(role: string) {
  return role === "admin" ? ADMIN_PATH : role === "seller" ? "/seller" : role === "supplier" ? "/vendor" : "/buyer";
}

/** /dashboard sends each role to its own workspace. */
function Dashboard() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={roleHome(user.role)} replace />;
}

export default function App() {
  const SELLER = ["seller", "admin"];
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/buy-animals" element={<BuyAnimals />} />
      <Route path="/animals/:id" element={<AnimalDetail />} />
      <Route path="/inputs" element={<Inputs />} />
      <Route path="/inputs/:id" element={<ProductDetail />} />
      <Route path="/checkout" element={<Protected><Checkout /></Protected>} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/vendor/register" element={<VendorRegister />} />
      <Route path="/dashboard" element={<Dashboard />} />

      <Route path="/buyer" element={<Protected><BuyerDashboard /></Protected>} />
      <Route path="/buyer/orders" element={<Protected><BuyerDashboard tab="orders" /></Protected>} />
      <Route path="/buyer/enquiries" element={<Protected><BuyerDashboard tab="enquiries" /></Protected>} />
      <Route path="/buyer/saved" element={<Protected><BuyerDashboard tab="saved" /></Protected>} />

      <Route path="/sell" element={<Navigate to="/seller/listings" replace />} />
      <Route path="/seller" element={<Protected roles={SELLER}><SellerDashboard /></Protected>} />
      <Route path="/seller/enquiries" element={<Protected roles={SELLER}><SellerDashboard tab="received" /></Protected>} />
      <Route path="/seller/sent" element={<Protected roles={SELLER}><SellerDashboard tab="sent" /></Protected>} />
      <Route path="/seller/listings" element={<Protected roles={SELLER}><SellerListings /></Protected>} />
      <Route path="/seller/listings/new" element={<Protected roles={SELLER}><ListingForm /></Protected>} />
      <Route path="/seller/listings/:id/edit" element={<Protected roles={SELLER}><ListingForm /></Protected>} />
      <Route path="/vendor" element={<Protected roles={["supplier", "admin"]}><VendorDashboard /></Protected>} />
      <Route path="/vendor/orders" element={<Protected roles={["supplier", "admin"]}><VendorOrders /></Protected>} />
      <Route path="/vendor/products" element={<Protected roles={["supplier", "admin"]}><VendorProducts /></Protected>} />
      <Route path="/subscription" element={<Protected><Subscription /></Protected>} />
      <Route path={ADMIN_PATH} element={<Protected roles={["admin"]}><Admin /></Protected>} />
      <Route path={`${ADMIN_PATH}/users/:id`} element={<Protected roles={["admin"]}><AdminUserDetail /></Protected>} />

      <Route path="/certification" element={<Certificates />} />
      <Route path="/certification/apply" element={<Protected roles={["seller", "admin"]}><CertificateApply /></Protected>} />
      <Route path="/certificates/:id" element={<CertificateView />} />

      {/* Knowledge Management + information + policy pages (SOW); content served from the CMS tables */}
      <Route path="/kms" element={<About kms />} />
      <Route path="/kms/:slug" element={<KmsArticle />} />
      <Route path="/about" element={<About />} />
      <Route path="/about-ndri" element={<StaticPage slug="about-ndri" />} />
      <Route path="/director-message" element={<StaticPage slug="director-message" />} />
      <Route path="/help" element={<StaticPage slug="help" />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/feedback" element={<Contact feedback />} />
      <Route path="/faq" element={<Faq />} />
      <Route path="/sitemap" element={<Sitemap />} />
      <Route path="/privacy" element={<StaticPage slug="privacy" />} />
      <Route path="/terms" element={<StaticPage slug="terms" />} />
      <Route path="/copyright" element={<StaticPage slug="copyright" />} />
      <Route path="/hyperlinking" element={<StaticPage slug="hyperlinking" />} />
      <Route path="/accessibility" element={<StaticPage slug="accessibility" />} />
      <Route path="/disclaimer" element={<StaticPage slug="disclaimer" />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
