export function cookieBaseOptions() {
  return {
    path: '/',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    // In development, localhost ports are considered cross-site by browsers
    // Setting domain to 'localhost' allows cookies to work across ports
    domain: process.env.NODE_ENV === 'production' ? undefined : 'localhost',
  };
}
