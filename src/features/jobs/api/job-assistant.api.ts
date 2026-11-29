import { backendService } from '../../../shared/api/backend.service'
import type { ApiResponse } from '../../../shared/types/api.types'
import type {
  CvReview,
  CvReviewApiDto,
  InterviewQuestions,
  InterviewQuestionsApiDto,
  JobMatch,
  JobMatchApiDto,
} from '../types/job-assistant.types'

/** The assistant lives under /me: it needs to know whose CV to use. */
const assistantPath = (jobId: string) => `/me/jobs/${encodeURIComponent(jobId)}`

function toMatch(match: JobMatchApiDto): JobMatch {
  return {
    score: match.score,
    matchedSkills: match.matched_skills.map((skill) => skill.name),
    relatedSkills: match.related_skills.map((skill) => ({ required: skill.required, have: skill.have })),
    missingSkills: match.missing_skills.map((skill) => ({ name: skill.name, demandShare: skill.demand_share })),
    requiredMonths: match.required_months,
    haveMonths: match.have_months,
    demandScope: match.demand_scope,
  }
}

export async function getJobMatch(jobId: string, signal?: AbortSignal): Promise<JobMatch> {
  const response = await backendService.get<ApiResponse<JobMatchApiDto>>(`${assistantPath(jobId)}/match`, { signal })
  return toMatch(response.data)
}

/** `refresh` asks for a new answer instead of the one cached for this CV (uses one of the day's requests). */
export async function getInterviewQuestions(jobId: string, refresh = false): Promise<InterviewQuestions> {
  const response = await backendService.post<ApiResponse<InterviewQuestionsApiDto>>(
    `${assistantPath(jobId)}/interview-questions`,
    { language: 'vi', refresh },
  )
  const data = response.data
  return {
    questions: data.questions.map((question) => ({
      type: question.type,
      question: question.question,
      whatTheyLookFor: question.what_they_look_for,
      answerOutline: question.answer_outline,
      skill: question.skill,
      basedOnCv: question.based_on_cv,
    })),
    unverifiedQuotesRemoved: data.unverified_quotes_removed,
  }
}

export async function getCvReview(jobId: string, refresh = false): Promise<CvReview> {
  const response = await backendService.post<ApiResponse<CvReviewApiDto>>(`${assistantPath(jobId)}/cv-review`, {
    language: 'vi',
    refresh,
  })
  const data = response.data
  return {
    summary: data.summary,
    strengths: data.strengths,
    gaps: data.gaps.map((gap) => ({ skill: gap.skill, demandShare: gap.demand_share, advice: gap.advice })),
    rewrites: data.rewrites,
    keywords: data.keywords,
    unverifiedQuotesRemoved: data.unverified_quotes_removed,
  }
}
