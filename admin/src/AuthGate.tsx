import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { authService, onSignedOut } from './api';
import { LoginPage } from './components/auth/LoginPage';

export default function AuthGate({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(() => authService.isSignedIn());
  const handleSignedIn = useCallback(() => setSignedIn(true), []);

  useEffect(() => onSignedOut(() => setSignedIn(false)), []);

  return signedIn ? <>{children}</> : <LoginPage onSignedIn={handleSignedIn} />;
}
