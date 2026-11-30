import logoLight from '../assets/logo.svg'
import logoDark from '../assets/logo-dark.svg'

// Logo theo giao diện: bản tối đổi chữ "JOB" (gradient xanh đậm) sang màu sáng để không chìm vào nền tối.
export function brandLogo(theme: string) {
  return theme === 'dark' ? logoDark : logoLight
}
