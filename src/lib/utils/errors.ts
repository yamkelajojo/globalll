import type { GgpCents, UserId } from '@/db/schema';
import { formatGGP } from '@/lib/utils/money';

export type GgpErrorCode =
  | 'invalid_amount'
  | 'insufficient_funds'
  | 'self_transfer'
  | 'unknown_counterparty'
  | 'invalid_credentials'
  | 'unknown_resource';

export class GgpError extends Error {
  readonly code: GgpErrorCode;

  constructor(message: string, code: GgpErrorCode) {
    super(message);
    this.name = 'GgpError';
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class InvalidAmountError extends GgpError {
  readonly amountGgpCents: GgpCents;

  constructor(amountGgpCents: GgpCents) {
    super(
      `Amount must be a positive whole number of minor units. Received ${String(amountGgpCents)}.`,
      'invalid_amount',
    );
    this.name = 'InvalidAmountError';
    this.amountGgpCents = amountGgpCents;
  }
}

export class InsufficientFundsError extends GgpError {
  readonly availableGgpCents: GgpCents;
  readonly requestedGgpCents: GgpCents;

  constructor(availableGgpCents: GgpCents, requestedGgpCents: GgpCents) {
    super(
      `Insufficient funds. Available ${formatGGP(availableGgpCents)}, requested ${formatGGP(requestedGgpCents)}.`,
      'insufficient_funds',
    );
    this.name = 'InsufficientFundsError';
    this.availableGgpCents = availableGgpCents;
    this.requestedGgpCents = requestedGgpCents;
  }
}

export class SelfTransferError extends GgpError {
  readonly userId: UserId;

  constructor(userId: UserId) {
    super('You cannot send a transfer to yourself.', 'self_transfer');
    this.name = 'SelfTransferError';
    this.userId = userId;
  }
}

export class UnknownCounterpartyError extends GgpError {
  readonly identifier: string;

  constructor(identifier: string) {
    super(`No GGP member found for "${identifier}".`, 'unknown_counterparty');
    this.name = 'UnknownCounterpartyError';
    this.identifier = identifier;
  }
}

export class InvalidCredentialsError extends GgpError {
  constructor() {
    super('Email or password is incorrect.', 'invalid_credentials');
    this.name = 'InvalidCredentialsError';
  }
}

export class UnknownResourceError extends GgpError {
  readonly resource: string;
  readonly resourceId: string;

  constructor(resource: string, resourceId: string) {
    super(`No ${resource} found with id "${resourceId}".`, 'unknown_resource');
    this.name = 'UnknownResourceError';
    this.resource = resource;
    this.resourceId = resourceId;
  }
}

export const isGgpError = (value: unknown): value is GgpError => value instanceof GgpError;
