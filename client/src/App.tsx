
import type { ReactNode } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { Toaster } from "react-hot-toast";
import { useEffect } from "react";
import toast from "react-hot-toast";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import Invoices from "./pages/Invoices";
import InvoicePreview from "./pages/InvoicePreview";
import InvoiceDesigner from "./pages/InvoiceDesigner";
import Payments from "./pages/Payments";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";

function App() {
  const { user } = useAuth();
    const protectedPage = (page: ReactNode): ReactNode =>
    user ? page : <Navigate to="/login" replace />;

  return (
    <>
      <Toaster
        position="top-right"
        reverseOrder={false}
        gutter={10}
        toastOptions={{
          duration: 3000,

          style: {
            background: "#171916",
            color: "#F7F6F2",
            border: "1px solid #B49A72",
            borderRadius: "14px",
            padding: "14px 18px",
            fontSize: "13px",
            fontWeight: 500,
            boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
          },

          success: {
            duration: 3000,
            iconTheme: {
              primary: "#B49A72",
              secondary: "#171916",
            },
          },

          error: {
            duration: 4000,
            iconTheme: {
              primary: "#F87171",
              secondary: "#171916",
            },
          },

          loading: {
            iconTheme: {
              primary: "#B49A72",
              secondary: "#171916",
            },
          },
        }}
      />

      <Routes>
        <Route
          path="/"
          element={
            <Navigate to={user ? "/dashboard" : "/login"} replace />
          }
        />

        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login />
            )
          }
        />

        <Route path="/dashboard" element={protectedPage(<Dashboard />)} />
        <Route path="/clients" element={protectedPage(<Clients />)} />
        <Route path="/invoices" element={protectedPage(<Invoices />)} />

        <Route
          path="/invoices/designer"
          element={protectedPage(<InvoiceDesigner />)}
        />

        <Route
          path="/invoices/create"
          element={protectedPage(<InvoiceDesigner />)}
        />

        <Route
          path="/invoices/:id"
          element={protectedPage(<InvoicePreview />)}
        />

        <Route path="/payments" element={protectedPage(<Payments />)} />
        <Route path="/reports" element={protectedPage(<Reports />)} />
        <Route path="/settings" element={protectedPage(<Settings />)} />

        <Route
          path="*"
          element={
            <Navigate to={user ? "/dashboard" : "/login"} replace />
          }
        />
      </Routes>
    </>
  );
}

export default App;
