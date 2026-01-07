export const fr = {
  nav: {
    home: 'Accueil',
    formulaire: 'Formulaire',
    about: 'À propos',
  },
  connection: {
    register: 'Inscription',
    login: 'Connexion',
    logout: 'Déconnexion',
    profile: 'Profil',
  },
  pages: {
    home: {
      title: 'ft_transcendence',
      welcome: 'Bienvenue',
      loading: 'Chargement...',
    },
    login: {
      title: 'Connexion',
      usernameLabel: 'Entrez votre pseudo :',
      passwordLabel: 'Entrez votre mot de passe :',
      submit: 'Se connecter !',
      success: 'Succès ! Bienvenue {username}',
      error: 'Erreur : {message}',
    },
    register: {
      title: 'Enregistrement',
      firstnameLabel: 'Entrez votre prenom :',
      lastnameLabel: 'Entrez votre nom :',
      usernameLabel: 'Entrez votre pseudo :',
      passwordLabel: 'Entrez votre mot de passe :',
      emailLabel: 'Entrez votre email :',
      consentLabel: "J'accepte la {privacyLink}",
      consentRequired: 'Vous devez accepter la politique de confidentialité pour vous inscrire',
      consentError: "Erreur lors de l'enregistrement du consentement : {message}",
      submit: "S'enregister !",
      success: 'Succès ! Bienvenue {username}',
      error: 'Erreur : {message}',
    },
    about: {
      title: 'À propos',
      description: 'Jeu Pong créé par des étudiants de 42 !',
    },
    notFound: {
      title: 'Page non trouvée',
      description: "La page que vous recherchez n'existe pas.",
    },
    profil: {
      title: 'Profil',
      tabs: {
        personalInformation: 'Informations',
        changePassword: 'Mot de passe',
        deleteAccount: 'Supprimer',
        sessions: 'Sessions',
        dataExport: 'Export',
      },
      personalInformation: {
        firstnameLabel: 'Prénom',
        lastnameLabel: 'Nom',
        usernameLabel: 'Pseudo',
        emailLabel: 'Email',
        submit: 'Enregistrer',
        success: 'Profil mis à jour avec succès',
        error: 'Erreur : {message}',
      },
      changePassword: {
        oldPasswordLabel: 'Ancien mot de passe',
        newPasswordLabel: 'Nouveau mot de passe',
        newPasswordConfirmLabel: 'Confirmer le nouveau mot de passe',
        submit: 'Enregistrer',
        success: 'Mot de passe modifié avec succès',
        error: 'Erreur : {message}',
      },
      deleteAccount: {
        warning: 'Attention : Cette action est irréversible',
        confirmation: 'Veuillez entrer votre mot de passe pour confirmer la suppression du compte.',
        passwordLabel: 'Mot de passe',
        submit: 'Supprimer le compte',
        error: 'Erreur : {message}',
      },
      sessions: {
        title: 'Sessions de connexion',
        currentSession: 'Session actuelle',
        revokeSession: 'Révoquer',
        revokeAllOthers: 'Révoquer toutes les autres sessions',
        noSessions: 'Aucune session active',
        loading: 'Chargement des sessions...',
        error: 'Erreur : {message}',
        revokedSuccess: 'Session révoquée avec succès',
        createdAt: 'Créée le',
        expiresAt: 'Expire le',
        userAgent: 'Appareil',
      },
      dataExport: {
        title: 'Export de mes données',
        description: 'Téléchargez toutes vos données personnelles au format JSON',
        exportButton: 'Exporter les données',
        exporting: 'Export en cours...',
        exportSuccess: 'Données exportées avec succès',
        exportError: 'Erreur : {message}',
      },
    },
    privacy: {
      title: 'Politique de Confidentialité',
      translationDisclaimer: '',
      sections: {
        introduction:
          'Cette politique de confidentialité décrit comment nous collectons, utilisons et protégeons vos données personnelles conformément au Règlement Général sur la Protection des Données (RGPD).',
        dataCollection: {
          title: 'Données Collectées',
          intro: 'Nous collectons les données suivantes lorsque vous utilisez notre service :',
          items: JSON.stringify([
            'Données de profil : prénom, nom, pseudonyme, adresse e-mail',
            'Données de session : informations sur vos sessions de connexion (dates de création, expiration, révocation)',
            'Données de jeu : historique des matchs, statistiques (à venir)',
            'Données de communication : messages dans le chat (à venir)',
          ]),
        },
        dataUsage: {
          title: 'Utilisation des Données',
          intro: 'Vos données personnelles sont utilisées pour :',
          items: JSON.stringify([
            'Fournir et améliorer nos services',
            'Gérer votre compte et vos sessions',
            'Assurer la sécurité et prévenir les fraudes',
            'Vous permettre de participer aux jeux et au chat',
            'Respecter nos obligations légales',
          ]),
        },
        userRights: {
          title: 'Vos Droits (RGPD)',
          intro: 'Conformément au RGPD, vous disposez des droits suivants :',
          items: JSON.stringify([
            "Droit d'accès : Vous pouvez accéder à toutes vos données personnelles",
            'Droit à la portabilité : Vous pouvez exporter vos données au format JSON via votre profil',
            "Droit à l'effacement : Vous pouvez supprimer votre compte et toutes vos données à tout moment",
            'Droit de rectification : Vous pouvez modifier vos informations personnelles dans votre profil',
            "Droit d'opposition : Vous pouvez vous opposer au traitement de vos données",
            'Gestion des consentements : Vous pouvez gérer vos consentements pour le traitement des données (fonctionnalité à venir)',
          ]),
        },
        dataRetention: {
          title: 'Conservation des Données',
          intro: 'Vos données sont conservées :',
          items: JSON.stringify([
            'Pendant la durée de votre compte actif',
            "Jusqu'à ce que vous demandiez leur suppression",
            'Conformément aux obligations légales applicables',
          ]),
          outro:
            'Lors de la suppression de votre compte, toutes vos données personnelles sont supprimées de manière permanente, sauf si la loi exige leur conservation.',
        },
        contact: {
          title: 'Contact',
          intro:
            'Pour exercer vos droits ou pour toute question concernant cette politique de confidentialité, vous pouvez :',
          items: JSON.stringify([
            'Utiliser les fonctionnalités disponibles dans votre profil (export de données, suppression de compte)',
            'Nous contacter directement via les canaux de support disponibles',
          ]),
        },
      },
    },
  },
  common: {
    error: 'Erreur : {message}',
  },
  footer: {
    about: 'À propos',
    privacyPolicy: 'Politique de Confidentialité',
    licensing: 'Licence',
  },
};
