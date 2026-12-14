import { useEffect } from 'react'
import { useAppState } from './context/appState'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import ApplicantAnalysisPage from './pages/ApplicantAnalysisPage'
import ReviewerDashboardPage from './pages/ReviewerDashboardPage'

export default function App() {
  const { route, user, navigate } = useAppState()

  // Keep browser URL aligned with role-based access rules
  useEffect(() => {
    if (route === '/login' && user) {
      navigate(user.role === 'reviewer' ? '/review' : '/analysis')
      return
    }
    if (route === '/analysis') {
      if (!user) {
        navigate('/login')
      } else if (user.role === 'reviewer') {
        navigate('/review')
      }
      return
    }
    if (route === '/review') {
      if (!user) {
        navigate('/login')
      } else if (user.role === 'applicant') {
        navigate('/analysis')
      }
    }
  }, [route, user, navigate])

  if (route === '/login') {
    return user ? (
      user.role === 'reviewer' ? (
        <ReviewerDashboardPage />
      ) : (
        <ApplicantAnalysisPage />
      )
    ) : (
      <LoginPage />
    )
  }

  if (route === '/analysis') {
    if (!user) return <LoginPage />
    return user.role === 'reviewer' ? <ReviewerDashboardPage /> : <ApplicantAnalysisPage />
  }

  if (route === '/review') {
    if (!user) return <LoginPage />
    return user.role === 'applicant' ? <ApplicantAnalysisPage /> : <ReviewerDashboardPage />
  }

  return <LandingPage />
}
