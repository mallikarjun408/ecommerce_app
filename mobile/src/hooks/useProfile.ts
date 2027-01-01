import { useCallback, useEffect, useState } from 'react';
import { loadProfile, saveProfile } from '../account';
import type { CustomerUser } from '../auth';
import type { CustomerProfile } from '../types';

type Loaded = { uid: string; profile: CustomerProfile | null; failed: boolean };

export function useProfile(user: CustomerUser | null) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!user) { setLoaded(null); return; }
    let active = true;
    loadProfile(user).then(
      profile => { if (active) setLoaded({ uid: user.uid, profile, failed: false }); },
      () => { if (active) setLoaded({ uid: user.uid, profile: null, failed: true }); },
    );
    return () => { active = false; };
  }, [user]);

  const save = useCallback(async (profile: CustomerProfile) => {
    if (!user) return;
    const saved = await saveProfile(user, profile);
    setLoaded({ uid: user.uid, profile: saved, failed: false });
  }, [user]);

  // Never show one customer's profile to the next one who signs in.
  const current = loaded && loaded.uid === user?.uid ? loaded : null;
  // Mobile-number accounts have no name from the sign-in provider.
  const nameless = !!user?.phoneNumber && !user.displayName;

  return {
    profile: current?.profile ?? null,
    checkingName: nameless && !current,
    // If the profile could not be loaded, do not block the app by asking again.
    needsName: nameless && !!current && !current.failed && !current.profile,
    save,
  };
}
