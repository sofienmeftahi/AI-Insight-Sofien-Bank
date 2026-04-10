import { Navigate, Route, Routes } from 'react-router-dom'

import { FloatingSidebarLayout } from './components/layouts'
import { AuthProvider, ProtectedRoute } from './context/auth'
import { useAuth } from './hooks/use-auth'
import { AnalyticsBuilderPage } from './pages/analytics-builder-page'
import { LoginPage, SignupPage } from './pages/auth-pages'
import { ChatPage } from './pages/chat-page'
import { StaticDashboardPage } from './pages/dashboard-page'

function AppRoutes() {
  const { session } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={session?.token ? <Navigate to="/analytics" replace /> : <LoginPage />} />
      <Route path="/signup" element={session?.token ? <Navigate to="/analytics" replace /> : <SignupPage />} />
      <Route
        path="/"
        element={(
          <ProtectedRoute>
            <FloatingSidebarLayout />
          </ProtectedRoute>
        )}
      >
        <Route index element={<Navigate to="/analytics" replace />} />
        <Route path="dashboard" element={<StaticDashboardPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="analytics" element={<AnalyticsBuilderPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/analytics" replace />} />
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
