import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import InitialSkeleton from "./components/InitialSkeleton";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";
import About from "./pages/About";
import GuidingLight from "./pages/GuidingLight";
import TopManagement from "./pages/TopManagement";
import BoardOfDirectors from "./pages/BoardOfDirectors";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import EmiPage from "./pages/EmiPage";
import Apply from "./pages/Apply";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Partner from "./pages/Partner";
import Faq from "./pages/Faq";
import Policies from "./pages/Policies";
import PolicyDetail from "./pages/PolicyDetail";
import Downloads from "./pages/Downloads";
import Gallery from "./pages/Gallery";
import Careers from "./pages/Careers";
import Complaints from "./pages/Complaints";
import Branches from "./pages/Branches";
import Contact from "./pages/Contact";
import LoginPage from "./pages/LoginPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import DynamicSection from "./pages/DynamicSection";
import NotFound from "./pages/NotFound";
import ErrorBoundary from "./components/ErrorBoundary";

const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));

function LegacyHashRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    const redirectIfLegacyHash = () => {
      const hash = window.location.hash || "";
      const search = window.location.search || "";
      if (hash.startsWith("#/")) {
        const target = hash.slice(1) || "/";
        navigate(target, { replace: true });
      } else if (/^#admin(\/|$)/i.test(hash)) {
        const target = `/${hash.slice(1)}`;
        navigate(target, { replace: true });
      } else if (
        (hash.includes("type=recovery") ||
          search.includes("type=recovery") ||
          hash.includes("otp_expired") ||
          hash.includes("error_description=") ||
          search.includes("token_hash=")) &&
        !window.location.pathname.includes("reset-password")
      ) {
        navigate(`/reset-password${search}${hash}`, { replace: true });
      }
    };
    redirectIfLegacyHash();
    window.addEventListener("hashchange", redirectIfLegacyHash);
    return () => window.removeEventListener("hashchange", redirectIfLegacyHash);
  }, [navigate]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <LegacyHashRedirect />
        <ErrorBoundary>
        <Suspense fallback={<InitialSkeleton />}>
        <Routes>
          {/* Admin Routes */}
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/forgot-password" element={<ResetPasswordPage />} />
          <Route path="/admin/reset-password" element={<ResetPasswordPage />} />
          <Route path="/admin/forgot-password" element={<ResetPasswordPage />} />
          <Route path="/login" element={<Navigate to="/admin/login" replace />} />
          <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
          
          <Route 
            path="/admin/dashboard" 
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }   
          />
          <Route 
            path="/admin/dashboard/:tab" 
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }   
          />

          {/* Public Routes */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/guiding-light" element={<GuidingLight />} />
            <Route path="/top-management" element={<TopManagement />} />
            <Route path="/board-of-directors" element={<BoardOfDirectors />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:slug" element={<ProductDetail />} />
            <Route path="/emi-calculator" element={<EmiPage />} />
            <Route path="/apply" element={<Apply />} />
            <Route path="/customer-login" element={<Login />} />
            <Route path="/customer-register" element={<Register />} />
            <Route path="/user/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/partner" element={<Partner />} />
            <Route path="/faq" element={<Faq />} />
            <Route path="/policies" element={<Policies />} />
            <Route path="/policies/:slug" element={<PolicyDetail />} />
            <Route path="/downloads" element={<Downloads />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/careers" element={<Careers />} />
            <Route path="/careers/:jobId" element={<Careers />} />
            <Route path="/complaints" element={<Complaints />} />
            <Route path="/branches" element={<Branches />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/section/:slug" element={<DynamicSection />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  );
}   
  