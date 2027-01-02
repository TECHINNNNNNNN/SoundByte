import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import Book from './book/Book/Book'
import LogIn from './book/LogIn/LogIn'
import ForgotPaper from './book/papers/ForgotPaper/ForgotPaper'
import PrivacyPaper from './book/papers/PrivacyPaper/PrivacyPaper'
import ResetPaper from './book/papers/ResetPaper/ResetPaper'
import UnsubscribePaper from './book/papers/UnsubscribePaper/UnsubscribePaper'
import SignUp from './book/SignUp/SignUp'
import AuthCallback from './components/AuthCallback'
import ProtectedRoute from './components/ProtectedRoute'
import StartAtTop from './components/StartAtTop'
import Landing from './landing/Landing/Landing'
import PageTitle from './seo/PageTitle/PageTitle'
import Stall from './stall/Stall/Stall'
import AccountPaper from './table/papers/AccountPaper/AccountPaper'
import AllShowsPaper from './table/papers/AllShowsPaper/AllShowsPaper'
import AskPaper from './table/papers/AskPaper/AskPaper'
import ChangePaper from './table/papers/ChangePaper/ChangePaper'
import ChatPaper from './table/papers/ChatPaper/ChatPaper'
import ConfirmPaper from './table/papers/ConfirmPaper/ConfirmPaper'
import DeletePaper from './table/papers/DeletePaper/DeletePaper'
import EpisodesPaper from './table/papers/EpisodesPaper/EpisodesPaper'
import NamePaper from './table/papers/NamePaper/NamePaper'
import NotPaidPaper from './table/papers/NotPaidPaper/NotPaidPaper'
import OrderPaper from './table/papers/OrderPaper/OrderPaper'
import PaidPaper from './table/papers/PaidPaper/PaidPaper'
import ShowPaper from './table/papers/ShowPaper/ShowPaper'
import Table from './table/Table/Table'
import Counter from './visits/Counter/Counter'
import './index.css'

function App() {
  return (
    <Router>
      <StartAtTop />
      <PageTitle />
      <Counter />
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/about" element={<Stall />} />

          {/* The account book, and the papers that come up over it */}
          <Route element={<Book />}>
            <Route path="/login" element={<LogIn />} />
            <Route path="/register" element={<SignUp />} />
            <Route path="/forgot-password" element={<ForgotPaper />} />
            <Route path="/reset-password" element={<ResetPaper />} />
            <Route path="/unsubscribe" element={<UnsubscribePaper />} />
            <Route path="/privacy" element={<PrivacyPaper />} />
          </Route>
          <Route path="/auth/callback" element={<AuthCallback />} />

          <Route element={<ProtectedRoute />}>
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
              <Route path="/confirm-email" element={<ConfirmPaper />} />
              <Route path="/payment/success" element={<PaidPaper />} />
              <Route path="/payment/canceled" element={<NotPaidPaper />} />
            </Route>
          </Route>

          {/* Catch all - redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App
