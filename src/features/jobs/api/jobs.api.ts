import { backendService } from '../../../shared/api/backend.service'
import type { ApiResponse } from '../../../shared/types/api.types'
import type {
  CategoryNode,
  FacetItem,
  JobFacets,
  JobMapApiDto,
  JobMapPoint,
  JobMapPointApiDto,
  JobMapResult,
  JobPlace,
  JobPlaceApiDto,
  LocationItem,
  CategoryApiDto,
  JobCategory,
  JobDetail,
  JobDetailApiDto,
  JobSearchParams,
  JobSearchResult,
  JobSource,
  JobSourceApiDto,
  JobSummary,
  JobSummaryApiDto,
  JobSuggestions,
  JobSuggestionsApiDto,
} from '../types/job.types'
import { getCategoryPaths } from '../utils/category'

const JOBS_ENDPOINT = '/jobs'
const LOCATIONS_ENDPOINT = '/locations'
const CATEGORIES_ENDPOINT = '/categories'
const SIMILAR_JOBS_LIMIT = 4
/** BE cắt từ khoá gợi ý còn 50 ký tự; cắt trước cho URL gọn. */
const SUGGEST_MAX_QUERY_LENGTH = 50

type PageApiDto<T> = {
  content: T[]
  amount: number
}

/** GET /jobs: trang kết quả kèm cờ tìm gần đúng. */
type JobSearchPageApiDto = PageApiDto<JobSummaryApiDto> & {
  fuzzy?: boolean | null
  did_you_mean?: string | null
}

function toSource(source: JobSourceApiDto): JobSource {
  const domain = (source.domain ?? '').replace(/^www\./, '')
  return {
    id: source.id,
    name: domain,
    domain,
    url: source.job_url,
  }
}

function toCategory(category: CategoryApiDto): JobCategory {
  return {
    id: category.id,
    name: category.name,
    level: category.level,
    children: (category.children ?? []).map(toCategory),
  }
}

export function toJobSummary(job: JobSummaryApiDto): JobSummary {
  return {
    id: job.id,
    title: job.title,
    companyName: job.company_name ?? '',
    companyLogoUrl: job.company_logo_url,
    location: job.location ?? [],
    minSalary: job.min_salary,
    maxSalary: job.max_salary,
    currency: job.currency,
    postedDate: job.posted_date,
    placeKeys: job.place_keys ?? [],
  }
}

function toJobPlace(place: JobPlaceApiDto): JobPlace {
  return {
    key: place.key,
    wardName: place.ward_name,
    provinceName: place.province_name,
    lat: place.lat,
    lon: place.lon,
    precision: place.precision,
  }
}

function toJobMapPoint(point: JobMapPointApiDto): JobMapPoint {
  return {
    key: point.key,
    lat: point.lat,
    lon: point.lon,
    precision: point.precision,
    label: point.label ?? '',
    jobCount: point.job_count,
  }
}

function toJobDetail(job: JobDetailApiDto): JobDetail {
  return {
    id: job.id,
    title: job.title,
    companyName: job.company?.name ?? '',
    companyLogoUrl: job.company?.logo_url ?? null,
    location: job.location ?? [],
    minSalary: job.min_salary,
    maxSalary: job.max_salary,
    currency: job.currency,
    skills: job.skills ?? [],
    postedDate: job.posted_date,
    placeKeys: (job.places ?? []).map((place) => place.key),
    company: job.company
      ? { id: job.company.id, name: job.company.name, logoUrl: job.company.logo_url }
      : null,
    descriptionHtml: job.description ?? '',
    benefitsHtml: job.benefits ?? '',
    experienceMonths: job.experience_months,
    employmentType: job.employment_type,
    expiredDate: job.expired_date,
    salaryPeriod: job.salary_period,
    categories: (job.categories ?? []).map(toCategory),
    sources: (job.job_sources ?? []).map(toSource),
    places: (job.places ?? []).map(toJobPlace),
  }
}

export async function getJobFacets(signal?: AbortSignal) {
  const response = await backendService.get<ApiResponse<JobFacets>>(`${JOBS_ENDPOINT}/facets`, {
    signal,
    authenticated: false,
  })
  return response.data
}

export async function getJobSources(signal?: AbortSignal) {
  const response = await backendService.get<ApiResponse<FacetItem[]>>(`${JOBS_ENDPOINT}/sources`, {
    signal,
    authenticated: false,
  })
  return response.data
}

export async function getCategories(signal?: AbortSignal) {
  const response = await backendService.get<ApiResponse<CategoryNode[]>>(CATEGORIES_ENDPOINT, {
    signal,
    authenticated: false,
  })
  return response.data
}

export async function getProvinces(signal?: AbortSignal) {
  const response = await backendService.get<ApiResponse<LocationItem[]>>(`${LOCATIONS_ENDPOINT}/provinces`, {
    signal,
    authenticated: false,
  })
  return response.data
}

export async function getWards(provinceId: string, signal?: AbortSignal) {
  const response = await backendService.get<ApiResponse<LocationItem[]>>(
    `${LOCATIONS_ENDPOINT}/provinces/${encodeURIComponent(provinceId)}/wards`,
    { signal, authenticated: false },
  )
  return response.data
}

export async function getJobDetail(jobId: string, signal?: AbortSignal) {
  const response = await backendService.get<ApiResponse<JobDetailApiDto>>(
    `${JOBS_ENDPOINT}/${encodeURIComponent(jobId)}`,
    { signal, authenticated: false },
  )
  return toJobDetail(response.data)
}

function toVnd(value: string) {
  const digits = value.trim()
  if (!digits) return ''
  const amount = Number(digits)
  if (!Number.isFinite(amount) || amount <= 0) return ''
  return String(amount * 1_000_000)
}

function appendList(params: URLSearchParams, key: string, values: string[]) {
  const joined = values.map((value) => value.trim()).filter(Boolean).join(',')
  if (joined) params.set(key, joined)
}

// Bộ lọc dùng chung cho danh sách (`/jobs`) và bản đồ (`/jobs/map`) để hai bên luôn khớp nhau.
function filterParams(query: JobSearchParams) {
  const params = new URLSearchParams()
  if (query.keyword.trim()) params.set('keyword', query.keyword.trim())
  if (query.location.trim()) params.set('location', query.location.trim())
  appendList(params, 'locations', query.locations)
  appendList(params, 'categories', query.categories)
  appendList(params, 'skills', query.skills)
  const minSalary = toVnd(query.minSalary)
  const maxSalary = toVnd(query.maxSalary)
  if (minSalary) params.set('min_salary', minSalary)
  if (maxSalary) params.set('max_salary', maxSalary)
  appendList(params, 'experience', query.experience)
  appendList(params, 'employment_types', query.employmentTypes)
  appendList(params, 'posted_within', query.postedWithin)
  appendList(params, 'sources', query.sources)
  if (query.bbox?.trim()) params.set('bbox', query.bbox.trim())
  if (query.place?.trim()) params.set('place', query.place.trim())
  return params
}

export async function searchJobs(query: JobSearchParams, signal?: AbortSignal): Promise<JobSearchResult> {
  const params = filterParams(query)
  params.set('page', String(query.page))
  params.set('size', String(query.size))
  if (query.sortBy && query.sortBy !== 'posted_date') params.set('sort_by', query.sortBy)
  if (query.exact) params.set('exact', 'true')

  const response = await backendService.get<ApiResponse<JobSearchPageApiDto>>(`${JOBS_ENDPOINT}?${params}`, {
    signal,
    authenticated: false,
  })
  const data = response.data
  return {
    jobs: data.content.map(toJobSummary),
    total: data.amount,
    fuzzy: data.fuzzy === true,
    didYouMean: data.did_you_mean?.trim() || null,
  }
}

/** Ghim bản đồ theo cùng bộ lọc với danh sách; BE bỏ qua page/size/sort_by. */
export async function getJobMap(query: JobSearchParams, signal?: AbortSignal): Promise<JobMapResult> {
  const params = filterParams(query).toString()
  const search = params ? `?${params}` : ''
  const response = await backendService.get<ApiResponse<JobMapApiDto>>(`${JOBS_ENDPOINT}/map${search}`, {
    signal,
    authenticated: false,
  })
  return {
    points: (response.data.points ?? []).map(toJobMapPoint),
    totalInView: response.data.total_in_view ?? 0,
    withoutLocation: response.data.without_location ?? 0,
  }
}

const emptySearch: Omit<JobSearchParams, 'page' | 'size'> = {
  keyword: '',
  location: '',
  locations: [],
  categories: [],
  skills: [],
  minSalary: '',
  maxSalary: '',
  experience: [],
  employmentTypes: [],
  postedWithin: [],
  sources: [],
  sortBy: 'posted_date',
}

export async function getLatestJobs(limit: number, signal?: AbortSignal) {
  const { jobs } = await searchJobs({ ...emptySearch, page: 1, size: limit }, signal)
  return jobs
}

export async function getJobsByCategory(category: string, limit: number, signal?: AbortSignal) {
  return searchJobs({ ...emptySearch, categories: [category], page: 1, size: limit }, signal)
}

// Bộ lọc của API phân tách bằng dấu phẩy nên bỏ các tên có chứa dấu phẩy.
function withoutComma(names: string[]) {
  return names.filter((name) => !name.includes(','))
}

/** Job cùng ngành nghề sâu nhất trước, thiếu thì bù bằng job có chung kỹ năng. */
export async function getSimilarJobs(job: JobDetail, signal?: AbortSignal) {
  const categories = withoutComma(getCategoryPaths(job.categories).map((path) => path[path.length - 1].name))
  const skills = withoutComma(job.skills.map((skill) => skill.name))
  const filters = [
    ...(categories.length > 0 ? [{ categories }] : []),
    ...(skills.length > 0 ? [{ skills }] : []),
  ]

  const similar = new Map<string, JobSummary>()
  for (const filter of filters) {
    // Kết quả có thể chứa chính job đang xem và các job đã lấy ở lượt trước.
    const size = SIMILAR_JOBS_LIMIT + similar.size + 1
    const { jobs } = await searchJobs({ ...emptySearch, ...filter, page: 1, size }, signal)
    for (const item of jobs) {
      if (item.id !== job.id && similar.size < SIMILAR_JOBS_LIMIT) similar.set(item.id, item)
    }
    if (similar.size >= SIMILAR_JOBS_LIMIT) break
  }
  return [...similar.values()]
}

/** Gợi ý khi gõ, chia nhóm vị trí / kỹ năng / công ty. Nhóm lỗi phía BE trả về rỗng. */
export async function getJobSuggestions(q: string, size = 5, signal?: AbortSignal): Promise<JobSuggestions> {
  const params = new URLSearchParams({ q: q.trim().slice(0, SUGGEST_MAX_QUERY_LENGTH), size: String(size) })
  const response = await backendService.get<ApiResponse<JobSuggestionsApiDto | null>>(
    `${JOBS_ENDPOINT}/suggest?${params}`,
    { signal, authenticated: false },
  )
  const data = response.data
  return {
    titles: (data?.titles ?? []).map((title) => ({ text: title.text, count: title.count })),
    skills: (data?.skills ?? []).map((skill) => ({ id: skill.id, name: skill.name, count: skill.count })),
    companies: (data?.companies ?? []).map((company) => ({
      id: company.id,
      name: company.name,
      logoUrl: company.logo_url ?? null,
      count: company.count,
    })),
  }
}
