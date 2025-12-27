export const editProfileSchema = {
  body: {
    type: 'object',
    properties: {
      firstname: { type: 'string', minLength: 1, maxLength: 50 },
      lastname: { type: 'string', minLength: 1, maxLength: 50 },
      username: { type: 'string', minLength: 3, maxLength: 30 },
      email: { type: 'string', format: 'email', maxLength: 255 },
    },
    additionalProperties: false,
  },
};
