export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

export const PRESET_APPLICATIONS = {
  strong: {
    label: 'Strong Profile',
    annualIncome: 139901,
    monthlyExpenses: 2533,
    creditScore: 743,
    loanAmountRequested: 24535,
    loanTerm: 209,
    existingLoans: 0,
    outstandingDebt: 19822,
    totalExistingLoanAmount: 10942,
    loanHistory: 0,
    interestRate: 4.27,
    bankAccountHistory: 8,
    transactionFrequency: 20,
    loanPurpose: 'Home',
    loanType: 'Secured',
    employmentStatus: 'Employed',
    coApplicant: 'Yes',
    gender: 'Female',
    age: 25,
    maritalStatus: 'Married',
    dependents: 2,
    education: 'Graduate',
    occupationType: 'Business',
    residentialStatus: 'Own',
    cityTown: 'Urban',
  },
  borderline: {
    label: 'Rejected (Challenge)',
    annualIncome: 48000,
    monthlyExpenses: 2750,
    creditScore: 590,
    loanAmountRequested: 21000,
    loanTerm: 48,
    existingLoans: 2,
    outstandingDebt: 22500,
    totalExistingLoanAmount: 22500,
    loanHistory: 0,
    interestRate: 12.4,
    bankAccountHistory: 4,
    transactionFrequency: 13,
    loanPurpose: 'Personal',
    loanType: 'Unsecured',
    employmentStatus: 'Self-Employed',
    coApplicant: 'No',
    gender: 'Female',
    age: 32,
    maritalStatus: 'Single',
    dependents: 1,
    education: 'Graduate',
    occupationType: 'Freelancer',
    residentialStatus: 'Rent',
    cityTown: 'Suburban',
  },
  highRisk: {
    label: 'High-Risk Profile',
    annualIncome: 21162,
    monthlyExpenses: 4041,
    creditScore: 468,
    loanAmountRequested: 8288,
    loanTerm: 33,
    existingLoans: 1,
    outstandingDebt: 18321,
    totalExistingLoanAmount: 48731,
    loanHistory: 0,
    interestRate: 14.78,
    bankAccountHistory: 9,
    transactionFrequency: 9,
    loanPurpose: 'Home',
    loanType: 'Unsecured',
    employmentStatus: 'Employed',
    coApplicant: 'Yes',
    gender: 'Male',
    age: 36,
    maritalStatus: 'Married',
    dependents: 2,
    education: 'High School',
    occupationType: 'Business',
    residentialStatus: 'Own',
    cityTown: 'Suburban',
  },
}

export const AUDIT_STATUS_META = {
  pending: {
    label: 'Awaiting Reviewer',
    classes: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  override_approve: {
    label: 'Reviewer Override: Approved',
    classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  uphold_decline: {
    label: 'Reviewer Decision: Upheld',
    classes: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  },
  request_docs: {
    label: 'More Documents Requested',
    classes: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  },
}

export function getAuditStatusMeta(status) {
  return AUDIT_STATUS_META[status] || AUDIT_STATUS_META.pending
}

async function apiRequest(path, { method = 'GET', token = null, body = null } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(
      `Cannot reach FastAPI backend at ${API_BASE_URL}. Start uvicorn in Backend/ first.`,
    )
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(data?.detail || `Request failed (${response.status})`)
  }
  return data
}

export function apiLogin({ email, password, role }) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password, role },
  })
}

export function apiRegister({ email, name, password, role }) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: { email, name, password, role },
  })
}

export function apiPredictLoan(token, payload) {
  return apiRequest('/api/loans/predict', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function apiFetchMyPredictions(token) {
  return apiRequest('/api/loans/predictions/mine', { token })
}

export function apiSubmitFeedback(token, predictionId, rating) {
  return apiRequest(`/api/loans/predictions/${predictionId}/feedback`, {
    method: 'POST',
    token,
    body: { rating },
  })
}

export function apiCreateChallenge(
  token,
  { predictionId, challengeReason, applicantInput },
) {
  return apiRequest('/api/loans/challenges', {
    method: 'POST',
    token,
    body: { predictionId, challengeReason, applicantInput },
  })
}

export function apiReplyToChallenge(token, caseId, message) {
  return apiRequest(`/api/loans/challenges/${caseId}/reply`, {
    method: 'POST',
    token,
    body: { message },
  })
}

export function apiChatWithAssistant(token, { message, predictionId, currentInput, history }) {
  return apiRequest('/api/loans/chat', {
    method: 'POST',
    token,
    body: { message, predictionId, currentInput, history },
  })
}

export function apiFetchModelBiasAudit() {
  return apiRequest('/api/model/bias-audit')
}

  export function apiFetchMyChallenges(token) {
    return apiRequest('/api/loans/challenges/mine', { token })
  }

  export function apiFetchReviewChallenges(token, statusFilter = 'all') {
    return apiRequest(`/api/reviews/challenges?status=${encodeURIComponent(statusFilter)}`, {
      token,
    })
  }

  export function apiSubmitAuditDecision(token, caseId, { decision, note }) {
    return apiRequest(`/api/reviews/challenges/${caseId}/decision`, {
      method: 'POST',
      token,
      body: { decision, note },
    })
  }
