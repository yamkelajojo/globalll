import { describe, expect, it } from 'vitest';
import {
  GgpError,
  InsufficientFundsError,
  InvalidAmountError,
  InvalidCredentialsError,
  SelfTransferError,
  UnknownCounterpartyError,
  UnknownResourceError,
  isGgpError,
} from '../errors';

describe('typed domain errors', () => {
  it('InvalidAmountError carries the rejected amount and a code', () => {
    const error = new InvalidAmountError(-5);
    expect(error).toBeInstanceOf(GgpError);
    expect(error.code).toBe('invalid_amount');
    expect(error.amountGgpCents).toBe(-5);
    expect(error.message).toMatch(/amount/i);
  });

  it('InsufficientFundsError reports available and requested amounts', () => {
    const error = new InsufficientFundsError(100_000, 500_000);
    expect(error.code).toBe('insufficient_funds');
    expect(error.availableGgpCents).toBe(100_000);
    expect(error.requestedGgpCents).toBe(500_000);
    expect(error.message).toContain('1,000.00 GGP');
  });

  it('SelfTransferError reports the shared user id', () => {
    const error = new SelfTransferError('usr_demo');
    expect(error.code).toBe('self_transfer');
    expect(error.userId).toBe('usr_demo');
  });

  it('UnknownCounterpartyError reports the lookup key', () => {
    const error = new UnknownCounterpartyError('nobody@ggp.app');
    expect(error.code).toBe('unknown_counterparty');
    expect(error.identifier).toBe('nobody@ggp.app');
  });

  it('InvalidCredentialsError never leaks which field was wrong', () => {
    const error = new InvalidCredentialsError();
    expect(error.code).toBe('invalid_credentials');
    expect(error.message).toBe('Email or password is incorrect.');
  });

  it('UnknownResourceError names the resource and id', () => {
    const error = new UnknownResourceError('wallet', 'wlt_missing');
    expect(error.code).toBe('unknown_resource');
    expect(error.message).toContain('wlt_missing');
  });

  it('isGgpError narrows unknown values', () => {
    expect(isGgpError(new InvalidAmountError(0))).toBe(true);
    expect(isGgpError(new Error('plain'))).toBe(false);
    expect(isGgpError(null)).toBe(false);
  });

  it('all errors are real Error instances with names', () => {
    expect(new GgpError('boom', 'invalid_amount').name).toBe('GgpError');
    expect(new InvalidCredentialsError()).toBeInstanceOf(Error);
  });
});
