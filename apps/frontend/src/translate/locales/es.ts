export const es = {
  nav: {
    home: 'Inicio',
    formulaire: 'Formulario',
    about: 'Acerca de',
  },
  connection: {
    register: 'Registro',
    login: 'Iniciar sesión',
    logout: 'Cerrar sesión',
    profile: 'Perfil',
  },
  pages: {
    home: {
      title: 'ft_transcendence',
      welcome: 'Bienvenido',
      loading: 'Cargando...',
    },
    login: {
      title: 'Iniciar sesión',
      usernameLabel: 'Ingresa tu apodo:',
      passwordLabel: 'Ingresa tu contraseña:',
      submit: '¡Iniciar sesión!',
      success: '¡Éxito! Bienvenido {username}',
      error: 'Error: {message}',
    },
    register: {
      title: 'Registro',
      firstnameLabel: 'Ingresa tu nombre:',
      lastnameLabel: 'Ingresa tu apellido:',
      usernameLabel: 'Ingresa tu apodo:',
      passwordLabel: 'Ingresa tu contraseña:',
      emailLabel: 'Ingresa tu correo electrónico:',
      consentLabel: 'Acepto la {privacyLink}',
      consentRequired: 'Debe aceptar la política de privacidad para registrarse',
      consentError: 'Error al registrar el consentimiento: {message}',
      submit: '¡Registrarse!',
      success: '¡Éxito! Bienvenido {username}',
      error: 'Error: {message}',
    },
    about: {
      title: 'Acerca de',
      description: '¡Juego Pong creado por estudiantes de 42!',
    },
    notFound: {
      title: 'Página no encontrada',
      description: 'La página que buscas no existe.',
    },
    profil: {
      title: 'Perfil',
      tabs: {
        personalInformation: 'Información',
        changePassword: 'Contraseña',
        deleteAccount: 'Eliminar',
        sessions: 'Sesiones',
        dataExport: 'Exportar',
      },
      personalInformation: {
        firstnameLabel: 'Nombre',
        lastnameLabel: 'Apellido',
        usernameLabel: 'Nombre de usuario',
        emailLabel: 'Correo electrónico',
        submit: 'Guardar',
        success: 'Perfil actualizado exitosamente',
        error: 'Error: {message}',
      },
      changePassword: {
        oldPasswordLabel: 'Contraseña actual',
        newPasswordLabel: 'Nueva contraseña',
        newPasswordConfirmLabel: 'Confirmar nueva contraseña',
        submit: 'Guardar',
        success: 'Contraseña cambiada exitosamente',
        error: 'Error: {message}',
      },
      deleteAccount: {
        warning: 'Advertencia: Esta acción es irreversible',
        confirmation: 'Por favor ingrese su contraseña para confirmar la eliminación de la cuenta.',
        passwordLabel: 'Contraseña',
        submit: 'Eliminar cuenta',
        error: 'Error: {message}',
      },
      sessions: {
        title: 'Sesiones de conexión',
        currentSession: 'Sesión actual',
        revokeSession: 'Revocar',
        revokeAllOthers: 'Revocar todas las demás sesiones',
        noSessions: 'No hay sesiones activas',
        loading: 'Cargando sesiones...',
        error: 'Error: {message}',
        revokedSuccess: 'Sesión revocada exitosamente',
        createdAt: 'Creada el',
        expiresAt: 'Expira el',
        userAgent: 'Dispositivo',
      },
      dataExport: {
        title: 'Exportar mis datos',
        description: 'Descargue todos sus datos personales en formato JSON',
        exportButton: 'Exportar datos',
        exporting: 'Exportando...',
        exportSuccess: 'Datos exportados exitosamente',
        exportError: 'Error: {message}',
      },
    },
    privacy: {
      title: 'Política de Privacidad',
      translationDisclaimer:
        '⚠️ Esta traducción se genera automáticamente y puede contener errores. Solo la versión francesa es legalmente vinculante ya que el servicio es principalmente en francés.',
      sections: {
        introduction:
          'Esta política de privacidad describe cómo recopilamos, utilizamos y protegemos sus datos personales de acuerdo con el Reglamento General de Protección de Datos (RGPD).',
        dataCollection: {
          title: 'Datos Recopilados',
          intro: 'Recopilamos los siguientes datos cuando utiliza nuestro servicio:',
          items: JSON.stringify([
            'Datos de perfil: nombre, apellido, nombre de usuario, dirección de correo electrónico',
            'Datos de sesión: información sobre sus sesiones de inicio de sesión (fechas de creación, expiración, revocación)',
            'Datos de juego: historial de partidas, estadísticas (próximamente)',
            'Datos de comunicación: mensajes de chat (próximamente)',
          ]),
        },
        dataUsage: {
          title: 'Uso de los Datos',
          intro: 'Sus datos personales se utilizan para:',
          items: JSON.stringify([
            'Proporcionar y mejorar nuestros servicios',
            'Gestionar su cuenta y sesiones',
            'Garantizar la seguridad y prevenir fraudes',
            'Permitirle participar en juegos y chat',
            'Cumplir con nuestras obligaciones legales',
          ]),
        },
        userRights: {
          title: 'Sus Derechos (RGPD)',
          intro: 'De acuerdo con el RGPD, usted tiene los siguientes derechos:',
          items: JSON.stringify([
            'Derecho de acceso: Puede acceder a todos sus datos personales',
            'Derecho a la portabilidad de datos: Puede exportar sus datos en formato JSON a través de su perfil',
            'Derecho al olvido: Puede eliminar su cuenta y todos sus datos en cualquier momento',
            'Derecho de rectificación: Puede modificar su información personal en su perfil',
            'Derecho de oposición: Puede oponerse al procesamiento de sus datos',
            'Gestión de consentimientos: Puede gestionar sus consentimientos para el procesamiento de datos (función próximamente)',
          ]),
        },
        dataRetention: {
          title: 'Conservación de Datos',
          intro: 'Sus datos se conservan:',
          items: JSON.stringify([
            'Durante la duración de su cuenta activa',
            'Hasta que solicite su eliminación',
            'De acuerdo con las obligaciones legales aplicables',
          ]),
          outro:
            'Cuando se elimina su cuenta, todos sus datos personales se eliminan permanentemente, a menos que la ley requiera su conservación.',
        },
        contact: {
          title: 'Contacto',
          intro:
            'Para ejercer sus derechos o para cualquier pregunta sobre esta política de privacidad, puede:',
          items: JSON.stringify([
            'Utilizar las funciones disponibles en su perfil (exportación de datos, eliminación de cuenta)',
            'Contactarnos directamente a través de los canales de soporte disponibles',
          ]),
        },
      },
    },
  },
  common: {
    error: 'Error: {message}',
  },
  footer: {
    about: 'Acerca de',
    privacyPolicy: 'Política de Privacidad',
    licensing: 'Licencia',
  },
};
