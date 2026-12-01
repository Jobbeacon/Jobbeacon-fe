import { useState } from 'react'
import { Briefcase, Building2, History, Search, Sparkles } from 'lucide-react'
import { Combobox } from '../../../shared/components/ui/Combobox'
import type { ComboboxGroup, ComboboxOption } from '../../../shared/components/ui/Combobox'
import { SUGGEST_MIN_QUERY_LENGTH, useJobSuggestions } from '../hooks/useJobSuggestions'
import { clearRecentSearches, listRecentSearches } from '../utils/recentSearches'
import styles from './JobKeywordSuggest.module.css'

type SuggestKind = 'recent' | 'title' | 'skill' | 'company'

type SuggestOption = ComboboxOption & {
  kind: SuggestKind
  /** Từ khoá (recent/title), tên kỹ năng hoặc id công ty. */
  value: string
}

type JobKeywordSuggestProps = {
  value: string
  onValueChange: (value: string) => void
  /** Tìm theo từ khoá: chọn gợi ý vị trí hoặc mục tìm gần đây. Enter tự do do form chứa ô nhập xử lý. */
  onSubmitKeyword: (keyword: string) => void
  onPickSkill: (name: string) => void
  /** `name` để caller có thể tìm theo tên khi không mở được trang công ty. */
  onPickCompany: (id: string, name: string) => void
  /** bar: thanh tìm trên trang việc làm. hero: ô tìm trên trang chủ. */
  variant?: 'bar' | 'hero'
}

const jobCount = (count: number) => `${count.toLocaleString('vi-VN')} việc`

function CompanyIcon({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const [hasError, setHasError] = useState(false)
  if (!logoUrl || hasError) return <Building2 />
  return <img className={styles.logo} src={logoUrl} alt={name} loading="lazy" onError={() => setHasError(true)} />
}

/** Ô từ khoá có gợi ý (cha phải lưu từ khoá vào tìm kiếm gần đây trong `onSubmitKeyword`) chia nhóm Vị trí / Kỹ năng / Công ty, khi ô trống thì hiện tìm kiếm gần đây. */
export function JobKeywordSuggest({
  value,
  onValueChange,
  onSubmitKeyword,
  onPickSkill,
  onPickCompany,
  variant = 'bar',
}: JobKeywordSuggestProps) {
  const [recent, setRecent] = useState(listRecentSearches)
  const { data, isLoading } = useJobSuggestions(value)
  const trimmed = value.trim()

  let groups: ComboboxGroup<SuggestOption>[] = []
  if (trimmed === '') {
    groups = [
      {
        id: 'recent',
        label: 'Tìm kiếm gần đây',
        options: recent.map((keyword) => ({
          id: keyword,
          name: keyword,
          kind: 'recent',
          value: keyword,
          icon: <History />,
        })),
        action: { label: 'Xoá tất cả', onClick: () => setRecent(clearRecentSearches()) },
      },
    ]
  } else if (trimmed.length >= SUGGEST_MIN_QUERY_LENGTH && data) {
    groups = [
      {
        id: 'titles',
        label: 'Vị trí',
        options: data.titles.map((title) => ({
          id: title.text,
          name: title.text,
          kind: 'title',
          value: title.text,
          icon: <Briefcase />,
        })),
      },
      {
        id: 'skills',
        label: 'Kỹ năng',
        options: data.skills.map((skill) => ({
          id: skill.id,
          name: skill.name,
          kind: 'skill',
          value: skill.name,
          icon: <Sparkles />,
          meta: jobCount(skill.count),
        })),
      },
      {
        id: 'companies',
        label: 'Công ty',
        options: data.companies.map((company) => ({
          id: company.id,
          name: company.name,
          kind: 'company',
          value: company.id,
          icon: <CompanyIcon name={company.name} logoUrl={company.logoUrl} />,
          meta: jobCount(company.count),
        })),
      },
    ]
  }

  const hasOptions = groups.some((group) => group.options.length > 0)
  // Chỉ báo đang tải khi chưa có gì để hiện; lỗi hoặc không có gợi ý → ẩn danh sách.
  const status = !hasOptions && trimmed.length >= SUGGEST_MIN_QUERY_LENGTH && isLoading ? 'Đang tìm gợi ý…' : null

  const handleSelect = (option: SuggestOption) => {
    switch (option.kind) {
      case 'recent':
      case 'title':
        onValueChange(option.value)
        // Cha lưu vào tìm kiếm gần đây khi tìm; chỉ đọc lại danh sách để hiện ngay.
        onSubmitKeyword(option.value)
        setRecent(listRecentSearches())
        break
      case 'skill':
        onPickSkill(option.value)
        break
      case 'company':
        onPickCompany(option.value, option.name)
        break
    }
  }

  const rootClass = [styles.field, variant === 'hero' ? styles.hero : styles.bar].join(' ')

  return (
    // Đọc lại danh sách gần đây mỗi lần focus: form cha có thể vừa lưu thêm khi submit.
    <div className={rootClass} onFocus={() => setRecent(listRecentSearches())}>
      <Search aria-hidden="true" className={styles.searchIcon} />
      <Combobox<SuggestOption>
        className={styles.combobox}
        name="keyword"
        value={value}
        onValueChange={onValueChange}
        groups={groups}
        onSelect={handleSelect}
        status={status}
        placeholder="Vị trí, kỹ năng, công ty"
        ariaLabel="Từ khóa"
        openWhenEmpty
        variant="inline"
        highlightQuery
        preventEnterSubmit={false}
      />
    </div>
  )
}
