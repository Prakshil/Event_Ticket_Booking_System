import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthProvider'
import { AdminPage } from './pages/AdminPage'
import { EventsPage } from './pages/EventsPage'
import { LoginPage } from './pages/LoginPage'
import { MyBookingsPage } from './pages/MyBookingsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'

/**
 * Composition root: providers, layout and the route table. Screens own their own data, so
 * there is deliberately no global store here.
 */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="flex min-h-screen flex-col bg-slate-50">
          <Navbar />

          <main className="flex-1">
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Every event and booking screen needs a session; the API enforces it too. */}
              <Route element={<ProtectedRoute />}>
                <Route path="/events" element={<EventsPage />} />
                <Route path="/bookings" element={<MyBookingsPage />} />
              </Route>

              <Route element={<ProtectedRoute adminOnly />}>
                <Route path="/admin" element={<AdminPage />} />
              </Route>

              <Route path="/" element={<Navigate to="/events" replace />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>

          <footer className="border-t border-slate-200 bg-white">
            <div className="mx-auto w-full max-w-6xl px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
              Event Ticket Booking · Prices in INR, inclusive of taxes.
            </div>
          </footer>
        </div>
      </AuthProvider>
    </BrowserRouter>
  )
}
