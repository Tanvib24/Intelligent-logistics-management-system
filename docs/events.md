# Event Vocabulary (Phase 1)

## Order Events
- OrderPlaced
- OrderConfirmed
- OrderCancelled

## Inventory Events
- StockInRecorded
- StockReserved
- StockOutApproved

## Logistics Events
- ShipmentCreated
- DriverAssigned
- RouteAssigned
- TruckLocationUpdated
- ExceptionDetected
- DeliveryCompleted

## Finance Events
- InvoiceGenerated
- PaymentPending
- PaymentReceived

## Rules
- Events are immutable
- Events are append-only
- Agents react to events, never poll databases
