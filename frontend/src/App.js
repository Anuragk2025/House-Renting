import "@/App.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { Navbar } from "@/components/layout/Navbar";
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { PropertyDetailPage } from "@/pages/PropertyDetailPage";
import { OwnerDashboardPage } from "@/pages/OwnerDashboardPage";
import { TenantDashboardPage } from "@/pages/TenantDashboardPage";
import { AdminDashboardPage } from "@/pages/AdminDashboardPage";
import { PropertyFormPage } from "@/pages/PropertyFormPage";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { NotFoundPage } from "@/pages/NotFoundPage";

function App() {
  return (
    <AuthProvider>
      <FavoritesProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-stone-50 text-stone-900">
            <Navbar />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/properties/:propertyId" element={<PropertyDetailPage />} />
              <Route
                path="/owner"
                element={
                  <ProtectedRoute allowedRoles={["owner", "admin"]}>
                    <OwnerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tenant"
                element={
                  <ProtectedRoute allowedRoles={["tenant"]}>
                    <TenantDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/list-property"
                element={
                  <ProtectedRoute allowedRoles={["owner", "admin"]}>
                    <PropertyFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/properties/:propertyId/edit"
                element={
                  <ProtectedRoute allowedRoles={["owner", "admin"]}>
                    <PropertyFormPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <Toaster position="top-right" richColors />
          </div>
        </BrowserRouter>
      </FavoritesProvider>
    </AuthProvider>
  );
}

export default App;
