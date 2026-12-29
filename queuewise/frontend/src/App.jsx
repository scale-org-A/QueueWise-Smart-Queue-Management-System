import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/shared/Navbar'
import { PageLoader } from './components/shared/Loaders'

import HomePage           from './pages/HomePage'
import LoginPage          from './pages/LoginPage'
import RegisterPage       from './pages/RegisterPage'
import QueuesPage         from './pages/QueuesPage'
import QueueDetailPage    from './pages/QueueDetailPage'
import MyTokensPage       from './pages/MyTokensPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import CreateQueuePage    from './pages/CreateQueuePage'

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth()
  if (loading)   return <PageLoader />
  if (!user)     return <Navigate to="/login" replace />
  if (adminOnly && !isAdmin) return <Navigate to="/queues" replace />
  return children
}

function AppRoutes() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <Routes>
        <Route path="/"         element={<HomePage />} />
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/queues"   element={<QueuesPage />} />
        <Route path="/queues/:id" element={<QueueDetailPage />} />

        <Route path="/my-tokens" element={
          <ProtectedRoute><MyTokensPage /></ProtectedRoute>
        } />

        <Route path="/admin" element={
          <ProtectedRoute adminOnly><AdminDashboardPage /></ProtectedRoute>
        } />
        <Route path="/admin/queues/new" element={
          <ProtectedRoute adminOnly><CreateQueuePage /></ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
