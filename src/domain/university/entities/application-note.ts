/**
 * Application Note Entity
 *
 * Represents a note attached to an application.
 * Can be internal (visible only to university staff) or external (visible to applicant).
 */

import { v4 as uuidv4 } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { ApplicationId } from '../value-objects/application-id'

export type NoteVisibility = 'internal' | 'external'
export type NoteType = 'comment' | 'decision' | 'request' | 'response'

interface CreateNoteProps {
  applicationId: ApplicationId
  authorId: string
  authorName: string
  content: string
  visibility: NoteVisibility
  type: NoteType
  parentNoteId?: string
}

interface ReconstituteNoteProps {
  id: string
  applicationId: ApplicationId
  authorId: string
  authorName: string
  content: string
  visibility: NoteVisibility
  type: NoteType
  parentNoteId: string | null
  createdAt: Date
  updatedAt: Date
}

export class ApplicationNote {
  private readonly _id: string
  private readonly _applicationId: ApplicationId
  private readonly _authorId: string
  private readonly _authorName: string
  private _content: string
  private readonly _visibility: NoteVisibility
  private readonly _type: NoteType
  private readonly _parentNoteId: string | null
  private readonly _createdAt: Date
  private _updatedAt: Date

  private constructor(
    id: string,
    props: {
      applicationId: ApplicationId
      authorId: string
      authorName: string
      content: string
      visibility: NoteVisibility
      type: NoteType
      parentNoteId: string | null
      createdAt: Date
      updatedAt: Date
    }
  ) {
    this._id = id
    this._applicationId = props.applicationId
    this._authorId = props.authorId
    this._authorName = props.authorName
    this._content = props.content
    this._visibility = props.visibility
    this._type = props.type
    this._parentNoteId = props.parentNoteId
    this._createdAt = props.createdAt
    this._updatedAt = props.updatedAt
  }

  // Getters
  get id(): string { return this._id }
  get applicationId(): ApplicationId { return this._applicationId }
  get authorId(): string { return this._authorId }
  get authorName(): string { return this._authorName }
  get content(): string { return this._content }
  get visibility(): NoteVisibility { return this._visibility }
  get type(): NoteType { return this._type }
  get parentNoteId(): string | null { return this._parentNoteId }
  get createdAt(): Date { return this._createdAt }
  get updatedAt(): Date { return this._updatedAt }

  get isInternal(): boolean {
    return this._visibility === 'internal'
  }

  get isExternal(): boolean {
    return this._visibility === 'external'
  }

  get isReply(): boolean {
    return this._parentNoteId !== null
  }

  static create(props: CreateNoteProps): Result<ApplicationNote, ValidationError> {
    // Validate content
    if (!props.content || props.content.trim().length < 1) {
      return Result.fail(
        new ValidationError('ApplicationNote', 'Note content cannot be empty')
      )
    }

    if (props.content.length > 5000) {
      return Result.fail(
        new ValidationError('ApplicationNote', 'Note content cannot exceed 5000 characters')
      )
    }

    // Validate author
    if (!props.authorId || !props.authorName) {
      return Result.fail(
        new ValidationError('ApplicationNote', 'Author information is required')
      )
    }

    const now = new Date()
    const note = new ApplicationNote(uuidv4(), {
      applicationId: props.applicationId,
      authorId: props.authorId,
      authorName: props.authorName,
      content: props.content.trim(),
      visibility: props.visibility,
      type: props.type,
      parentNoteId: props.parentNoteId ?? null,
      createdAt: now,
      updatedAt: now,
    })

    return Result.ok(note)
  }

  static reconstitute(props: ReconstituteNoteProps): ApplicationNote {
    return new ApplicationNote(props.id, {
      applicationId: props.applicationId,
      authorId: props.authorId,
      authorName: props.authorName,
      content: props.content,
      visibility: props.visibility,
      type: props.type,
      parentNoteId: props.parentNoteId,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    })
  }

  // Commands
  updateContent(newContent: string): Result<void, ValidationError> {
    if (!newContent || newContent.trim().length < 1) {
      return Result.fail(
        new ValidationError('ApplicationNote', 'Note content cannot be empty')
      )
    }

    if (newContent.length > 5000) {
      return Result.fail(
        new ValidationError('ApplicationNote', 'Note content cannot exceed 5000 characters')
      )
    }

    this._content = newContent.trim()
    this._updatedAt = new Date()
    return Result.ok(undefined)
  }

  // Queries
  isVisibleTo(userId: string, userRole: 'student' | 'university' | 'admin'): boolean {
    // Author can always see their notes
    if (this._authorId === userId) return true

    // Admins can see everything
    if (userRole === 'admin') return true

    // University staff can see internal and external notes
    if (userRole === 'university') return true

    // Students can only see external notes
    if (userRole === 'student') return this._visibility === 'external'

    return false
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id,
      applicationId: this._applicationId.value,
      authorId: this._authorId,
      authorName: this._authorName,
      content: this._content,
      visibility: this._visibility,
      type: this._type,
      parentNoteId: this._parentNoteId,
      isInternal: this.isInternal,
      isReply: this.isReply,
      createdAt: this._createdAt.toISOString(),
      updatedAt: this._updatedAt.toISOString(),
    }
  }
}
