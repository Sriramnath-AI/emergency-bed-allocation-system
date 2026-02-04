import { Routes, Route } from "react-router-dom";
import { Auth } from "./Auth";
import PatientDashboard from "./PatientDashboard";
import AdminDashboard from "./client/AdminDashboard";
import { useState } from "react";
import ProtectedRoute from "./ProtectedRoute";

function App() {
  const [, setLoggedIn] = useState(false);

  return (
    <Routes>
      <Route path="/" element={<Auth setLoggedIn={setLoggedIn} />} />
      <Route
        path="/patient"
        element={
          <ProtectedRoute requiredRole="patient">
            <PatientDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
