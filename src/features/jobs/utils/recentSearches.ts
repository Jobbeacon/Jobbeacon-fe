// Từ khoá tìm kiếm gần đây, lưu trong localStorage của trình duyệt.

const STORAGE_KEY = 'jobbeacon:recent-searches'
const MAX_RECENT = 5

const sameKeyword = (a: string, b: string) => a.toLocaleLowerCase('vi') === b.toLocaleLowerCase('vi')

function write(items: string[]) {
  try {
    if (items.length) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage bị chặn hoặc đầy: bỏ qua, tính năng này không bắt buộc.
  }
}

/** Danh sách mới nhất trước, tối đa 5 mục. Storage lỗi hoặc dữ liệu hỏng → rỗng. */
export function listRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
      .slice(0, MAX_RECENT)
  } catch {
    return []
  }
}

/** Đưa từ khoá lên đầu (trùng không phân biệt hoa/thường thì thay mục cũ). Trả về danh sách mới. */
export function addRecentSearch(keyword: string): string[] {
  const value = keyword.trim()
  if (!value) return listRecentSearches()
  const items = [value, ...listRecentSearches().filter((item) => !sameKeyword(item, value))].slice(0, MAX_RECENT)
  write(items)
  return items
}

export function removeRecentSearch(keyword: string): string[] {
  const items = listRecentSearches().filter((item) => !sameKeyword(item, keyword))
  write(items)
  return items
}

export function clearRecentSearches(): string[] {
  write([])
  return []
}
