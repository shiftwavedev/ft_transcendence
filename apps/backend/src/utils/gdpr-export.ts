import type {
  ConsentExport,
  FriendsExport,
  GdprExportData,
  SessionExport,
  MessagesExport,
  UserProfileExport,
} from '@ft-transcendence/shared-types';

import type { PrismaClient } from '../generated/prisma/client.js';

import { decryptMessage } from './crypto.js';

export async function exportUserProfile(
  userId: number,
  prisma: PrismaClient
): Promise<UserProfileExport> {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstname: true,
      lastname: true,
      username: true,
      email: true,
      avatar: true,
    },
  });

  if (!user) {
    throw new Error('User not found');
  }

  return {
    id: user.id,
    firstname: user.firstname,
    lastname: user.lastname,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
  };
}

export async function exportSessions(
  userId: number,
  prisma: PrismaClient
): Promise<SessionExport[]> {
  const sessions = await prisma.refreshSessions.findMany({
    where: { userId },
    select: {
      id: true,
      createdAtMs: true,
      expiresAtMs: true,
      revokedAtMs: true,
    },
    orderBy: {
      createdAtMs: 'desc',
    },
  });

  const now = Date.now();

  return sessions.map((session) => ({
    id: session.id,
    createdAtMs: session.createdAtMs,
    expiresAtMs: session.expiresAtMs,
    revokedAtMs: session.revokedAtMs,
    isActive: session.revokedAtMs === null && session.expiresAtMs > now,
  }));
}

export async function exportConsents(
  userId: number,
  prisma: PrismaClient
): Promise<ConsentExport[]> {
  const consents = await prisma.userConsents.findMany({
    where: { userId },
    select: {
      id: true,
      consentGiven: true,
      consentDate: true,
    },
    orderBy: {
      consentDate: 'desc',
    },
  });

  return consents.map((consent) => ({
    id: consent.id,
    consentGiven: consent.consentGiven === 1,
    consentDate: consent.consentDate,
  }));
}

export async function exportFriends(
  userId: number,
  prisma: PrismaClient
): Promise<FriendsExport[]> {
  // Load friendships with related user data in a single query - fixes N+1 problem!
  const friendships = await prisma.friendships.findMany({
    where: {
      OR: [{ requesterId: userId }, { addresseeId: userId }],
      status: 'accepted',
    },
    include: {
      requester: {
        select: {
          id: true,
          username: true,
        },
      },
      addressee: {
        select: {
          id: true,
          username: true,
        },
      },
    },
    orderBy: {
      createdAtMs: 'desc',
    },
  });

  return friendships.map((friendship) => {
    // Determine which user is the friend (not the current user)
    const friend = friendship.requesterId === userId ? friendship.addressee : friendship.requester;

    return {
      username: friend.username,
    };
  });
}

export async function exportMessages(
  userId: number,
  prisma: PrismaClient
): Promise<MessagesExport[]> {
  const messages = await prisma.messages.findMany({
    where: { senderId: userId },
    select: {
      id: true,
      senderId: true,
      content: true,
      createdAtMs: true,
    },
    orderBy: {
      createdAtMs: 'desc',
    },
  });

  return messages.map((message) => ({
    message: decryptMessage(message.content),
    createdAtMs: message.createdAtMs,
  }));
}

export async function exportAllUserData(
  userId: number,
  prisma: PrismaClient
): Promise<GdprExportData> {
  const profile = await exportUserProfile(userId, prisma);
  const sessions = await exportSessions(userId, prisma);
  const friends = await exportFriends(userId, prisma);
  const messages = await exportMessages(userId, prisma);
  const consents = await exportConsents(userId, prisma);

  return {
    exportedAt: new Date().toISOString(),
    userId,
    profile,
    sessions,
    friends,
    messages,
    consents,
  };
}
