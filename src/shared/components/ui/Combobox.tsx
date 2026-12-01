import { useId, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { Search } from 'lucide-react'
import { highlightSegments } from '../../utils/text-match'
import styles from './Combobox.module.css'

export type ComboboxOption = {
  id: string
  name: string
  /** Dòng phụ dưới tên. */
  description?: string
  /** Icon đứng trước tên. */
  icon?: ReactNode
  /** Chữ nhỏ canh phải, vd. "12 việc". */
  meta?: string
}

export type ComboboxGroup<T extends ComboboxOption = ComboboxOption> = {
  id: string
  label: string
  options: T[]
  /** Nút nhỏ trên header nhóm, vd. "Xoá" cho nhóm tìm gần đây. Không nhận focus bàn phím. */
  action?: { label: string; onClick: () => void }
}

type ComboboxProps<T extends ComboboxOption> = {
  id?: string
  /** Thuộc tính `name` của input, để form đọc được giá trị khi submit. */
  name?: string
  /** Class thêm vào phần tử gốc. */
  className?: string
  value: string
  onValueChange: (value: string) => void
  /** Danh sách phẳng. Bị bỏ qua khi có `groups`. */
  options?: T[]
  /** Danh sách chia nhóm (nhóm rỗng không hiển thị). Khi có, thay cho `options`. */
  groups?: ComboboxGroup<T>[]
  /** `groupId` chỉ có khi dùng `groups`. */
  onSelect: (option: T, groupId?: string) => void
  /** Hiển thị thay cho danh sách khi không có lựa chọn (đang tải, lỗi, rỗng). Null/rỗng → không mở popover. */
  status?: string | null
  isError?: boolean
  placeholder: string
  ariaLabel?: string
  disabled?: boolean
  /** Mở danh sách ngay khi focus, kể cả khi chưa gõ. */
  openWhenEmpty?: boolean
  /**
   * boxed: ô nhập có viền và icon tìm kiếm. inline: chỉ còn chữ, để đặt trong một khung khác (vd. ô chứa tag),
   * khung ngoài lo viền và focus.
   */
  variant?: 'boxed' | 'inline'
  /** Tô đậm phần tên khớp với `value` (so khớp không dấu, hiển thị chữ gốc). */
  highlightQuery?: boolean
  /**
   * Tự chọn sẵn lựa chọn đầu tiên khi mở/gõ (Enter = chọn nó). Mặc định: true khi dùng `options`,
   * false khi dùng `groups` (Enter = dùng chữ đang gõ).
   */
  autoActivateFirst?: boolean
  /** Gọi khi bấm Enter mà không có lựa chọn nào đang active (hoặc danh sách đóng). */
  onEnterWithoutSelection?: () => void
  /**
   * Chặn Enter submit form cha khi không có lựa chọn active. Mặc định true (giữ hành vi cũ);
   * đặt false để Enter submit `<form>` chứa ô nhập.
   */
  preventEnterSubmit?: boolean
}

type FlatItem<T> = { option: T; groupId?: string }

export function Combobox<T extends ComboboxOption = ComboboxOption>({
  id,
  name,
  className,
  value,
  onValueChange,
  options = [],
  groups,
  onSelect,
  status = null,
  isError = false,
  placeholder,
  ariaLabel,
  disabled = false,
  openWhenEmpty = false,
  variant = 'boxed',
  highlightQuery = false,
  autoActivateFirst = groups === undefined,
  onEnterWithoutSelection,
  preventEnterSubmit = true,
}: ComboboxProps<T>) {
  const listId = useId()
  const firstIndex = autoActivateFirst ? 0 : -1
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(firstIndex)

  const visibleGroups = groups?.filter((group) => group.options.length > 0)
  const items: FlatItem<T>[] = visibleGroups
    ? visibleGroups.flatMap((group) => group.options.map((option) => ({ option, groupId: group.id })))
    : options.map((option) => ({ option }))

  const active = Math.min(activeIndex, items.length - 1)
  const hasContent = items.length > 0 || Boolean(status)
  const showList = isOpen && hasContent && (openWhenEmpty || value.trim() !== '')
  const activeItem = showList && active >= 0 ? items[active] : undefined
  const optionId = (index: number) => `${listId}-${index}`

  const select = (item: FlatItem<T>) => {
    setActiveIndex(firstIndex)
    onSelect(item.option, item.groupId)
  }

  const moveTo = (next: number) => {
    setActiveIndex(next)
    if (next >= 0) document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Đang gõ bằng bộ gõ (IME): phím thuộc về bộ gõ.
    if (event.nativeEvent.isComposing) return

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setIsOpen(true)
      if (items.length === 0) return
      // Khi không tự chọn sẵn, vòng qua cả vị trí -1 (quay về chữ đang gõ).
      const slots = autoActivateFirst ? items.length : items.length + 1
      const current = autoActivateFirst ? Math.max(active, 0) : active + 1
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = (current + step + slots) % slots
      moveTo(autoActivateFirst ? next : next - 1)
    } else if ((event.key === 'Home' || event.key === 'End') && activeItem) {
      // Chỉ khi đang duyệt danh sách; còn lại Home/End di chuyển con trỏ trong ô nhập.
      event.preventDefault()
      moveTo(event.key === 'Home' ? 0 : items.length - 1)
    } else if (event.key === 'Enter') {
      if (activeItem) {
        event.preventDefault()
        select(activeItem)
        return
      }
      if (preventEnterSubmit) event.preventDefault()
      setIsOpen(false)
      onEnterWithoutSelection?.()
    } else if (event.key === 'Escape') {
      if (showList) event.preventDefault()
      setIsOpen(false)
      setActiveIndex(firstIndex)
    }
  }

  const renderName = (text: string) =>
    highlightQuery
      ? highlightSegments(text, value).map((segment, index) =>
          segment.match ? (
            <mark key={index} className={styles.mark}>
              {segment.text}
            </mark>
          ) : (
            segment.text
          ),
        )
      : text

  const renderOption = (item: FlatItem<T>, index: number) => {
    const { option } = item
    const isActive = index === active
    return (
      <li
        key={`${item.groupId ?? ''}:${option.id}`}
        id={optionId(index)}
        role="option"
        aria-selected={isActive}
        className={isActive ? `${styles.option} ${styles.optionActive}` : styles.option}
        // Giữ focus ở ô nhập khi chọn bằng chuột.
        onMouseDown={(event) => event.preventDefault()}
        onMouseEnter={() => setActiveIndex(index)}
        onClick={() => select(item)}
      >
        {option.icon ? (
          <span className={styles.optionIcon} aria-hidden="true">
            {option.icon}
          </span>
        ) : null}
        <span className={styles.optionBody}>
          <span className={styles.optionName}>{renderName(option.name)}</span>
          {option.description ? <span className={styles.optionDescription}>{option.description}</span> : null}
        </span>
        {option.meta ? <span className={styles.optionMeta}>{option.meta}</span> : null}
      </li>
    )
  }

  const renderGroups = (list: ComboboxGroup<T>[]) => {
    let offset = 0
    return list.map((group) => {
      const start = offset
      offset += group.options.length
      const headerId = `${listId}-group-${group.id}`
      return (
        <li key={group.id} role="presentation" className={styles.group}>
          <div className={styles.groupHeader}>
            <span id={headerId} className={styles.groupLabel}>
              {group.label}
            </span>
            {group.action ? (
              <button
                type="button"
                tabIndex={-1}
                className={styles.groupAction}
                onMouseDown={(event) => event.preventDefault()}
                onClick={group.action.onClick}
              >
                {group.action.label}
              </button>
            ) : null}
          </div>
          <ul role="group" aria-labelledby={headerId} className={styles.list}>
            {group.options.map((option, index) => renderOption({ option, groupId: group.id }, start + index))}
          </ul>
        </li>
      )
    })
  }

  const rootClass = [styles.combobox, variant === 'inline' ? styles.inline : null, className]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={rootClass}>
      <label className={styles.inputWrap}>
        {variant === 'boxed' ? <Search aria-hidden="true" /> : null}
        <input
          id={id}
          name={name}
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeItem ? optionId(active) : undefined}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          onChange={(event) => {
            onValueChange(event.target.value)
            setActiveIndex(firstIndex)
            setIsOpen(true)
          }}
          onFocus={() => setIsOpen(true)}
          onClick={() => setIsOpen(true)}
          onBlur={() => {
            setIsOpen(false)
            setActiveIndex(firstIndex)
          }}
          onKeyDown={handleKeyDown}
        />
      </label>

      {showList ? (
        // Danh sách luôn nằm dưới ô nhập, không đè lên vị trí con trỏ khi vừa bấm mở.
        <div className={visibleGroups ? `${styles.popover} ${styles.popoverGrouped}` : styles.popover}>
          {items.length > 0 ? (
            <ul
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              className={styles.list}
              // Chế độ nhóm: rời chuột thì bỏ chọn, để Enter dùng chữ đang gõ thay vì mục vừa hover.
              onMouseLeave={visibleGroups ? () => setActiveIndex(firstIndex) : undefined}
            >
              {visibleGroups ? renderGroups(visibleGroups) : items.map(renderOption)}
            </ul>
          ) : (
            <p id={listId} className={isError ? `${styles.status} ${styles.statusError}` : styles.status} role="status">
              {status}
            </p>
          )}
        </div>
      ) : null}
    </div>
  )
}
