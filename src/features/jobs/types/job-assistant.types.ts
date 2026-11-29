export type JobMatchApiDto = {
  score: number | null
  skill_score: number | null
  experience_score: number
  matched_skills: { name: string; confidence: number | null; experience_months: number | null }[]
  related_skills: { required: string; have: string; similarity: number }[]
  missing_skills: { name: string; demand_share: number }[]
  required_months: number | null
  have_months: number
  demand_scope: 'category' | 'all'
}

export type InterviewQuestionsApiDto = {
  match: JobMatchApiDto
  questions: {
    type: 'technical' | 'behavioral' | 'role'
    question: string
    what_they_look_for: string | null
    answer_outline: string | null
    skill: string | null
    based_on_cv: string | null
  }[]
  unverified_quotes_removed: number
  generated_at: string
}

export type CvReviewApiDto = {
  match: JobMatchApiDto
  summary: string | null
  strengths: { point: string; evidence: string }[]
  gaps: { skill: string; demand_share: number; advice: string }[]
  rewrites: { section: 'summary' | 'experience'; original: string; suggested: string; reason: string | null }[]
  keywords: string[]
  unverified_quotes_removed: number
  generated_at: string
}

/** Computed by the backend without AI: the same CV and job always give the same match. */
export type JobMatch = {
  score: number | null
  matchedSkills: string[]
  relatedSkills: { required: string; have: string }[]
  missingSkills: { name: string; demandShare: number }[]
  requiredMonths: number | null
  haveMonths: number
  demandScope: 'category' | 'all'
}

export type InterviewQuestion = {
  type: 'technical' | 'behavioral' | 'role'
  question: string
  whatTheyLookFor: string | null
  answerOutline: string | null
  skill: string | null
  basedOnCv: string | null
}

export type InterviewQuestions = {
  questions: InterviewQuestion[]
  unverifiedQuotesRemoved: number
}

export type CvReview = {
  summary: string | null
  strengths: { point: string; evidence: string }[]
  gaps: { skill: string; demandShare: number; advice: string }[]
  rewrites: { section: 'summary' | 'experience'; original: string; suggested: string; reason: string | null }[]
  keywords: string[]
  unverifiedQuotesRemoved: number
}
