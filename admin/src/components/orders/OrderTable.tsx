import { orderStatuses, paymentStatuses, type Order, type OrderStatus, type PaymentStatus } from '../../types';
import { StatusSelect } from './StatusSelect';

type Props = {
  orders: Order[];
  updating: string | null;
  onStatusChange: (id: string, status: OrderStatus) => void;
  onPaymentStatusChange: (id: string, status: PaymentStatus) => void;
};

function customerName(order: Order) {
  return order.user ? `${order.user.firstName} ${order.user.lastName}` : order.customerEmail || order.customerPhone || order.shippingAddress?.recipientName || 'Guest';
}

function OrderDetails({ order }: { order: Order }) {
  const address = order.shippingAddress;
  return (
    <details>
      <summary>Order details</summary>
      {order.items?.map((item, index) => <small key={`${item.productName}-${index}`}>{item.productName}: {item.quantity} {item.unit} · ${Number(item.total).toFixed(2)}</small>)}
      {address && <small>Deliver to: {[address.recipientName, address.phone, address.street, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(', ')}</small>}
    </details>
  );
}

export function OrderTable({ orders, updating, onStatusChange, onPaymentStatusChange }: Props) {
  return (
    <div className="table-scroll"><table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Order status</th></tr></thead><tbody>{orders.map(order => (
      <tr key={order._id}>
        <td><strong>#{order.orderNumber}</strong><small>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : ''}</small><OrderDetails order={order} /></td>
        <td>{customerName(order)}</td>
        <td>${Number(order.total).toFixed(2)}</td>
        <td><StatusSelect label={`Payment status for order ${order.orderNumber}`} value={order.paymentStatus} options={paymentStatuses} disabled={updating === order._id} onChange={status => onPaymentStatusChange(order._id, status)} /></td>
        <td><StatusSelect label={`Status for order ${order.orderNumber}`} value={order.status} options={orderStatuses} disabled={updating === order._id} onChange={status => onStatusChange(order._id, status)} /></td>
      </tr>
    ))}</tbody></table></div>
  );
}
