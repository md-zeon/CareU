/**
 * Seller side views over the accepted order and shipment fixtures.
 * These are read only projections. No getter changes stock, payment,
 * delivery, or any real record.
 */

import type { ScenarioResult } from "../types";
import { withScenario } from "../types.ts";
import type { SellerShipmentOptions } from "../seller/scenarios.ts";
import {
  mockCodViews,
  mockOrderItems,
  mockOrders,
  mockPayments,
  mockShipments,
} from "./index.ts";
import type {
  MockCodView,
  MockOrder,
  MockOrderItem,
  MockPayment,
  MockSellerShipmentDetail,
  MockSellerShipmentRow,
  MockShipment,
} from "./types.ts";

export function getMockOrderById(orderId: string): MockOrder | null {
  return mockOrders.find((order) => order.id === orderId) ?? null;
}

export function getMockOrderItemsForShipment(shipmentId: string): MockOrderItem[] {
  return mockOrderItems.filter((item) => item.shipmentId === shipmentId);
}

export function getMockPaymentsForOrder(orderId: string): MockPayment[] {
  return mockPayments.filter((payment) => payment.orderId === orderId);
}

export function getMockCodViewsForShipment(shipmentId: string): MockCodView[] {
  return mockCodViews.filter((view) => view.shipmentId === shipmentId);
}

function toRow(shipment: MockShipment): MockSellerShipmentRow | null {
  const order = getMockOrderById(shipment.orderId);
  if (!order) return null;
  const payment = getMockPaymentsForOrder(order.id)[0] ?? null;
  const cod = getMockCodViewsForShipment(shipment.id)[0] ?? null;
  return {
    shipment,
    order,
    paymentStatus: payment?.status ?? null,
    codCollectionStatus: cod?.collectionStatus ?? null,
  };
}

/**
 * A seller only ever sees shipments for the active shop. A multi seller order
 * can appear several times in the fixture list, but each row is one shop.
 */
export function getMockSellerShipments(
  shopId: string | null,
  options?: SellerShipmentOptions,
): ScenarioResult<MockSellerShipmentRow[]> {
  if (!shopId) return withScenario<MockSellerShipmentRow[]>([], { ...options, emptyData: [] });
  const scoped = mockShipments
    .filter((shipment) => shipment.shopId === shopId)
    .filter((shipment) => !options?.status || options.status === "all" || shipment.status === options.status)
    .map(toRow)
    .filter((row): row is MockSellerShipmentRow => row !== null);
  return withScenario(scoped, { ...options, emptyData: [] });
}

/**
 * Detail is scoped by shop as well as id, so a guessed id for another shop
 * resolves to the not found view.
 */
export function getMockSellerShipmentById(
  shipmentId: string,
  options?: SellerShipmentOptions & { shopId?: string | null },
): ScenarioResult<MockSellerShipmentDetail | null> {
  const shipment = mockShipments.find((item) => item.id === shipmentId) ?? null;
  const scoped =
    shipment && (!options?.shopId || shipment.shopId === options.shopId) ? shipment : null;
  const detail: MockSellerShipmentDetail | null = scoped
    ? (() => {
        const order = getMockOrderById(scoped.orderId);
        if (!order) return null;
        return {
          shipment: scoped,
          order,
          items: getMockOrderItemsForShipment(scoped.id),
          payment: getMockPaymentsForOrder(order.id)[0] ?? null,
          codViews: getMockCodViewsForShipment(scoped.id),
        };
      })()
    : null;
  return withScenario(detail, { ...options, emptyData: null });
}
