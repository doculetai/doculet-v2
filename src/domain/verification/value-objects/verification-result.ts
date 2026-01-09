// src/domain/verification/value-objects/verification-result.ts

import { z } from 'zod';
// ValueObject base class removed - using plain class instead

const VerificationResultPropsSchema = z.object({
  isSuccess: z.boolean(),
  message: z.string(),
  details: z.record(z.unknown()).optional(), // For storing arbitrary data like fraud scores
  verifiedAt: z.date(),
});

type VerificationResultProps = z.infer<typeof VerificationResultPropsSchema>;

export class VerificationResult {
  private readonly _props: VerificationResultProps;

  get isSuccess(): boolean { return this._props.isSuccess; }
  get message(): string { return this._props.message; }
  get details(): Record<string, unknown> | undefined { return this._props.details; }
  get verifiedAt(): Date { return this._props.verifiedAt; }

  private constructor(props: VerificationResultProps) {
    this._props = props;
  }

  equals(other: VerificationResult): boolean {
    return JSON.stringify(this._props) === JSON.stringify(other._props);
  }

  public static create(props: VerificationResultProps): VerificationResult {
    const validatedProps = VerificationResultPropsSchema.parse(props);
    return new VerificationResult(validatedProps);
  }
}
