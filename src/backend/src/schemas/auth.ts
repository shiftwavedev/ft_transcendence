export const loginSchema = {
  body: {
    type: 'object',
    required: ['username', 'password'],
    properties: {
      username: { type: 'string', minLength: 1 },
      password: { type: 'string', minLength: 1 },
    },
    additionalProperties: false,
  },
};

export const registerSchema = {
  body: {
    type: 'object',
    required: ['firstname', 'lastname', 'username', 'password', 'email', 'consentPrivacyPolicy'],
    properties: {
      firstname: { type: 'string', minLength: 1, maxLength: 50 },
      lastname: { type: 'string', minLength: 1, maxLength: 50 },
      username: { type: 'string', minLength: 3, maxLength: 30 },
      password: {
        type: 'string',
        minLength: 12,
        maxLength: 128,
        pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&]).+$',
      },
      email: { type: 'string', format: 'email', maxLength: 255 },
      consentPrivacyPolicy: { type: 'boolean', const: true },
    },
    additionalProperties: false,
  },
};
