/**
 * Type declarations for openai
 *
 * Minimal type stubs for the OpenAI SDK used in document verification.
 * Install the actual package for full type support: npm install openai
 */

declare module 'openai' {
  export interface OpenAIClientOptions {
    apiKey: string
    timeout?: number
    maxRetries?: number
    organization?: string
  }

  export interface ChatCompletionMessageParam {
    role: 'system' | 'user' | 'assistant' | 'function' | 'tool'
    content: string | Array<{
      type: 'text' | 'image_url'
      text?: string
      image_url?: {
        url: string
        detail?: 'low' | 'high' | 'auto'
      }
    }>
    name?: string
  }

  export interface ChatCompletionCreateParams {
    model: string
    messages: ChatCompletionMessageParam[]
    max_tokens?: number
    temperature?: number
    top_p?: number
    n?: number
    stop?: string | string[]
    presence_penalty?: number
    frequency_penalty?: number
    response_format?: { type: 'text' | 'json_object' }
  }

  export interface ChatCompletion {
    id: string
    object: 'chat.completion'
    created: number
    model: string
    choices: Array<{
      index: number
      message: {
        role: 'assistant'
        content: string | null
      }
      finish_reason: 'stop' | 'length' | 'content_filter' | 'function_call' | 'tool_calls' | null
    }>
    usage?: {
      prompt_tokens: number
      completion_tokens: number
      total_tokens: number
    }
  }

  export interface ChatCompletions {
    create(params: ChatCompletionCreateParams): Promise<ChatCompletion>
  }

  export interface Chat {
    completions: ChatCompletions
  }

  export class APIError extends Error {
    status: number
    message: string
    constructor(status: number, message: string)
  }

  export default class OpenAI {
    chat: Chat

    constructor(options: OpenAIClientOptions)

    static APIError: typeof APIError
  }

  export { OpenAI }
}
