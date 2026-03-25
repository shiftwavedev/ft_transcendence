import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const databaseUrl = process.env.DATABASE_URL || 'file:./prisma/db.sqlite';
const adapter = new PrismaLibSql({ url: databaseUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('[INFO] Démarrage du seed (insertion de données de démonstration)...');

  const seedPassword = process.env.SEED_PASSWORD;
  if (!seedPassword) {
    console.error(
      "[FATAL] La variable d'environnement SEED_PASSWORD n'est pas définie. Veuillez l'ajouter dans votre fichier .env pour exécuter le seeder."
    );
    process.exit(1);
  }

  const password = await bcrypt.hash(seedPassword, 12);

  console.log('[INFO] Création des utilisateurs...');

  const alice = await prisma.users.upsert({
    where: { username: 'alice' },
    update: {},
    create: {
      username: 'alice',
      email: 'alice@example.com',
      firstname: 'Alice',
      lastname: 'Wonderland',
      password,
      role: 'user',
      language: 'fr',
      PlayerStats: {
        create: {
          gamesPlayed: 0,
          gamesWon: 0,
          gamesLost: 0,
        },
      },
    },
  });

  const bob = await prisma.users.upsert({
    where: { username: 'bob' },
    update: {},
    create: {
      username: 'bob',
      email: 'bob@example.com',
      firstname: 'Bob',
      lastname: 'Builder',
      password,
      role: 'user',
      language: 'en',
      PlayerStats: {
        create: {
          gamesPlayed: 0,
          gamesWon: 0,
          gamesLost: 0,
        },
      },
    },
  });

  const charlie = await prisma.users.upsert({
    where: { username: 'charlie' },
    update: {},
    create: {
      username: 'charlie',
      email: 'charlie@example.com',
      firstname: 'Charlie',
      lastname: 'Chaplin',
      password,
      role: 'user',
      language: 'en',
      PlayerStats: {
        create: {
          gamesPlayed: 0,
          gamesWon: 0,
          gamesLost: 0,
        },
      },
    },
  });

  console.log('[INFO] Création des amitiés...');

  const friendship1 = await prisma.friendships.findFirst({
    where: { requesterId: alice.id, addresseeId: bob.id },
  });
  if (!friendship1) {
    await prisma.friendships.create({
      data: {
        requesterId: alice.id,
        addresseeId: bob.id,
        status: 'accepted',
        createdAtMs: Date.now() - 1000000,
        updatedAtMs: Date.now(),
      },
    });
  }

  const friendship2 = await prisma.friendships.findFirst({
    where: { requesterId: bob.id, addresseeId: charlie.id },
  });
  if (!friendship2) {
    await prisma.friendships.create({
      data: {
        requesterId: bob.id,
        addresseeId: charlie.id,
        status: 'pending',
        createdAtMs: Date.now() - 500000,
      },
    });
  }

  console.log("[INFO] Création de l'historique des parties et mise à jour des stats...");

  const gameCount = await prisma.games.count();

  if (gameCount === 0) {
    const now = Date.now();
    const oneDay = 86400000;
    const stats: Record<number, { played: number; won: number; lost: number }> = {
      [alice.id]: { played: 0, won: 0, lost: 0 },
      [bob.id]: { played: 0, won: 0, lost: 0 },
      [charlie.id]: { played: 0, won: 0, lost: 0 },
    };

    const createMatch = async (
      name: string,
      player1Id: number,
      player2Id: number,
      winnerId: number,
      timeOffsetMs: number
    ) => {
      await prisma.games.create({
        data: {
          roomId: crypto.randomUUID(),
          roomName: name,
          mode: '1v1',
          visibility: 'public',
          status: 'finished',
          winnerId,
          createdAtMs: now - timeOffsetMs,
          startedAtMs: now - timeOffsetMs + 10000,
          endedAtMs: now - timeOffsetMs + 120000, // 2 min games
          players: {
            create: [
              { userId: player1Id, symbol: 'X', joinedAtMs: now - timeOffsetMs },
              { userId: player2Id, symbol: 'O', joinedAtMs: now - timeOffsetMs + 5000 },
            ],
          },
        },
      });

      const loserId = winnerId === player1Id ? player2Id : player1Id;

      stats[winnerId].played++;
      stats[winnerId].won++;

      stats[loserId].played++;
      stats[loserId].lost++;
    };

    // 10 matchs Alice vs Bob (Alice en gagne 7, Bob 3)
    for (let i = 0; i < 7; i++) {
      await createMatch(
        `Alice vs Bob - Match ${i + 1}`,
        alice.id,
        bob.id,
        alice.id,
        oneDay * 30 - i * 3600000
      );
    }
    for (let i = 0; i < 3; i++) {
      await createMatch(
        `Alice vs Bob - Match ${i + 8}`,
        alice.id,
        bob.id,
        bob.id,
        oneDay * 20 - i * 3600000
      );
    }

    // 8 matchs Alice vs Charlie (Alice en gagne 3, Charlie 5)
    for (let i = 0; i < 3; i++) {
      await createMatch(
        `Alice vs Charlie - Match ${i + 1}`,
        alice.id,
        charlie.id,
        alice.id,
        oneDay * 15 - i * 3600000
      );
    }
    for (let i = 0; i < 5; i++) {
      await createMatch(
        `Alice vs Charlie - Match ${i + 4}`,
        alice.id,
        charlie.id,
        charlie.id,
        oneDay * 10 - i * 3600000
      );
    }

    // 5 matchs Bob vs Charlie (Bob en gagne 2, Charlie 3)
    for (let i = 0; i < 2; i++) {
      await createMatch(
        `Bob vs Charlie - Match ${i + 1}`,
        bob.id,
        charlie.id,
        bob.id,
        oneDay * 5 - i * 3600000
      );
    }
    for (let i = 0; i < 3; i++) {
      await createMatch(
        `Bob vs Charlie - Match ${i + 3}`,
        bob.id,
        charlie.id,
        charlie.id,
        oneDay * 2 - i * 3600000
      );
    }

    // Update real stats in DB
    for (const userId of [alice.id, bob.id, charlie.id]) {
      await prisma.playerStats.update({
        where: { userId },
        data: {
          gamesPlayed: stats[userId].played,
          gamesWon: stats[userId].won,
          gamesLost: stats[userId].lost,
        },
      });
    }
  }

  console.log('[INFO] Évaluation et déblocage des succès (Achievements)...');
  const { checkAndUnlock } = await import('../src/services/achievements.js');
  await checkAndUnlock(alice.id, prisma);
  await checkAndUnlock(bob.id, prisma);
  await checkAndUnlock(charlie.id, prisma);

  console.log('[PASS] Seed terminé avec succès ! Vous avez maintenant des utilisateurs de test.');
  console.log('Comptes créés :');
  console.log('- alice (mot de passe défini dans SEED_PASSWORD)');
  console.log('- bob (mot de passe défini dans SEED_PASSWORD)');
  console.log('- charlie (mot de passe défini dans SEED_PASSWORD)');
}

main()
  .catch((e) => {
    console.error('[FAIL] Erreur lors du seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
