import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute    from './components/ProtectedRoute';
import Navbar            from './components/Navbar';

import Login              from './pages/Login';
import Register           from './pages/Register';
import CustomerDashboard  from './pages/CustomerDashboard';
import WarehouseDashboard from './pages/WarehouseDashboard';
import ManageProducts     from './pages/ManageProducts';
import LogsPage           from './pages/LogsPage';

import './App.css';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <div className="container">
          <Routes>
            {/* Public */}
            <Route path="/"         element={<Navigate to="/login" replace />} />
            <Route path="/login"    element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Customer only */}
            <Route path="/customer" element={
              <ProtectedRoute roles={['customer']}>
                <CustomerDashboard />
              </ProtectedRoute>
            } />

            {/* Warehouse manager only */}
            <Route path="/warehouse" element={
              <ProtectedRoute roles={['warehouse_manager']}>
                <WarehouseDashboard />
              </ProtectedRoute>
            } />
            <Route path="/products/manage" element={
              <ProtectedRoute roles={['warehouse_manager']}>
                <ManageProducts />
              </ProtectedRoute>
            } />

            {/* All authenticated users — role-filtered inside */}
            <Route path="/logs" element={
              <ProtectedRoute roles={['customer', 'warehouse_manager']}>
                <LogsPage />
              </ProtectedRoute>
            } />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
