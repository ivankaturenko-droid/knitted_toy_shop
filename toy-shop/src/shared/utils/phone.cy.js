import { expect } from 'chai';
import { isValidUkrainianPhone } from './phone.js';

describe('isValidUkrainianPhone', () => {
  it('accepts a Ukrainian phone number in the 0XXXXXXXXX format', () => {
    expect(isValidUkrainianPhone('0981234567')).to.equal(true);
  });

  it('accepts a Ukrainian phone number with the +380 country code', () => {
    expect(isValidUkrainianPhone('+380981234567')).to.equal(true);
  });

  it('accepts allowed spaces, parentheses, and hyphens', () => {
    expect(isValidUkrainianPhone('0 98 123-45-67')).to.equal(true);
    expect(isValidUkrainianPhone('+380 (98) 123-45-67')).to.equal(true);
  });

  it('rejects phone numbers that are too short or too long', () => {
    expect(isValidUkrainianPhone('098123456')).to.equal(false);
    expect(isValidUkrainianPhone('09812345678')).to.equal(false);
  });

  it('rejects a phone number with an invalid prefix', () => {
    expect(isValidUkrainianPhone('1234567890')).to.equal(false);
  });

  it('rejects letters and disallowed characters', () => {
    expect(isValidUkrainianPhone('09812abc67')).to.equal(false);
    expect(isValidUkrainianPhone('098/123/4567')).to.equal(false);
  });

  it('rejects a plus sign outside the beginning or repeated plus signs', () => {
    expect(isValidUkrainianPhone('0+981234567')).to.equal(false);
    expect(isValidUkrainianPhone('++380981234567')).to.equal(false);
  });

  it('rejects empty values, whitespace, null, and undefined', () => {
    expect(isValidUkrainianPhone('')).to.equal(false);
    expect(isValidUkrainianPhone('   ')).to.equal(false);
    expect(isValidUkrainianPhone(null)).to.equal(false);
    expect(isValidUkrainianPhone(undefined)).to.equal(false);
  });
});
