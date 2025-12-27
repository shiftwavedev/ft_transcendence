/**
 * API Base URL configuration
 *
 * Can be configured via environment variable VITE_API_BASE.
 * Falls back to http://localhost:8000 if not set
 */
export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';
