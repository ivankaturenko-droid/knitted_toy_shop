import { expect } from 'chai';
import { splitPersonName } from './personName.js';

describe('splitPersonName', () => {
  it('splits a first name and last name', () => {
    expect(splitPersonName({ name: 'Олена Коваль' })).to.deep.equal({
      firstName: 'Олена',
      lastName: 'Коваль',
      patronymic: '',
    });
  });

  it('detects a patronymic from its suffix', () => {
    expect(splitPersonName({ name: 'Іван Іванович Петренко' })).to.deep.equal({
      firstName: 'Іван',
      lastName: 'Петренко',
      patronymic: 'Іванович',
    });
  });

  it('trims and normalizes extra whitespace', () => {
    expect(splitPersonName({ name: '  Олена \t  Коваль  ' })).to.deep.equal({
      firstName: 'Олена',
      lastName: 'Коваль',
      patronymic: '',
    });
  });

  it('uses explicitly provided lastName and patronymic', () => {
    expect(
      splitPersonName({
        name: 'Олена Початкове Прізвище',
        lastName: '  Явне Прізвище  ',
        patronymic: '  Явне По батькові  ',
      })
    ).to.deep.equal({
      firstName: 'Олена',
      lastName: 'Явне Прізвище',
      patronymic: 'Явне По батькові',
    });
  });

  it('does not infer a patronymic when one is explicitly provided', () => {
    expect(
      splitPersonName({
        name: 'Іван Іванович Петренко',
        patronymic: 'Явне По батькові',
      })
    ).to.deep.equal({
      firstName: 'Іван',
      lastName: 'Іванович Петренко',
      patronymic: 'Явне По батькові',
    });
  });

  it('returns empty last name and patronymic for a single-word name', () => {
    expect(splitPersonName({ name: 'Олена' })).to.deep.equal({
      firstName: 'Олена',
      lastName: '',
      patronymic: '',
    });
  });

  it('returns empty strings for missing name parts', () => {
    expect(splitPersonName({})).to.deep.equal({
      firstName: '',
      lastName: '',
      patronymic: '',
    });
  });

  it('returns empty strings when the argument is omitted or undefined', () => {
    const emptyName = {
      firstName: '',
      lastName: '',
      patronymic: '',
    };

    expect(splitPersonName()).to.deep.equal(emptyName);
    expect(splitPersonName(undefined)).to.deep.equal(emptyName);
  });

  it('normalizes nullish values in individual fields to empty strings', () => {
    expect(
      splitPersonName({
        name: null,
        lastName: undefined,
        patronymic: null,
      })
    ).to.deep.equal({
      firstName: '',
      lastName: '',
      patronymic: '',
    });
  });

  it('throws a TypeError when the entire argument is null', () => {
    expect(() => splitPersonName(null)).to.throw(TypeError);
  });
});
