/// <reference types="vite/client" />

// Empty in local development, where Vite proxies /api to the backend.
export const API_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
