import type { JwtPayload } from '@ft-transcendence/shared-types';
import { errorResponseSchema, gdprExportResponseSchema } from '@ft-transcendence/shared-types';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import { exportAllUserData } from '../utils/gdpr-export.js';

export async function registerGdprRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/api/gdpr/export',
    {
      onRequest: [fastify.authenticate],
      schema: {
        response: {
          200: gdprExportResponseSchema,
          401: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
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
          error: 'Internal Server Error',
          message: 'Failed to export user data',
        });
      }
    }
  );
}
