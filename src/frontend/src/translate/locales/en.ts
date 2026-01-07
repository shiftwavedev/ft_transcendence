export const en = {
  nav: {
    home: 'Home',
    formulaire: 'Form',
    about: 'About',
  },
  connection: {
    register: 'Sign up',
    login: 'Sign in',
    logout: 'Sign out',
    profile: 'Profile',
  },
  pages: {
    home: {
      title: 'ft_transcendence',
      welcome: 'Welcome',
      loading: 'Loading...',
    },
    login: {
      title: 'Sign in',
      usernameLabel: 'Enter your username:',
      passwordLabel: 'Enter your password:',
      submit: 'Sign in',
      success: 'Success! Welcome {username}',
      error: 'Error: {message}',
    },
    register: {
      title: 'Sign up',
      firstnameLabel: 'Enter your first name:',
      lastnameLabel: 'Enter your last name:',
      usernameLabel: 'Enter your username:',
      passwordLabel: 'Enter your password:',
      emailLabel: 'Enter your email:',
      consentLabel: 'I accept the {privacyLink}',
      consentRequired: 'You must accept the privacy policy to register',
      consentError: 'Error recording consent: {message}',
      submit: 'Sign up',
      success: 'Success! Welcome {username}',
      error: 'Error: {message}',
    },
    about: {
      title: 'About',
      description: 'Pong game made by 42 students !',
    },
    notFound: {
      title: 'Page Not Found',
      description: 'The page you are looking for does not exist.',
    },
    profil: {
      title: 'Profile',
      tabs: {
        personalInformation: 'Personal Info',
        changePassword: 'Change Password',
        deleteAccount: 'Delete Account',
        sessions: 'Sessions',
        dataExport: 'Data Export',
      },
      personalInformation: {
        firstnameLabel: 'First name',
        lastnameLabel: 'Last name',
        usernameLabel: 'Username',
        emailLabel: 'Email',
        submit: 'Save',
        success: 'Profile updated successfully',
        error: 'Error: {message}',
      },
      changePassword: {
        oldPasswordLabel: 'Old Password',
        newPasswordLabel: 'New Password',
        newPasswordConfirmLabel: 'Confirm New Password',
        submit: 'Save',
        success: 'Password changed successfully',
        error: 'Error: {message}',
      },
      deleteAccount: {
        warning: 'Warning: This action is irreversible',
        confirmation: 'Please enter your password to confirm account deletion.',
        passwordLabel: 'Password',
        submit: 'Delete Account',
        error: 'Error: {message}',
      },
      sessions: {
        title: 'Active Sessions',
        currentSession: 'Current Session',
        revokeSession: 'Revoke',
        revokeAllOthers: 'Revoke All Other Sessions',
        noSessions: 'No active sessions',
        loading: 'Loading sessions...',
        error: 'Error: {message}',
        revokedSuccess: 'Session revoked successfully',
        createdAt: 'Created on',
        expiresAt: 'Expires on',
        userAgent: 'Device',
      },
      dataExport: {
        title: 'Export My Data',
        description: 'Download all your personal data in JSON format',
        exportButton: 'Export Data',
        exporting: 'Exporting...',
        exportSuccess: 'Data exported successfully',
        exportError: 'Error: {message}',
      },
    },
    privacy: {
      title: 'Privacy Policy',
      translationDisclaimer:
        '⚠️ This translation is automatically generated and may contain errors. Only the French version is legally binding as the service is primarily in French.',
      sections: {
        introduction:
          'This privacy policy describes how we collect, use, and protect your personal data in accordance with the General Data Protection Regulation (GDPR).',
        dataCollection: {
          title: 'Data Collected',
          intro: 'We collect the following data when you use our service:',
          items: JSON.stringify([
            'Profile data: first name, last name, username, email address',
            'Session data: information about your login sessions (creation dates, expiration, revocation)',
            'Game data: match history, statistics (coming soon)',
            'Communication data: chat messages (coming soon)',
          ]),
        },
        dataUsage: {
          title: 'Data Usage',
          intro: 'Your personal data is used to:',
          items: JSON.stringify([
            'Provide and improve our services',
            'Manage your account and sessions',
            'Ensure security and prevent fraud',
            'Allow you to participate in games and chat',
            'Comply with our legal obligations',
          ]),
        },
        userRights: {
          title: 'Your Rights (GDPR)',
          intro: 'In accordance with GDPR, you have the following rights:',
          items: JSON.stringify([
            'Right of access: You can access all your personal data',
            'Right to data portability: You can export your data in JSON format via your profile',
            'Right to erasure: You can delete your account and all your data at any time',
            'Right to rectification: You can modify your personal information in your profile',
            'Right to object: You can object to the processing of your data',
            'Consent management: You can manage your consents for data processing (feature coming soon)',
          ]),
        },
        dataRetention: {
          title: 'Data Retention',
          intro: 'Your data is retained:',
          items: JSON.stringify([
            'For the duration of your active account',
            'Until you request its deletion',
            'In accordance with applicable legal obligations',
          ]),
          outro:
            'When your account is deleted, all your personal data is permanently deleted, unless the law requires its retention.',
        },
        contact: {
          title: 'Contact',
          intro:
            'To exercise your rights or for any questions regarding this privacy policy, you can:',
          items: JSON.stringify([
            'Use the features available in your profile (data export, account deletion)',
            'Contact us directly via available support channels',
          ]),
        },
      },
    },
  },
  common: {
    error: 'Error: {message}',
  },
  footer: {
    about: 'About',
    privacyPolicy: 'Privacy Policy',
    licensing: 'Licensing',
  },
};
