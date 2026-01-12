import type { GdprExportResponse, JwtPayload } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';

import { exportAllUserData } from '../utils/gdpr-export.js';

export async function registerGdprRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get<{ Reply: GdprExportResponse }>(
    '/api/gdpr/export',
    { onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const userId = (request.user as JwtPayload).id;

      try {
        const exportData = exportAllUserData(userId, fastify.betterSqlite3);

        return reply.send({
          statusCode: 200,
          message: 'Data exported successfully',
          data: exportData,
        });
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({
          statusCode: 500,
          error: 'Internal server error',
        });
      }
    }
  );
}
