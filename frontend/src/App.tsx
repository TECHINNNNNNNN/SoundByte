import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import Book from './book/Book/Book'
import LogIn from './book/LogIn/LogIn'
import SignUp from './book/SignUp/SignUp'
import ForgotPassword from './components/ForgotPassword'
import ResetPassword from './components/ResetPassword'
import Unsubscribe from './components/Unsubscribe'
import ConfirmEmail from './components/ConfirmEmail'
import AuthCallback from './components/AuthCallback'
import ProtectedRoute from './components/ProtectedRoute'
import StartAtTop from './components/StartAtTop'
import Landing from './landing/Landing/Landing'
import PaymentSuccess from './pages/Payment/Success'
import PaymentCanceled from './pages/Payment/Canceled'
import AccountPaper from './table/papers/AccountPaper/AccountPaper'
import AllShowsPaper from './table/papers/AllShowsPaper/AllShowsPaper'
import AskPaper from './table/papers/AskPaper/AskPaper'
import ChangePaper from './table/papers/ChangePaper/ChangePaper'
import ChatPaper from './table/papers/ChatPaper/ChatPaper'
import DeletePaper from './table/papers/DeletePaper/DeletePaper'
import EpisodesPaper from './table/papers/EpisodesPaper/EpisodesPaper'
import NamePaper from './table/papers/NamePaper/NamePaper'
import OrderPaper from './table/papers/OrderPaper/OrderPaper'
import ShowPaper from './table/papers/ShowPaper/ShowPaper'
import Table from './table/Table/Table'
import { Toaster } from 'react-hot-toast'
import './index.css'

function App() {
  return (
    <Router>
      <StartAtTop />
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'white',
              color: '#374151',
              padding: '16px',
              borderRadius: '12px',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
              border: '1px solid #e5e7eb',
              fontWeight: '500',
            },
            success: {
              style: {
                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                border: '1px solid #86efac',
                color: '#166534',
              },
              iconTheme: {
                primary: '#22c55e',
                secondary: '#f0fdf4',
              },
            },
            error: {
              style: {
                background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
                border: '1px solid #fca5a5',
                color: '#991b1b',
              },
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fef2f2',
              },
            },
            loading: {
              style: {
                background: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
                border: '1px solid #d8b4fe',
                color: '#6b21a8',
              },
              iconTheme: {
                primary: '#a855f7',
                secondary: '#faf5ff',
              },
            },
          }}
        />
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Landing />} />
          <Route element={<Book />}>
            <Route path="/login" element={<LogIn />} />
            <Route path="/register" element={<SignUp />} />
          </Route>
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/auth/callback" element={<AuthCallback />} />

          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/confirm-email" element={<ConfirmEmail />} />

            {/* The table, and the papers you can pick up from it */}
            <Route element={<Table />}>
              <Route path="/dashboard" />
              <Route path="/dashboard/new" element={<OrderPaper />} />
              <Route path="/dashboard/shows" element={<AllShowsPaper />} />
              <Route path="/digest/:digestId" element={<ShowPaper />} />
              <Route path="/digest/:digestId/episodes" element={<EpisodesPaper />} />
              <Route path="/digest/:digestId/change" element={<ChangePaper />} />
              <Route path="/profile" element={<AccountPaper />} />
              <Route path="/profile/name" element={<NamePaper />} />
              <Route path="/profile/delete" element={<DeletePaper />} />
              <Route path="/playground" element={<AskPaper />} />
              <Route path="/playground/chat/:conversationId" element={<ChatPaper />} />
            </Route>

            {/* Payment routes */}
            <Route path="/payment/success" element={<PaymentSuccess />} />
            <Route path="/payment/canceled" element={<PaymentCanceled />} />
          </Route>

          {/* Catch all - redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App