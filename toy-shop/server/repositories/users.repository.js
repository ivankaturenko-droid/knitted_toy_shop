import { and, eq, ne, sql } from 'drizzle-orm';
import { sessions, users } from '../src/database/mysql-schema.js';

export function createUsersRepository(database) {
  return {
    async findByEmail(email) {
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      return user ?? null;
    },

    async findById(id) {
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      return user ?? null;
    },

    async create(userData) {
      await database.insert(users).values(userData);

      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, userData.id))
        .limit(1);

      return user;
    },

    async updateProfile(id, profileData) {
      await database.update(users).set(profileData).where(eq(users.id, id));
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      return user ?? null;
    },

    async updatePasswordAndRevokeOtherSessions(
      id,
      passwordHash,
      currentSessionId
    ) {
      await database.transaction(async (transaction) => {
        await transaction
          .update(users)
          .set({ passwordHash })
          .where(eq(users.id, id));

        await transaction
          .delete(sessions)
          .where(
            and(
              ne(sessions.sessionId, currentSessionId),
              sql`JSON_UNQUOTE(JSON_EXTRACT(${sessions.data}, '$.userId')) = ${id}`
            )
          );
      });
    },
  };
}
