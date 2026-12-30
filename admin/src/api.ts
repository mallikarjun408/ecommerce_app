// Composition root: the only place that knows which implementations the app uses.
import { AuthService } from './services/authService';
import { CatalogService } from './services/catalogService';
import { DashboardService } from './services/dashboardService';
import { FetchHttpClient, SessionTokenStore } from './services/http';
import { OrderService } from './services/orderService';
import { UserService } from './services/userService';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1/admin';
const SIGNED_OUT_EVENT = 'admin-signed-out';

const tokens = new SessionTokenStore(sessionStorage);

export function signOut() {
  tokens.clear();
  window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
}

export function onSignedOut(listener: () => void) {
  window.addEventListener(SIGNED_OUT_EVENT, listener);
  return () => window.removeEventListener(SIGNED_OUT_EVENT, listener);
}

const http = new FetchHttpClient(API_BASE_URL, tokens, signOut);

export const authService = new AuthService(http, tokens);
export const catalogService = new CatalogService(http);
export const dashboardService = new DashboardService(http);
export const orderService = new OrderService(http);
export const userService = new UserService(http);
