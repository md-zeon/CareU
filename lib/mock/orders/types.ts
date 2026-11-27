import type { LocalizedText } from "../types";

export type MockOrder = {
  id: string;
  orderNumber: string;
  customerPersonaId: string;
  placedAt: string;
  overallStatus: "pending" | "confirmed" | "partially_fulfilled" | "delivered" | "cancelled";
  paymentMethod: "cod" | "online";
  itemSubtotalBdt: number;
  deliveryTotalBdt: number;
  grandTotalBdt: number;
  currency: "BDT";
};

export type MockShipmentStatus = "pending" | "packed" | "shipped" | "out_for_delivery" | "delivered" | "cancelled" | "returned";

export type MockShipment = {
  id: string;
  orderId: string;
  shopId: string;
  status: MockShipmentStatus;
  trackingCode?: string;
  deliveryFeeBdt: number;
  proofOfDeliveryRef?: string;
  statusHistory: { status: string; at: string; note?: LocalizedText }[];
  /** Seller managed or CareU managed delivery. Missing means seller managed. */
  deliveryManagedBy?: "seller" | "careu";
  destinationLabel?: LocalizedText;
};

/** One shipment joined to its order context for a seller side list. */
export type MockSellerShipmentRow = {
  shipment: MockShipment;
  order: MockOrder;
  paymentStatus: MockPayment["status"] | null;
  codCollectionStatus: MockCodView["collectionStatus"] | null;
};

/** Everything a seller sees for one shipment, with snapshots kept as fixtures. */
export type MockSellerShipmentDetail = {
  shipment: MockShipment;
  order: MockOrder;
  items: MockOrderItem[];
  payment: MockPayment | null;
  codViews: MockCodView[];
};

export type MockOrderItem = {
  id: string;
  orderId: string;
  shipmentId: string;
  listingId: string;
  variantId?: string;
  titleSnapshot: LocalizedText;
  quantity: number;
  unitPriceBdt: number;
  lineTotalBdt: number;
};

export type MockPayment = {
  id: string;
  orderId: string;
  method: "cod" | "online";
  status: "pending" | "authorized" | "paid" | "failed" | "refunded";
  amountBdt: number;
  reference?: string;
};

export type MockCodView = {
  id: string;
  shipmentId?: string;
  orderId?: string;
  collectionStatus: "pending" | "collected" | "remitted" | "reconciled" | "discrepancy";
  amountBdt: number;
  notes?: LocalizedText;
};
