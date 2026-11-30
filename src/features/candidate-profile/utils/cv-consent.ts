// Người dùng đã đồng ý cho AI phân tích CV (lưu trên trình duyệt này). Đổi version khi nội dung đồng ý đổi.
const CV_CONSENT_KEY = 'jobbeacon.cv-ai-consent.v1'

export function hasCvConsent() {
  try {
    return window.localStorage.getItem(CV_CONSENT_KEY) !== null
  } catch {
    return false
  }
}

export function saveCvConsent() {
  try {
    window.localStorage.setItem(CV_CONSENT_KEY, new Date().toISOString())
  } catch {
    // Không lưu được (chế độ riêng tư...) thì lần sau hỏi lại.
  }
}
