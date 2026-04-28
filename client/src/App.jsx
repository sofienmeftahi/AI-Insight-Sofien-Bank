import { Navigate, Route, Routes } from 'react-router-dom'

import { FloatingSidebarLayout } from './components/layouts'
import { AuthProvider, ProtectedRoute } from './context/auth'
import { useAuth } from './hooks/use-auth'
import { LoginPage, SignupPage } from './pages/auth-pages'
import { ChatPage } from './pages/chat-page'
import { StaticDashboardPage } from './pages/dashboard-page'
import MLCreditPage from './pages/ml-page'

function AppRoutes() {
  const { session } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={session?.token ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/signup" element={session?.token ? <Navigate to="/dashboard" replace /> : <SignupPage />} />
      <Route
        path="/"
        element={(
          <ProtectedRoute>
            <FloatingSidebarLayout />
          </ProtectedRoute>
        )}
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<StaticDashboardPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="ml-predictor" element={<MLCreditPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}

export default App
