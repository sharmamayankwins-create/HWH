export interface GetTotalsResponse {
  baseAmount: number;
  totalAmount: number;
  discountAmount: number;
  payableAmount: number;
  couponId?: string;
  couponCode?: string;
  couponDiscountTypeName?: string;
  couponDiscountValue?: number;
}