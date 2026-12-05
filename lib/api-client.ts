import { authApi } from "./api/auth-api";
import { productApi } from "./api/product-api";
import { categoryApi } from "./api/category-api";
import { cartApi } from "./api/cart-api";
import { ordersApi } from "./api/orders-api";
import { usersApi } from "./api/users-api";
import { adminApi } from "./api/admin-api";
import { analyticsApi } from "./api/analytics-api";
import { systemConfigApi } from "./api/system-config-api";
import { helpCenterApi } from "./api/help-center-api";
import { vendorApi } from "./api/vendor-api";
import { paymentsApi } from "./api/payments-api";
import { couponsApi } from "./api/coupons-api";

export * from "./api/fetcher";
export {
  authApi,
  productApi,
  categoryApi,
  cartApi,
  ordersApi,
  usersApi,
  adminApi,
  analyticsApi,
  systemConfigApi,
  helpCenterApi,
  vendorApi,
  paymentsApi,
  couponsApi,
};

export const apiClient = {
  ...authApi,
  ...productApi,
  ...categoryApi,
  ...cartApi,
  ...ordersApi,
  ...usersApi,
  ...adminApi,
  ...analyticsApi,
  ...systemConfigApi,
  ...helpCenterApi,
  ...vendorApi,
  ...paymentsApi,
  ...couponsApi,
};
