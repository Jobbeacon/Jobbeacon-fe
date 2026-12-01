import { useState } from 'react'
import type { FormEvent } from 'react'
import { addRecentSearch } from '../utils/recentSearches'
import { CategoryPicker } from './CategoryPicker'
import { JobKeywordSuggest } from './JobKeywordSuggest'
import { LocationPicker } from './LocationPicker'
import styles from './JobSearchBar.module.css'

type JobSearchBarProps = {
  keyword: string
  location: string
  categories: string[]
  onSearch: (keyword: string, location: string) => void
  onCategoriesChange: (categories: string[]) => void
  /** Chọn gợi ý kỹ năng. Không truyền → tìm theo tên kỹ năng như từ khoá. */
  onPickSkill?: (name: string) => void
  /** Chọn gợi ý công ty. Không truyền → tìm theo tên công ty như từ khoá. */
  onPickCompany?: (id: string) => void
}

export function JobSearchBar({
  keyword,
  location,
  categories,
  onSearch,
  onCategoriesChange,
  onPickSkill,
  onPickCompany,
}: JobSearchBarProps) {
  const [keywordInput, setKeywordInput] = useState(keyword)
  const [locationInput, setLocationInput] = useState(location)
  const [seenKeyword, setSeenKeyword] = useState(keyword)
  const [seenLocation, setSeenLocation] = useState(location)
  if (keyword !== seenKeyword) {
    setSeenKeyword(keyword)
    setKeywordInput(keyword)
  }
  if (location !== seenLocation) {
    setSeenLocation(location)
    setLocationInput(location)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    addRecentSearch(keywordInput)
    onSearch(keywordInput.trim(), locationInput.trim())
  }

  const searchKeyword = (nextKeyword: string) => {
    addRecentSearch(nextKeyword)
    setKeywordInput(nextKeyword)
    onSearch(nextKeyword.trim(), locationInput.trim())
  }

  return (
    <form className={styles.searchBar} role="search" onSubmit={handleSubmit}>
      <CategoryPicker value={categories} onChange={onCategoriesChange} />
      <JobKeywordSuggest
        value={keywordInput}
        onValueChange={setKeywordInput}
        onSubmitKeyword={searchKeyword}
        onPickSkill={(name) => {
          if (!onPickSkill) {
            searchKeyword(name)
            return
          }
          // Kỹ năng thành bộ lọc: bỏ chữ đang gõ, trả ô về từ khoá đang áp dụng.
          setKeywordInput(keyword)
          onPickSkill(name)
        }}
        onPickCompany={(id, name) => (onPickCompany ? onPickCompany(id) : searchKeyword(name))}
      />
      <LocationPicker
        value={locationInput}
        onChange={(nextLocation) => {
          setLocationInput(nextLocation)
          onSearch(keywordInput.trim(), nextLocation)
        }}
      />
      <button type="submit">Tìm việc</button>
    </form>
  )
}
