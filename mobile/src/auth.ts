export type CustomerUser = {
  uid: string;
  displayName?: string | null;
  email: string | null;
  phoneNumber: string | null;
  getIdToken: () => Promise<string>;
};

const unavailable = () => Promise.reject(new Error('Customer sign-in is currently available only in the web preview. Native setup is required.'));
export function observeCustomer(_next: (user: CustomerUser | null) => void, error: (message: string) => void): () => void {
  error('Customer sign-in is currently available only in the web preview. Native setup is required.');
  return () => {};
}
export const signInWithGoogle = unavailable;
export const sendPhoneCode = (_phone: string) => unavailable();
export const confirmPhoneCode = (_code: string) => unavailable();
export const signOutCustomer = unavailable;
export function clearPhoneVerifier() {}
