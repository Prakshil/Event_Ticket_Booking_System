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
        <div className="flex min-h-[100dvh] flex-col bg-[#FAF9F6] text-stone-900">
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

          <footer className="border-t border-stone-200/80 bg-white/80">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-stone-500 sm:px-6 lg:px-8">
              <span>Event Tickets · Live inventory &amp; instant seat reservation</span>
              <span>All prices in INR (₹)</span>
            </div>
          </footer>
        </div>
      </AuthProvider>
    </BrowserRouter>
  )
}
