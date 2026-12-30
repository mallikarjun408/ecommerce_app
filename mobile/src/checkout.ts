import type { Cart } from './cart';
import type { DeliveryAddress, OrderConfirmation, OrderSubmission } from './types';

export const deliveryAddressKeys = [
  'recipientName', 'phone', 'street', 'city', 'state', 'postalCode', 'country',
] as const satisfies readonly (keyof DeliveryAddress)[];

export function emptyAddress(phone: string | null): DeliveryAddress {
  return { recipientName: '', phone: phone ?? '', street: '', city: '', state: '', postalCode: '', country: '' };
}

export function validateCheckout(address: DeliveryAddress, cart: Cart): string | null {
  if (deliveryAddressKeys.some(key => !address[key].trim() || address[key].trim().length > 120)) {
    return 'Complete every delivery field (up to 120 characters each).';
  }
  if (!Object.keys(cart).length) return 'Your cart is empty.';
  return null;
}

type CheckoutSubmission = {
  pending: OrderSubmission | null;
  address: DeliveryAddress;
  cart: Cart;
  saveForFuture: boolean;
};

type SubmissionDependencies = {
  saveAddress: (address: DeliveryAddress) => Promise<unknown>;
  newSubmissionId: () => string;
  savePending: (order: OrderSubmission) => void;
  onPending: (order: OrderSubmission) => void;
  submitOrder: (order: OrderSubmission) => Promise<OrderConfirmation>;
  isActive: () => boolean;
};

export async function submitCheckout(
  input: CheckoutSubmission,
  dependencies: SubmissionDependencies,
): Promise<OrderConfirmation | null> {
  let order = input.pending;
  if (!order) {
    if (input.saveForFuture) {
      await dependencies.saveAddress(input.address);
      if (!dependencies.isActive()) return null;
    }
    order = {
      submissionId: dependencies.newSubmissionId(),
      address: input.address,
      items: Object.values(input.cart).map(item => ({ productId: item.product._id, quantity: item.quantity })),
    };
    dependencies.savePending(order);
    dependencies.onPending(order);
  }
  return dependencies.submitOrder(order);
}
