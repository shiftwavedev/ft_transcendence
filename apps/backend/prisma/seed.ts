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
          gamesPlayed: 15,
          gamesWon: 10,
          gamesLost: 5,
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
          gamesPlayed: 8,
          gamesWon: 2,
          gamesLost: 6,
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
          gamesPlayed: 5,
          gamesWon: 5,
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

  console.log("[INFO] Création de l'historique des parties...");

  const gameCount = await prisma.games.count({ where: { roomName: 'Demo Match 1' } });

  if (gameCount === 0) {
    const now = Date.now();
    await prisma.games.create({
      data: {
        roomId: crypto.randomUUID(),
        roomName: 'Demo Match 1',
        mode: '1v1',
        visibility: 'public',
        status: 'finished',
        winnerId: alice.id, // Alice gagne
        createdAtMs: now - 3600000,
        startedAtMs: now - 3590000,
        endedAtMs: now - 3400000,
        players: {
          create: [
            { userId: alice.id, symbol: 'X', joinedAtMs: now - 3600000 },
            { userId: bob.id, symbol: 'O', joinedAtMs: now - 3595000 },
          ],
        },
      },
    });

    // Match 2: Bob vs Charlie (1v1) - Charlie gagne
    await prisma.games.create({
      data: {
        roomId: crypto.randomUUID(),
        roomName: 'Demo Match 2',
        mode: '1v1',
        visibility: 'public',
        status: 'finished',
        winnerId: charlie.id, // Charlie gagne
        createdAtMs: now - 7200000,
        startedAtMs: now - 7190000,
        endedAtMs: now - 7000000,
        players: {
          create: [
            { userId: bob.id, symbol: 'X', joinedAtMs: now - 7200000 },
            { userId: charlie.id, symbol: 'O', joinedAtMs: now - 7195000 },
          ],
        },
      },
    });
  }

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
