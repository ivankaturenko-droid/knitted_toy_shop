export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    lastName: user.lastName,
    patronymic: user.patronymic,
    email: user.email,
    phone: user.phone,
    createdAt: user.createdAt,
  };
}
