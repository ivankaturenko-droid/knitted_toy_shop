const patronymicSuffixPattern = /(?:івна|ївна|ович|йович|евич|євич)$/iu;

export function splitPersonName({ name, lastName, patronymic } = {}) {
  const nameParts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let normalizedLastName = String(lastName ?? '').trim();
  let normalizedPatronymic = String(patronymic ?? '').trim();

  if (!normalizedLastName && nameParts.length > 1) {
    normalizedLastName = nameParts.slice(1).join(' ');
  }

  const lastNameParts = normalizedLastName.split(/\s+/).filter(Boolean);
  if (
    !normalizedPatronymic &&
    lastNameParts.length > 1 &&
    patronymicSuffixPattern.test(lastNameParts[0])
  ) {
    normalizedPatronymic = lastNameParts.shift();
    normalizedLastName = lastNameParts.join(' ');
  }

  return {
    firstName: nameParts[0] || '',
    lastName: normalizedLastName,
    patronymic: normalizedPatronymic,
  };
}
