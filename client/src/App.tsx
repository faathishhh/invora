
import { lazy, Suspense, type ReactNode } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { Toaster } from "react-hot-toast";

const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Clients = lazy(() => import("./pages/Clients"));
const Invoices = lazy(() => import("./pages/Invoices"));
const Drafts = lazy(() => import("./pages/Drafts"));
const InvoicePreview = lazy(() => import("./pages/InvoicePreview"));
const InvoiceDesigner = lazy(() => import("./pages/InvoiceDesigner"));
const Payments = lazy(() => import("./pages/Payments"));
const Reports = lazy(() => import("./pages/Reports"));
const Settings = lazy(() => import("./pages/Settings"));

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

      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#F7F6F2]">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#B49A72] border-t-transparent" />
              <p className="text-sm text-[#171916]">
                Loading INVORA...
              </p>
            </div>
          </div>
        }
      >
        <Routes>
          <Route
            path="/"
            element={
              <Navigate
                to={user ? "/dashboard" : "/login"}
                replace
              />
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

          <Route
            path="/dashboard"
            element={protectedPage(<Dashboard />)}
          />

          <Route
            path="/clients"
            element={protectedPage(<Clients />)}
          />

          <Route
            path="/invoices"
            element={protectedPage(<Invoices />)}
          />

          {/* Draft invoices */}
          <Route
            path="/invoices/drafts"
            element={protectedPage(<Drafts />)}
          />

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

          <Route
            path="/payments"
            element={protectedPage(<Payments />)}
          />

          <Route
            path="/reports"
            element={protectedPage(<Reports />)}
          />

          <Route
            path="/settings"
            element={protectedPage(<Settings />)}
          />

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
      </Suspense>
    </>
  );
}

export default App;
