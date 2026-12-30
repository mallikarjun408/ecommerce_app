import { useEffect, useRef, useState } from 'react';
import { loadDeliveryAddress, OrderError, saveDeliveryAddress, submitOrder } from '../api';
import type { CustomerUser } from '../auth';
import type { Cart } from '../cart';
import { emptyAddress, submitCheckout, validateCheckout } from '../checkout';
import { clearPendingOrder, newSubmissionId, readPendingOrder, savePendingOrder } from '../pending-order';
import type { DeliveryAddress, OrderConfirmation, OrderSubmission } from '../types';

type CheckoutOptions = {
  user: CustomerUser;
  cart: Cart;
  onConfirmed: (confirmation: OrderConfirmation) => void;
};

export function useCheckout({ user, cart, onConfirmed }: CheckoutOptions) {
  const [address, setAddress] = useState<DeliveryAddress>(() => emptyAddress(user.phoneNumber));
  const [saved] = useState(() => {
    try { return { pending: readPendingOrder(user.uid), error: null }; }
    catch { return { pending: null, error: 'The saved order attempt cannot be read. Contact the store before placing another order.' }; }
  });
  const [pending, setPending] = useState<OrderSubmission | null>(saved.pending);
  const [savedAddress, setSavedAddress] = useState<DeliveryAddress | null>(null);
  const [addressLoading, setAddressLoading] = useState(!saved.pending && !saved.error);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const [saveForFuture, setSaveForFuture] = useState(true);
  const [busy, setBusy] = useState(false);
  const [canDiscard, setCanDiscard] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);
  const submitting = useRef(false);
  const keepAddress = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (pending || saved.error) return;
    let active = true;
    setAddressLoading(true);
    setAddressError(null);
    void loadDeliveryAddress(user).then(value => {
      if (!active) return;
      setSavedAddress(value);
      if (value && !keepAddress.current) setAddress(value);
      keepAddress.current = false;
    }).catch(cause => {
      if (active) setAddressError(cause instanceof Error ? cause.message : 'Could not load your saved address.');
    }).finally(() => {
      if (active) setAddressLoading(false);
    });
    return () => { active = false; };
  }, [user, pending, saved.error, loadAttempt]);

  function review() {
    const validationError = validateCheckout(address, cart);
    setError(validationError);
    if (!validationError) setReviewing(true);
  }

  async function submit() {
    if (submitting.current) return;
    submitting.current = true;
    setError(null);
    setBusy(true);
    try {
      const confirmation = await submitCheckout({ pending, address, cart, saveForFuture }, {
        saveAddress: value => saveDeliveryAddress(user, value),
        newSubmissionId,
        savePending: order => savePendingOrder(user.uid, order),
        onPending: setPending,
        submitOrder: order => submitOrder(user, order),
        isActive: () => mounted.current,
      });
      if (confirmation && mounted.current) onConfirmed(confirmation);
    } catch (cause) {
      if (!mounted.current) return;
      setCanDiscard(cause instanceof OrderError && (cause.status === 400 || cause.status === 409));
      setError(cause instanceof Error ? cause.message : 'Could not submit the order.');
    } finally {
      submitting.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function discardRejectedOrder() {
    if (!pending) return;
    try {
      clearPendingOrder(user.uid);
      keepAddress.current = true;
      setAddress(pending.address);
      setPending(null);
      setReviewing(false);
      setCanDiscard(false);
      setError(null);
    } catch {
      setError('Could not clear the failed order attempt.');
    }
  }

  return {
    address, pending, savedAddress, addressLoading, addressError, reviewing,
    saveForFuture, busy, canDiscard, error, savedError: saved.error,
    retryAddress: () => setLoadAttempt(value => value + 1),
    newAddress: () => setAddress(emptyAddress(user.phoneNumber)),
    useSavedAddress: () => { if (savedAddress) setAddress(savedAddress); },
    updateAddress: (key: keyof DeliveryAddress, value: string) => setAddress(current => ({ ...current, [key]: value })),
    toggleSaveForFuture: () => setSaveForFuture(value => !value),
    review,
    submit,
    editDetails: () => { setReviewing(false); setError(null); },
    discardRejectedOrder,
  };
}
