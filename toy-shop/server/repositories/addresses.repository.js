import { and, asc, eq } from 'drizzle-orm';
import { addresses, users } from '../src/database/mysql-schema.js';

async function lockUser(transaction, userId) {
  const [user] = await transaction
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .for('update');
  return user ?? null;
}

function findAddress(transaction, userId, addressId) {
  return transaction
    .select()
    .from(addresses)
    .where(and(eq(addresses.userId, userId), eq(addresses.id, addressId)))
    .limit(1);
}

function findAddresses(transaction, userId) {
  return transaction
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(asc(addresses.createdAt), asc(addresses.id));
}

export function createAddressesRepository(database) {
  return {
    findAllByUserId(userId) {
      return findAddresses(database, userId);
    },

    async create(userId, address) {
      return database.transaction(async (transaction) => {
        if (!(await lockUser(transaction, userId))) return null;
        const existingAddresses = await findAddresses(transaction, userId);
        const isDefault = address.isDefault || existingAddresses.length === 0;
        if (isDefault) {
          await transaction
            .update(addresses)
            .set({ isDefault: false })
            .where(eq(addresses.userId, userId));
        }

        const newAddress = { ...address, userId, isDefault };
        await transaction.insert(addresses).values(newAddress);
        const [created] = await findAddress(transaction, userId, newAddress.id);
        return created ?? null;
      });
    },

    async update(userId, addressId, changes) {
      return database.transaction(async (transaction) => {
        if (!(await lockUser(transaction, userId))) return null;
        const [existing] = await findAddress(transaction, userId, addressId);
        if (!existing) return null;

        const otherAddresses = (
          await findAddresses(transaction, userId)
        ).filter((address) => address.id !== addressId);
        const remainsDefault =
          existing.isDefault &&
          !otherAddresses.some((address) => address.isDefault);
        const isDefault = Boolean(changes.isDefault || remainsDefault);
        if (isDefault) {
          await transaction
            .update(addresses)
            .set({ isDefault: false })
            .where(eq(addresses.userId, userId));
        }

        await transaction
          .update(addresses)
          .set({ ...changes, isDefault })
          .where(
            and(eq(addresses.userId, userId), eq(addresses.id, addressId))
          );
        const [updated] = await findAddress(transaction, userId, addressId);
        return updated ?? null;
      });
    },

    async remove(userId, addressId) {
      return database.transaction(async (transaction) => {
        if (!(await lockUser(transaction, userId))) return false;
        const [existing] = await findAddress(transaction, userId, addressId);
        if (!existing) return false;

        await transaction
          .delete(addresses)
          .where(
            and(eq(addresses.userId, userId), eq(addresses.id, addressId))
          );
        if (existing.isDefault) {
          const [nextDefault] = await findAddresses(transaction, userId);
          if (nextDefault) {
            await transaction
              .update(addresses)
              .set({ isDefault: true })
              .where(
                and(
                  eq(addresses.userId, userId),
                  eq(addresses.id, nextDefault.id)
                )
              );
          }
        }
        return true;
      });
    },
  };
}
