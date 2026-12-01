export type JobSummaryApiDto = {
  id: string
  title: string
  company_name: string | null
  min_salary: number | null
  max_salary: number | null
  location: string[] | null
  currency: string | null
  company_logo_url: string | null
  posted_date: string | null
  place_keys?: string[] | null
}

export type JobPlacePrecision = 'ward' | 'province'

export type JobPlaceApiDto = {
  key: string
  ward_name: string | null
  province_name: string | null
  lat: number
  lon: number
  precision: JobPlacePrecision
}

export type JobMapPointApiDto = {
  key: string
  lat: number
  lon: number
  precision: JobPlacePrecision
  label: string | null
  job_count: number
}

export type JobMapApiDto = {
  points: JobMapPointApiDto[] | null
  total_in_view: number | null
  without_location: number | null
}

export type SkillApiDto = {
  id: string
  name: string
}

export type CategoryApiDto = {
  id: string
  name: string
  level: number | null
  children: CategoryApiDto[] | null
}

export type CompanyApiDto = {
  id: string
  name: string
  logo_url: string | null
}

export type JobSourceApiDto = {
  id: string
  domain: string | null
  job_url: string | null
}

export type JobDetailApiDto = {
  id: string
  company: CompanyApiDto | null
  title: string
  description: string | null
  experience_months: number | null
  employment_type: string | null
  posted_date: string | null
  expired_date: string | null
  min_salary: number | null
  max_salary: number | null
  currency: string | null
  salary_period: string | null
  location: string[] | null
  benefits: string | null
  skills: SkillApiDto[] | null
  categories: CategoryApiDto[] | null
  job_sources: JobSourceApiDto[] | null
  places?: JobPlaceApiDto[] | null
}

export type JobSkill = {
  id: string
  name: string
}

export type JobCategory = {
  id: string
  name: string
  level: number | null
  children: JobCategory[]
}

export type JobCompany = {
  id: string
  name: string
  logoUrl: string | null
}

export type JobSource = {
  id: string
  name: string
  domain: string
  url: string | null
}

export type JobSummary = {
  id: string
  title: string
  companyName: string
  companyLogoUrl: string | null
  location: string[]
  minSalary: number | null
  maxSalary: number | null
  currency: string | null
  postedDate: string | null
  /** Khoá ghim bản đồ của job (vd. `w:00070`, `p:79`), rỗng nếu không có vị trí. */
  placeKeys: string[]
}

/** Vị trí gần đúng của job: tâm phường/xã hoặc tâm tỉnh. */
export type JobPlace = {
  key: string
  wardName: string | null
  provinceName: string | null
  lat: number
  lon: number
  precision: JobPlacePrecision
}

export type JobDetail = JobSummary & {
  company: JobCompany | null
  skills: JobSkill[]
  descriptionHtml: string
  benefitsHtml: string
  experienceMonths: number | null
  employmentType: string | null
  expiredDate: string | null
  salaryPeriod: string | null
  categories: JobCategory[]
  sources: JobSource[]
  places: JobPlace[]
}

export type JobMapPoint = {
  key: string
  lat: number
  lon: number
  precision: JobPlacePrecision
  label: string
  jobCount: number
}

export type JobMapResult = {
  points: JobMapPoint[]
  totalInView: number
  withoutLocation: number
}

export type LocationItem = {
  id: string
  name: string
}

export type CategoryNode = {
  id: string
  name: string
  children: CategoryNode[]
}

export type FacetItem = {
  name: string
  count: number
}

export type JobFacets = {
  categories: FacetItem[]
  skills: FacetItem[]
}

export type JobSearchParams = {
  keyword: string
  location: string
  locations: string[]
  categories: string[]
  skills: string[]
  minSalary: string
  maxSalary: string
  experience: string[]
  employmentTypes: string[]
  postedWithin: string[]
  sources: string[]
  sortBy: string
  /** true → gửi `exact=true`: BE không chạy truy vấn gần đúng khi không có kết quả. */
  exact?: boolean
  page: number
  size: number
  /** Khung bản đồ `minLon,minLat,maxLon,maxLat` (theo `toBBoxString()` của Leaflet). */
  bbox?: string
  /** Khoá ghim (`w:<mã phường>` | `p:<mã tỉnh>`). */
  place?: string
}

export type JobSearchResult = {
  jobs: JobSummary[]
  total: number
  /** Kết quả đến từ truy vấn gần đúng vì từ khoá gốc không có kết quả. */
  fuzzy: boolean
  /** Từ khoá BE đã sửa (có thể null kể cả khi `fuzzy`). */
  didYouMean: string | null
}

// Gợi ý khi gõ: GET /jobs/suggest?q=&size=
export type JobSuggestionsApiDto = {
  titles: { text: string; count: number }[] | null
  skills: { id: string; name: string; count: number }[] | null
  companies: { id: string; name: string; logo_url: string | null; count: number }[] | null
}

export type TitleSuggestion = {
  text: string
  count: number
}

export type SkillSuggestion = {
  id: string
  name: string
  count: number
}

export type CompanySuggestion = {
  id: string
  name: string
  logoUrl: string | null
  count: number
}

export type JobSuggestions = {
  titles: TitleSuggestion[]
  skills: SkillSuggestion[]
  companies: CompanySuggestion[]
}
