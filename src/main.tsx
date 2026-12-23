import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Storefront from "./store/Storefront";
import "./styles.css";

// The admin page is a separate download, fetched only when someone opens /admin.
const Admin = lazy(() => import("./admin/Admin"));
const loading = <div className="state"><span className="spinner" role="status" aria-label="Loading" /></div>;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={loading}><Admin /></Suspense>} />
        <Route path="*" element={<Storefront />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
