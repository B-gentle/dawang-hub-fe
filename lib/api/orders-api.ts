import { fetcher } from "./fetcher";

export interface ShippingAddressPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  streetAddress: string;
  city: string;
  state: string;
}

export interface OrderItemPayload {
  productId: string;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

export interface CreateOrderPayload {
  shippingAddress: ShippingAddressPayload;
  items?: OrderItemPayload[];
  paymentIntentId?: string;
  vendorId?: string;
  couponCode?: string;
}

/**
 * @deprecated Legacy Paystack initialization response. Use `InitializeMonnifyResponse` from `@/lib/api/payments-api` instead.
 */
export interface InitializePaymentResponse {
  authorization_url: string;
  access_code: string;
  reference: string;
}

/**
 * @deprecated Legacy Paystack verification response. Use `VerifyMonnifyResponse` from `@/lib/api/payments-api` instead.
 */
export interface VerifyPaymentResponse {
  status: string;
  reference: string;
  orderId?: string;
}

export interface OrderItemResponse {
  id: string;
  productName: string;
  unitPrice: number;
  vendorUnitPrice?: number;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
  product?: {
    id: string;
    images?: string[];
  } | null;
}

export interface ShipmentCheckpoint {
  location: string;
  status: string;
  note?: string;
  updatedBy: "VENDOR" | "ADMIN" | "SYSTEM" | "CUSTOMER";
  timestamp: string;
}

export type OrderStatusFilter =
  | "PENDING"
  | "PAID"
  | "SHIPPED"
  | "AWAITING_CONFIRMATION"
  | "DELIVERED"
  | "DISPUTED"
  | "CANCELLED";

export interface OrderResponse {
  id: string;
  checkoutGroupId?: string | null;
  totalAmount: number;
  shippingFee?: number;
  vendorPayoutAmount?: number;
  couponCode?: string | null;
  couponApplied?: number;
  escrowCredited?: boolean;
  escrowReleased?: boolean;
  status: string;
  shippingAddress: ShippingAddressPayload;
  items?: OrderItemResponse[];
  courierName?: string;
  trackingNumber?: string;
  currentLocation?: string;
  trackingHistory?: ShipmentCheckpoint[];
  deliveredAt?: string;
  confirmedAt?: string;
  disputeReason?: string;
  disputedAt?: string;
  vendorId?: string;
  vendor?: {
    id: string;
    storeName: string;
    slug?: string;
  } | null;
  createdAt: string;
}

export interface CheckoutOrderResponse extends OrderResponse {
  checkoutGroupId: string;
  orders: OrderResponse[];
  groupTotalAmount: number;
  couponApplied: number;
  groupPayableAmount: number;
  fullyPaidByCoupon: boolean;
  isMultiVendor: boolean;
}

export interface PaginatedOrdersResponse {
  data: OrderResponse[];
  total: number;
  skip: number;
  limit: number;
}

export interface GetOrdersParams {
  skip?: number;
  limit?: number;
  sort?: "ASC" | "DESC";
  status?: OrderStatusFilter;
  vendorId?: string;
}

export interface UpdateOrderStatusPayload {
  status: OrderStatusFilter;
  courierName?: string;
  trackingNumber?: string;
  currentLocation?: string;
  locationNote?: string;
}

export const ordersApi = {
  createOrder: (payload: CreateOrderPayload) =>
    fetcher<CheckoutOrderResponse>("/orders/checkout", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getOrdersByCheckoutGroup: (checkoutGroupId: string) =>
    fetcher<OrderResponse[]>(
      `/orders/checkout-group/${encodeURIComponent(checkoutGroupId)}`,
    ),

  getUserOrders: (params?: GetOrdersParams) => {
    const searchParams = new URLSearchParams();
    if (params?.skip !== undefined)
      searchParams.set("skip", params.skip.toString());
    if (params?.limit !== undefined)
      searchParams.set("limit", params.limit.toString());
    if (params?.sort) searchParams.set("sort", params.sort);
    if (params?.status) searchParams.set("status", params.status);

    const queryString = searchParams.toString();
    return fetcher<PaginatedOrdersResponse>(
      `/orders${queryString ? `?${queryString}` : ""}`,
    );
  },

  getOrderById: (id: string) => fetcher<OrderResponse>(`/orders/${id}`),

  confirmOrderDelivery: (id: string) =>
    fetcher<OrderResponse>(`/orders/${id}/confirm-delivery`, {
      method: "PATCH",
    }),

  disputeOrder: (id: string, reason: string) =>
    fetcher<OrderResponse>(`/orders/${id}/dispute`, {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    }),

  cancelPendingOrder: (id: string) =>
    fetcher<OrderResponse[]>(`/orders/${id}/cancel`, {
      method: "PATCH",
    }),

  getVendorOrders: (params?: GetOrdersParams) => {
    const searchParams = new URLSearchParams();
    if (params?.skip !== undefined)
      searchParams.set("skip", params.skip.toString());
    if (params?.limit !== undefined)
      searchParams.set("limit", params.limit.toString());
    if (params?.sort) searchParams.set("sort", params.sort);
    if (params?.status) searchParams.set("status", params.status);

    const queryString = searchParams.toString();
    return fetcher<PaginatedOrdersResponse>(
      `/orders/vendor/me${queryString ? `?${queryString}` : ""}`,
    );
  },

  updateVendorOrderStatus: (id: string, payload: UpdateOrderStatusPayload) =>
    fetcher<OrderResponse>(`/orders/vendor/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getAllOrdersAdmin: (params?: GetOrdersParams) => {
    const searchParams = new URLSearchParams();
    if (params?.skip !== undefined)
      searchParams.set("skip", params.skip.toString());
    if (params?.limit !== undefined)
      searchParams.set("limit", params.limit.toString());
    if (params?.sort) searchParams.set("sort", params.sort);
    if (params?.status) searchParams.set("status", params.status);
    if (params?.vendorId) searchParams.set("vendorId", params.vendorId);

    const queryString = searchParams.toString();
    return fetcher<PaginatedOrdersResponse>(
      `/orders/admin/all${queryString ? `?${queryString}` : ""}`,
    );
  },

  updateOrderStatusAdmin: (id: string, payload: UpdateOrderStatusPayload) =>
    fetcher<OrderResponse>(`/orders/admin/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  /**
   * @deprecated Legacy Paystack payment initialization. Use `paymentsApi.initializeMonnify({ reason: "ORDER_CHECKOUT", orderId })` from `@/lib/api/payments-api` instead.
   */
  initializePayment: (orderId: string) =>
    fetcher<InitializePaymentResponse>(`/payments/initialize/${orderId}`, {
      method: "POST",
    }),

  /**
   * @deprecated Legacy Paystack payment verification. Use `paymentsApi.verifyMonnify(...)` from `@/lib/api/payments-api` instead.
   */
  verifyPayment: (reference: string) =>
    fetcher<VerifyPaymentResponse>(`/payments/verify/${reference}`),

  resolveDisputeAdmin: (
    id: string,
    payload: {
      resolution: "RELEASE_TO_VENDOR" | "REFUND_CUSTOMER";
      note?: string;
    },
  ) =>
    fetcher<OrderResponse>(`/orders/admin/${id}/resolve-dispute`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
