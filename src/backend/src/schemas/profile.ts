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

export const changePasswordSchema = {
  body: {
    type: 'object',
    required: ['oldPassword', 'newPassword', 'newPasswordConfirm'],
    properties: {
      oldPassword: { type: 'string', minLength: 1 },
      newPassword: {
        type: 'string',
        minLength: 12,
        maxLength: 128,
        pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&]).+$',
      },
      newPasswordConfirm: {
        type: 'string',
        minLength: 12,
        maxLength: 128,
        pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&]).+$',
      },
    },
    additionalProperties: false,
  },
};

export const deleteAccountSchema = {
  body: {
    type: 'object',
    required: ['password'],
    properties: {
      password: { type: 'string', minLength: 1 },
    },
    additionalProperties: false,
  },
};
