
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { Toaster } from "react-hot-toast";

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

  const protectedPage = (page) =>
    user ? page : <Navigate to="/login" replace />;

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: "#171916",
            color: "#F7F6F2",
            borderRadius: "12px",
            padding: "14px 18px",
            fontSize: "13px",
          },
          success: {
            iconTheme: {
              primary: "#B49A72",
              secondary: "#171916",
            },
          },
        }}
      />

      <Routes>
        {/* HOME */}
        <Route
          path="/"
          element={
            <Navigate
              to={user ? "/dashboard" : "/login"}
              replace
            />
          }
        />

        {/* AUTHENTICATION */}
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

        {/* DASHBOARD */}
        <Route
          path="/dashboard"
          element={protectedPage(<Dashboard />)}
        />

        {/* CLIENTS */}
        <Route
          path="/clients"
          element={protectedPage(<Clients />)}
        />

        {/* INVOICES LIST */}
        <Route
          path="/invoices"
          element={protectedPage(<Invoices />)}
        />

        {/* CRAFT.JS INVOICE DESIGNER */}
        <Route
          path="/invoices/designer"
          element={protectedPage(<InvoiceDesigner />)}
        />

        {/* CREATE INVOICE — USE CRAFT.JS DESIGNER */}
        <Route
          path="/invoices/create"
          element={protectedPage(<InvoiceDesigner />)}
        />

        {/* INVOICE PREVIEW */}
        <Route
          path="/invoices/:id"
          element={protectedPage(<InvoicePreview />)}
        />

        {/* PAYMENTS */}
        <Route
          path="/payments"
          element={protectedPage(<Payments />)}
        />

        {/* REPORTS */}
        <Route
          path="/reports"
          element={protectedPage(<Reports />)}
        />

        {/* SETTINGS */}
        <Route
          path="/settings"
          element={protectedPage(<Settings />)}
        />

        {/* FALLBACK */}
        <Route
          path="*"
          element={
            <Navigate
              to={user ? "/dashboard" : "/login"}
              replace
            />
          }
        />
      </Routes>
    </>
  );
}

export default App;