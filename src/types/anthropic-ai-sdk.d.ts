/**
 * Type declarations for @anthropic-ai/sdk
 *
 * Minimal type stubs for the Anthropic SDK used in document verification.
 * Install the actual package for full type support: npm install @anthropic-ai/sdk
 */

declare module '@anthropic-ai/sdk' {
  export interface AnthropicClientOptions {
    apiKey: string
    timeout?: number
    maxRetries?: number
  }

  export interface MessageContent {
    type: 'text' | 'image'
    text?: string
    source?: {
      type: 'base64'
      media_type: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'
      data: string
    }
  }

  export interface Message {
    id: string
    type: 'message'
    role: 'user' | 'assistant'
    content: MessageContent[]
    model: string
    stop_reason: string | null
    stop_sequence: string | null
    usage: {
      input_tokens: number
      output_tokens: number
    }
  }

  export interface MessageCreateParams {
    model: string
    max_tokens: number
    messages: Array<{
      role: 'user' | 'assistant'
      content: string | MessageContent[]
    }>
    system?: string
    temperature?: number
    top_p?: number
    top_k?: number
    stop_sequences?: string[]
  }

  export interface Messages {
    create(params: MessageCreateParams): Promise<Message>
  }

  export class APIError extends Error {
    status: number
    message: string
    constructor(status: number, message: string)
  }

  export default class Anthropic {
    messages: Messages

    constructor(options: AnthropicClientOptions)

    static APIError: typeof APIError
  }

  export { Anthropic }
}
