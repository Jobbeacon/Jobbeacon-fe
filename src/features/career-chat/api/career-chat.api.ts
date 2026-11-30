import { ApiError, createApiErrorFromResponse } from '../../../shared/api/api-client'
import { backendService } from '../../../shared/api/backend.service'
import type { ApiResponse } from '../../../shared/types/api.types'
import type { AgentJobCard, AgentReply, AgentToolCall, AgentToolCallEvent } from '../types/career-chat.types'
import { readSseEvents } from '../../../shared/api/sse'

const CHAT_ENDPOINT = '/chat'
const CHAT_STREAM_ENDPOINT = '/chat/stream'
const STREAM_INTERRUPTED_ERROR = 'Kết nối bị gián đoạn. Vui lòng thử lại.'
const STREAM_FALLBACK_ERROR = 'Hệ thống đang gặp sự cố, vui lòng thử lại sau.'

type AgentToolCallApiDto = {
  name: string
  args: Record<string, unknown> | null
  success: boolean
}

// Một tin trong kết quả search_jobs (key do tool backend đặt, snake_case).
type AgentJobCardApiDto = {
  id?: string
  title?: string
  company?: string | null
  min_salary?: number | null
  max_salary?: number | null
  currency?: string | null
  location?: string[] | string | null
  posted_date?: string | null
}

type ChatResponseApiDto = {
  reply: string
  tool_calls: AgentToolCallApiDto[] | null
  jobs?: AgentJobCardApiDto[] | null
}

function toJobCards(jobs: AgentJobCardApiDto[] | null | undefined): AgentJobCard[] {
  return (jobs ?? [])
    .filter((job): job is AgentJobCardApiDto & { id: string } => typeof job.id === 'string' && job.id !== '')
    .map((job) => ({
      id: job.id,
      title: job.title || 'Không có tiêu đề',
      company: job.company ?? null,
      minSalary: job.min_salary ?? null,
      maxSalary: job.max_salary ?? null,
      currency: job.currency ?? null,
      location: Array.isArray(job.location) ? job.location : job.location ? [job.location] : [],
      postedDate: job.posted_date ?? null,
    }))
}

function toToolCall(toolCall: AgentToolCallApiDto): AgentToolCall {
  return {
    name: toolCall.name,
    args: toolCall.args ?? {},
    success: toolCall.success,
  }
}

function toAgentReply(response: ChatResponseApiDto): AgentReply {
  return {
    reply: response.reply,
    toolCalls: (response.tool_calls ?? []).map(toToolCall),
    jobs: toJobCards(response.jobs),
  }
}

// Lịch sử hội thoại được backend lưu theo user (Redis), nên chỉ cần gửi tin nhắn mới nhất.
export async function sendAgentMessage(message: string): Promise<AgentReply> {
  const response = await backendService.post<ApiResponse<ChatResponseApiDto>>(CHAT_ENDPOINT, { message })
  return toAgentReply(response.data)
}

type StreamToolCallDto = {
  name?: string
  args?: Record<string, unknown> | null
}

type StreamDeltaDto = {
  text?: string
}

type StreamJobsDto = {
  jobs?: AgentJobCardApiDto[] | null
}

type StreamDoneDto = {
  // Câu trả lời cuối, đã bỏ link không có trong kết quả tool: thay cho phần text đã stream.
  reply?: string | null
  tool_calls?: { name: string; success: boolean }[] | null
}

type StreamErrorDto = {
  message?: string
}

type StreamAgentMessageOptions = {
  signal?: AbortSignal
  onToolCall?: (toolCall: AgentToolCallEvent) => void
  onDelta?: (text: string) => void
  onJobs?: (jobs: AgentJobCard[]) => void
}

function parseEventData<T>(data: string): T {
  try {
    return JSON.parse(data) as T
  } catch {
    throw new ApiError('Phản hồi từ máy chủ không hợp lệ.', 200)
  }
}

function createAbortError() {
  return new DOMException('Đã huỷ yêu cầu.', 'AbortError')
}

// Gửi tin nhắn qua SSE: nhận tool_call / delta dần dần, kết thúc bằng done hoặc error.
// Bị huỷ qua signal thì ném DOMException 'AbortError'.
export async function streamAgentMessage(
  message: string,
  { signal, onToolCall, onDelta, onJobs }: StreamAgentMessageOptions = {},
): Promise<{ reply?: string; toolCalls: AgentToolCall[] }> {
  let response: Response
  try {
    response = await backendService.fetch(CHAT_STREAM_ENDPOINT, {
      method: 'POST',
      body: { message },
      headers: { Accept: 'text/event-stream' },
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw createAbortError()
    if (error instanceof ApiError) throw error
    throw new ApiError(STREAM_INTERRUPTED_ERROR, 0)
  }

  if (!response.ok) {
    throw await createApiErrorFromResponse(response)
  }
  if (!response.body) {
    throw new ApiError(STREAM_INTERRUPTED_ERROR, response.status)
  }

  try {
    for await (const { event, data } of readSseEvents(response.body, signal)) {
      switch (event) {
        case 'tool_call': {
          const toolCall = parseEventData<StreamToolCallDto>(data)
          onToolCall?.({ name: toolCall.name ?? '', args: toolCall.args ?? {} })
          break
        }
        case 'delta': {
          const { text } = parseEventData<StreamDeltaDto>(data)
          if (text) onDelta?.(text)
          break
        }
        case 'jobs': {
          const jobs = toJobCards(parseEventData<StreamJobsDto>(data).jobs)
          if (jobs.length) onJobs?.(jobs)
          break
        }
        case 'done': {
          const { reply, tool_calls } = parseEventData<StreamDoneDto>(data)
          return {
            reply: reply ?? undefined,
            toolCalls: (tool_calls ?? []).map(({ name, success }) => ({ name, success, args: {} })),
          }
        }
        case 'error': {
          const { message: errorMessage } = parseEventData<StreamErrorDto>(data)
          throw new ApiError(errorMessage || STREAM_FALLBACK_ERROR, 200)
        }
      }
    }
  } catch (error) {
    if (signal?.aborted) throw createAbortError()
    if (error instanceof ApiError) throw error
    throw new ApiError(STREAM_INTERRUPTED_ERROR, 0)
  }

  // Stream đóng mà không có done/error: coi là lỗi mạng.
  if (signal?.aborted) throw createAbortError()
  throw new ApiError(STREAM_INTERRUPTED_ERROR, 0)
}

export async function clearAgentSession(): Promise<void> {
  await backendService.delete<ApiResponse<void>>(CHAT_ENDPOINT)
}
