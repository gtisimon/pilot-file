import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { AuthProvider } from './lib/auth'
import Layout, { RequireAuth } from './components/Layout'
import Home from './pages/Home'
import Courses from './pages/Courses'
import CourseDetail from './pages/CourseDetail'
import Book from './pages/Book'
import BookingStatus from './pages/BookingStatus'
import { Login, ResetPassword, Signup } from './pages/Auth'
import { Privacy, Terms, TermsOfUse } from './pages/Legal'
import Account from './pages/Account'
import Logbook from './pages/Logbook'
import LogbookPrint from './pages/LogbookPrint'
import Resources, { ResourceView } from './pages/Resources'
import Jobs, { JobDetail } from './pages/Jobs'
import EmployerPage from './pages/Employer'
import Admin from './pages/Admin'
import Pilots from './pages/Pilots'
import Hire from './pages/Hire'
import Gigs, { GigDetail, GigNew } from './pages/Gigs'
import Market, { MarketDetail, MarketEdit } from './pages/Market'
import { Empty } from './components/ui'

// In the mobile app, links back from Paystack or email (pilotfile.co.za/...) open the matching screen.
function DeepLinks() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const sub = CapApp.addListener('appUrlOpen', ({ url }) => {
      const u = new URL(url)
      window.location.href = u.pathname + u.search + u.hash
    })
    return () => { sub.then((s) => s.remove()) }
  }, [])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <DeepLinks />
        <Routes>
          <Route path="logbook/print" element={<RequireAuth><LogbookPrint /></RequireAuth>} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="courses" element={<Courses />} />
            <Route path="courses/:slug" element={<CourseDetail />} />
            <Route path="book/:sessionId" element={<Book />} />
            <Route path="booking/:reference" element={<BookingStatus />} />
            <Route path="login" element={<Login />} />
            <Route path="signup" element={<Signup />} />
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="terms" element={<Terms />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="terms-of-use" element={<TermsOfUse />} />
            <Route path="resources" element={<Resources />} />
            <Route path="resources/:id" element={<ResourceView />} />
            <Route path="jobs" element={<Jobs />} />
            <Route path="hire" element={<Hire />} />
            <Route path="projects" element={<Gigs />} />
            <Route path="projects/new" element={<RequireAuth><GigNew /></RequireAuth>} />
            <Route path="projects/:id" element={<GigDetail />} />
            {/* Old links from when projects were called gigs */}
            <Route path="gigs" element={<Navigate to="/projects" replace />} />
            <Route path="gigs/new" element={<Navigate to="/projects/new" replace />} />
            <Route path="gigs/:id" element={<OldGigLink />} />
            <Route path="jobs/:id" element={<JobDetail />} />
            <Route path="market" element={<Market />} />
            <Route path="market/new" element={<RequireAuth><MarketEdit /></RequireAuth>} />
            <Route path="market/:id" element={<MarketDetail />} />
            <Route path="market/:id/edit" element={<RequireAuth><MarketEdit /></RequireAuth>} />
            <Route path="account" element={<RequireAuth><Account /></RequireAuth>} />
            <Route path="logbook" element={<RequireAuth><Logbook /></RequireAuth>} />
            <Route path="pilots" element={<RequireAuth><Pilots /></RequireAuth>} />
            <Route path="employer" element={<RequireAuth><EmployerPage /></RequireAuth>} />
            <Route path="admin" element={<RequireAuth role="admin"><Admin /></RequireAuth>} />
            <Route path="*" element={<Empty>Page not found.</Empty>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

function OldGigLink() {
  const { id } = useParams()
  return <Navigate to={`/projects/${id}`} replace />
}
