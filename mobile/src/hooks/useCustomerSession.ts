import { useEffect, useRef, useState } from 'react';
import { observeCustomer, signOutCustomer, type CustomerUser } from '../auth';

export function useCustomerSession(onChange: (user: CustomerUser | null) => void) {
  const [user, setUser] = useState<CustomerUser | null>(null);
  const currentUser = useRef<CustomerUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => observeCustomer(next => {
    currentUser.current = next;
    setUser(next);
    setLoading(false);
    setError(null);
    onChange(next);
  }, message => { setLoading(false); setError(message); }), [onChange]);

  function signOut() {
    setError(null);
    void signOutCustomer().catch(cause => setError(cause instanceof Error ? cause.message : 'Could not sign out.'));
  }

  return { user, currentUser, loading, error, signOut };
}
