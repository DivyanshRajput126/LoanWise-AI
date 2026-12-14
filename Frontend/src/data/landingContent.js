export const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'ML + SHAP + Groq', href: '#how-it-works' },
  { label: 'Transparency', href: '#transparency-preview' },
  { label: 'Responsible AI & Bias', href: '#responsible-ai' },
  { label: 'FAQ', href: '#faq' },
]

export const SAMPLE_DECISIONS = {
  approved: {
    id: 'approved',
    badge: 'Sample Case · Approved',
    statusLabel: 'Loan Approved',
    confidence: '77% Approval Confidence',
    applicantProfile: 'Home Loan · $24,535 over 209 months',
    summary:
      'Groq Explanation: Your application meets lending criteria primarily due to a strong credit score (743), high annual income ($139,901), and clean repayment buffer.',
    factors: [
      {
        name: 'Credit Score (743)',
        impact: '+0.19 SHAP',
        direction: 'positive',
        detail: 'Well above the lending threshold, demonstrating reliable repayment history.',
        width: '88%',
      },
      {
        name: 'Annual Income ($139,901)',
        impact: '+0.14 SHAP',
        direction: 'positive',
        detail: 'Comfortably covers monthly expenses ($2,533) and requested loan payments.',
        width: '72%',
      },
      {
        name: 'Interest Rate & Secured Loan',
        impact: '+0.09 SHAP',
        direction: 'positive',
        detail: 'Lower rate (4.27%) and collateral backing reduce predicted default risk.',
        width: '56%',
      },
      {
        name: 'Existing Debt ($19,822)',
        impact: '-0.04 SHAP',
        direction: 'negative',
        detail: 'Minor deduction relative to income, outweighed by positive credit signals.',
        width: '24%',
      },
    ],
    takeawayTitle: 'Groq Summary',
    takeawayText:
      'Positive SHAP repayment signals strongly outweigh minor deductions, and the loan is approved directly without requiring review.',
  },
  declined: {
    id: 'declined',
    badge: 'Sample Case · Rejected',
    statusLabel: 'Loan Rejected',
    confidence: '88% Decline Confidence',
    applicantProfile: 'Home Loan · $8,288 over 33 months',
    summary:
      'Groq Explanation: Your application was rejected due to a credit score of 468, high monthly expense burden ($4,041), and existing loan obligations—with a Human-in-the-Loop challenge option.',
    factors: [
      {
        name: 'Credit Score (468)',
        impact: '-0.20 SHAP',
        direction: 'negative',
        detail: 'Significantly below the minimum risk threshold, strongly increasing decline odds.',
        width: '90%',
      },
      {
        name: 'Monthly Expenses ($4,041/mo)',
        impact: '-0.11 SHAP',
        direction: 'negative',
        detail: 'Consumes most of monthly earnings alongside existing debt commitments.',
        width: '74%',
      },
      {
        name: 'Existing Debt ($18,321)',
        impact: '-0.07 SHAP',
        direction: 'negative',
        detail: 'High outstanding obligations reduce repayment headroom for a new loan.',
        width: '58%',
      },
      {
        name: 'Banking Tenure (9 Years)',
        impact: '+0.03 SHAP',
        direction: 'positive',
        detail: 'Long-standing account activity partially offsets risk, though not enough to qualify.',
        width: '28%',
      },
    ],
    takeawayTitle: 'Challenge & Document Request Flow',
    takeawayText:
      'Applicants whose loans are rejected can write a challenge message to a Fairness Reviewer. If the Reviewer requests more documents, the applicant can reply directly.',
  },
}

export const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'ML Loan Prediction Model',
    description:
      'RandomForestClassifier trained on all 24 dataset columns—including financial health and demographic fields—paired with continuous fairness & bias auditing.',
    tag: 'RandomForest',
  },
  {
    step: '02',
    title: 'SHAP Feature Attribution',
    description:
      'Computes exact positive and negative SHAP values for every feature (grouped across all 24 attributes) so both financial and demographic impacts are visible.',
    tag: 'SHAP TreeExplainer',
  },
  {
    step: '03',
    title: 'Groq Explanation & Chatbot',
    description:
      'Groq LLM translates SHAP attributions into clear explanations and powers an applicant chatbot with full context of the user’s data, SHAP values, and replies.',
    tag: 'Groq LLM',
  },
  {
    step: '04',
    title: 'Human-in-the-Loop Fairness Audit',
    description:
      'Rejected applicants can challenge decisions with a written note. Reviewers inspect all 24 fields + SHAP, request documents if needed (allowing applicant reply), or finalize.',
    tag: 'Fairness Reviewer',
  },
]

export const RESPONSIBLE_PILLARS = [
  {
    principle: 'Transparency',
    title: 'Full Model & Data Visibility',
    description:
      'Every prediction exposes the model verdict, exact probability, all 24 input attributes, and empirical demographic parity metrics—nothing is hidden behind a black box.',
    accent: 'emerald',
  },
  {
    principle: 'Explainability',
    title: 'SHAP + Groq Narrative + AI Chatbot',
    description:
      'Pairs mathematical SHAP values with Groq plain-English explanations and an interactive chatbot that resolves applicant questions using their exact submitted data.',
    accent: 'cyan',
  },
  {
    principle: 'Fairness & Bias Auditing',
    title: 'Demographic Bias Detection',
    description:
      'Because the trained model includes Gender, Age, Marital Status, Dependents, and City/Town, the platform actively audits Disparate Impact and demographic SHAP share.',
    accent: 'indigo',
  },
  {
    principle: 'Human Control & Contestability',
    title: 'Rejected-Loan Challenge & 2-Way Document Flow',
    description:
      'Applicants can challenge any rejected loan via a free-text appeal. If a Reviewer requests documents, the applicant can reply; approved or upheld verdicts remain final.',
    accent: 'amber',
  },
  {
    principle: 'Accountability',
    title: 'Persistent SQLite Audit Trail',
    description:
      'Every submitted prediction, challenge message, document request, applicant reply, and Fairness Reviewer ruling is saved and traceable across sessions.',
    accent: 'rose',
  },
  {
    principle: 'Feedback Loops',
    title: 'Clarity Ratings & Guided Recourse',
    description:
      'Applicants rate explanation clarity and receive actionable improvement steps grounded strictly in their own SHAP drivers.',
    accent: 'teal',
  },
]

export const FAQ_ITEMS = [
  {
    question: 'Which Responsible AI principles are implemented in LoanWise AI?',
    answer:
      'LoanWise AI embeds six core Responsible AI principles: Transparency (full verdict, probability, and feature visibility), Explainability (SHAP attributions, Groq narratives, and a context-aware Groq chatbot), Fairness & Bias Auditing (live Disparate Impact and demographic SHAP share checks), Human-in-the-Loop Contestability (challenge rejected decisions and reply to document requests), Accountability (persistent SQLite audit logs), and Feedback Loops.',
  },
  {
    question: 'Does the model use Gender, Age, or Marital Status—and is it biased?',
    answer:
      'Yes, the trained RandomForestClassifier uses all 24 dataset columns including Gender, Age, Marital Status, Dependents, and City/Town. Instead of hiding that fact, LoanWise AI runs a live Bias Audit on the dataset and on every individual prediction to show Disparate Impact ratios and how much SHAP weight comes from demographic vs. financial features.',
  },
  {
    question: 'How does the Human-in-the-Loop challenge & reply flow work?',
    answer:
      'Only rejected loans can be challenged (approved loans stay approved). The applicant writes their reason in a textbox, which sends all 24 submitted fields, metrics, SHAP values, and Groq summary to the Fairness Reviewer. If the Reviewer requests more documents, the applicant can reply back; if the Reviewer approves or upholds the rejection, that ruling is final.',
  },
  {
    question: 'What can the Groq AI Chatbot answer for applicants?',
    answer:
      'Using your Groq API key, the Applicant Assistant chatbot receives the applicant’s exact form inputs, latest prediction verdict, SHAP feature weights, model bias audit numbers, and Reviewer replies—so it can answer specific questions about why a loan was rejected, what would improve eligibility, or what documents were requested.',
  },
]
