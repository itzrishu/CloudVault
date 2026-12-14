import { Toaster } from 'react-hot-toast'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import { AuthProvider, useAuth } from './context/AuthContext'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import FilesPage from './pages/FilesPage'
import FoldersPage from './pages/FoldersPage'
import ProfilePage from './pages/ProfilePage'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-slate-500">Loading CloudVault...</div>
  return user ? children : <Navigate to="/auth" replace />
}

function RoutesView() {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/files" element={<FilesPage mode="files" />} />
        <Route path="/folders" element={<FoldersPage />} />
        <Route path="/recent" element={<FilesPage mode="recent" />} />
        <Route path="/starred" element={<FilesPage mode="starred" />} />
        <Route path="/trash" element={<FilesPage mode="trash" />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <RoutesView />
        <Toaster position="top-right" />
      </AuthProvider>
    </BrowserRouter>
  )
}
