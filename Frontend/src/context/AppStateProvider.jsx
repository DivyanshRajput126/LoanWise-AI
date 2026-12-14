import { useCallback, useEffect, useState } from 'react'
import {
  apiChatWithAssistant,
  apiCreateChallenge,
  apiFetchMyChallenges,
  apiFetchMyPredictions,
  apiFetchReviewChallenges,
  apiLogin,
  apiPredictLoan,
  apiRegister,
  apiReplyToChallenge,
  apiSubmitAuditDecision,
  apiSubmitFeedback,
} from '../services/loanAnalysisService'
import { AppStateContext } from './appState'

const AUTH_STORAGE_KEY = 'loanwise_auth_session'

function loadStoredSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    return raw ? JSON.parse(raw) : { user: null, token: null }
  } catch {
    return { user: null, token: null }
  }
}

const VALID_ROUTES = new Set(['/', '/login', '/analysis', '/review'])

function normalizePath(path) {
  return VALID_ROUTES.has(path) ? path : '/'
}

export function AppStateProvider({ children }) {
  const [session, setSession] = useState(loadStoredSession)
  const [cases, setCases] = useState([])
  const [savedPredictions, setSavedPredictions] = useState([])
  const [casesLoading, setCasesLoading] = useState(false)
  const [casesError, setCasesError] = useState('')
  const [route, setRoute] = useState(() => normalizePath(window.location.pathname))

  const { user, token } = session

  useEffect(() => {
    const handlePopState = () => {
      setRoute(normalizePath(window.location.pathname))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = useCallback((to) => {
    const target = normalizePath(to)
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target)
    }
    setRoute(target)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  function persistSession(nextSession) {
    setSession(nextSession)
    if (nextSession?.user && nextSession?.token) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextSession))
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY)
    }
  }

  const refreshCases = useCallback(
    async (activeUser = user, activeToken = token) => {
      if (!activeUser || !activeToken) {
        setCases([])
        setSavedPredictions([])
        return
      }
      setCasesLoading(true)
      setCasesError('')
      try {
        if (activeUser.role === 'reviewer') {
          const list = await apiFetchReviewChallenges(activeToken, 'all')
          setCases(list)
          setSavedPredictions([])
        } else {
          const [challengeList, predictionList] = await Promise.all([
            apiFetchMyChallenges(activeToken),
            apiFetchMyPredictions(activeToken),
          ])
          setCases(challengeList)
          setSavedPredictions(predictionList)
        }
      } catch (err) {
        setCasesError(err.message || 'Failed to load records.')
      } finally {
        setCasesLoading(false)
      }
    },
    [user, token],
  )

  useEffect(() => {
    if (!user || !token) return undefined
    let active = true

    if (user.role === 'reviewer') {
      apiFetchReviewChallenges(token, 'all')
        .then((list) => {
          if (active) {
            setCases(list)
            setSavedPredictions([])
            setCasesError('')
          }
        })
        .catch((err) => {
          if (active) {
            setCasesError(err.message || 'Failed to load challenged cases.')
          }
        })
    } else {
      Promise.all([apiFetchMyChallenges(token), apiFetchMyPredictions(token)])
        .then(([challengeList, predictionList]) => {
          if (active) {
            setCases(challengeList)
            setSavedPredictions(predictionList)
            setCasesError('')
          }
        })
        .catch((err) => {
          if (active) {
            setCasesError(err.message || 'Failed to load saved data.')
          }
        })
    }

    return () => {
      active = false
    }
  }, [user, token])

  async function login({ role, email, password }) {
    const data = await apiLogin({ email, password, role })
    const next = { user: data.user, token: data.access_token }
    persistSession(next)
    await refreshCases(next.user, next.token)
    navigate(next.user.role === 'reviewer' ? '/review' : '/analysis')
    return next.user
  }

  async function register({ role, name, email, password }) {
    const data = await apiRegister({ email, name, password, role })
    const next = { user: data.user, token: data.access_token }
    persistSession(next)
    await refreshCases(next.user, next.token)
    navigate(next.user.role === 'reviewer' ? '/review' : '/analysis')
    return next.user
  }

  function logout() {
    persistSession({ user: null, token: null })
    setCases([])
    setSavedPredictions([])
    navigate('/login')
  }

  async function predictLoan(input) {
    const result = await apiPredictLoan(token, input)
    setSavedPredictions((prev) => [result, ...prev])
    return result
  }

  async function submitFeedback(predictionId, rating) {
    return apiSubmitFeedback(token, predictionId, rating)
  }

  async function submitChallenge({
    predictionId,
    challengeReason,
    applicantInput,
  }) {
    const created = await apiCreateChallenge(token, {
      predictionId,
      challengeReason,
      applicantInput,
    })
    setCases((prev) => [created, ...prev])
    setSavedPredictions((prev) =>
      prev.map((item) =>
        item.predictionId === predictionId
          ? { ...item, challengeId: created.id, challengeStatus: created.status }
          : item,
      ),
    )
    return created
  }

  async function replyToChallenge({ caseId, message }) {
    const updated = await apiReplyToChallenge(token, caseId, message)
    setCases((prev) => prev.map((item) => (item.id === caseId ? updated : item)))
    setSavedPredictions((prev) =>
      prev.map((item) =>
        item.challengeId === caseId ? { ...item, challengeStatus: updated.status } : item,
      ),
    )
    return updated
  }

  async function askAssistant({ message, predictionId, currentInput, history }) {
    return apiChatWithAssistant(token, {
      message,
      predictionId,
      currentInput,
      history,
    })
  }

  async function submitAudit({ caseId, decision, note }) {
    const updated = await apiSubmitAuditDecision(token, caseId, { decision, note })
    setCases((prev) => prev.map((item) => (item.id === caseId ? updated : item)))
    return updated
  }

  return (
    <AppStateContext.Provider
      value={{
        user,
        token,
        cases,
        savedPredictions,
        casesLoading,
        casesError,
        route,
        navigate,
        login,
        register,
        logout,
        refreshCases,
        predictLoan,
        submitFeedback,
        submitChallenge,
        replyToChallenge,
        askAssistant,
        submitAudit,
      }}
    >
      {children}
    </AppStateContext.Provider>
  )
}
