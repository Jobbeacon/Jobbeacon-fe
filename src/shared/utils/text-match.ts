// So khớp chuỗi không phân biệt dấu tiếng Việt, dùng để tô đậm phần khớp trong gợi ý.

/** Bỏ dấu (NFD + xoá dấu kết hợp), đ→d, lowercase. */
export function foldVietnamese(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
}

export type HighlightSegment = {
  text: string
  match: boolean
}

/**
 * Chia `text` thành các đoạn, đánh dấu đoạn khớp với từng từ của `query` (không dấu, không phân biệt hoa thường).
 * Đoạn trả về giữ nguyên chữ gốc (đã chuẩn hoá NFC). Query rỗng → một đoạn không khớp.
 */
export function highlightSegments(text: string, query: string): HighlightSegment[] {
  const source = text.normalize('NFC')
  const tokens = Array.from(new Set(foldVietnamese(query).split(/\s+/).filter(Boolean)))
  if (source === '' || tokens.length === 0) return [{ text: source, match: false }]

  // Fold từng ký tự gốc, ghi lại vị trí gốc của mỗi ký tự sau fold để ánh xạ ngược.
  let folded = ''
  const origin: number[] = []
  let offset = 0
  for (const char of source) {
    const piece = foldVietnamese(char)
    for (let i = 0; i < piece.length; i += 1) origin.push(offset)
    folded += piece
    offset += char.length
  }
  origin.push(source.length)

  const marked = new Array<boolean>(source.length).fill(false)
  for (const token of tokens) {
    let from = folded.indexOf(token)
    while (from !== -1) {
      const start = origin[from]
      const end = origin[from + token.length]
      for (let i = start; i < end; i += 1) marked[i] = true
      from = folded.indexOf(token, from + token.length)
    }
  }

  const segments: HighlightSegment[] = []
  let start = 0
  for (let i = 1; i <= source.length; i += 1) {
    if (i === source.length || marked[i] !== marked[start]) {
      segments.push({ text: source.slice(start, i), match: marked[start] })
      start = i
    }
  }
  return segments
}
