/**
 * System Definition
 * 
 * Defines the complete system structure including events, roles, APIs, and agents.
 * This is the single source of truth for documentation generation.
 */

export const systemDefinition = {
  // Database schema (fixed, cannot be changed)
  databaseTables: ['msmes', 'warehouses', 'vehicles', 'drivers', 'shipments'],
  
  // Event vocabulary (locked)
  events: [
    {
      name: 'OrderPlaced',
      category: 'Order Events',
      description: 'Emitted when a new order is placed',
      emittedBy: 'Order API',
      consumedBy: ['Audit Agent'],
    },
    {
      name: 'OrderConfirmed',
      category: 'Order Events',
      description: 'Emitted when an order is confirmed',
      emittedBy: 'Order API',
      consumedBy: ['Audit Agent'],
    },
    {
      name: 'OrderCancelled',
      category: 'Order Events',
      description: 'Emitted when an order is cancelled',
      emittedBy: 'Order API',
      consumedBy: ['Audit Agent'],
    },
    {
      name: 'StockInRecorded',
      category: 'Inventory Events',
      description: 'Emitted when stock is received at warehouse',
      emittedBy: 'Warehouse API',
      consumedBy: ['Audit Agent'],
    },
    {
      name: 'StockReserved',
      category: 'Inventory Events',
      description: 'Emitted when stock is reserved for shipment',
      emittedBy: 'Warehouse API',
      consumedBy: ['Audit Agent'],
    },
    {
      name: 'StockOutApproved',
      category: 'Inventory Events',
      description: 'Emitted when stock dispatch is approved',
      emittedBy: 'Warehouse API',
      consumedBy: ['Audit Agent'],
    },
    {
      name: 'ShipmentCreated',
      category: 'Logistics Events',
      description: 'Emitted when a new shipment is created',
      emittedBy: 'Shipment API',
      consumedBy: ['Monitoring Agent', 'Audit Agent'],
    },
    {
      name: 'DriverAssigned',
      category: 'Logistics Events',
      description: 'Emitted when a driver is assigned to shipment',
      emittedBy: 'Shipment API',
      consumedBy: ['Monitoring Agent', 'Audit Agent'],
    },
    {
      name: 'RouteAssigned',
      category: 'Logistics Events',
      description: 'Emitted when a route is assigned to shipment',
      emittedBy: 'Shipment API',
      consumedBy: ['Monitoring Agent', 'Audit Agent'],
    },
    {
      name: 'TruckLocationUpdated',
      category: 'Logistics Events',
      description: 'Emitted when truck GPS location is updated',
      emittedBy: 'Shipment API',
      consumedBy: ['Monitoring Agent', 'Audit Agent'],
    },
    {
      name: 'ExceptionDetected',
      category: 'Logistics Events',
      description: 'Emitted when a delivery exception is reported',
      emittedBy: 'Shipment API',
      consumedBy: ['Exception Resolution Agent', 'Audit Agent'],
    },
    {
      name: 'DeliveryCompleted',
      category: 'Logistics Events',
      description: 'Emitted when delivery is completed',
      emittedBy: 'Shipment API',
      consumedBy: ['Monitoring Agent', 'Audit Agent'],
    },
    {
      name: 'InvoiceGenerated',
      category: 'Finance Events',
      description: 'Emitted when an invoice is generated',
      emittedBy: 'Billing API',
      consumedBy: ['Audit Agent'],
    },
    {
      name: 'PaymentPending',
      category: 'Finance Events',
      description: 'Emitted when payment is pending',
      emittedBy: 'Billing API',
      consumedBy: ['Audit Agent'],
    },
    {
      name: 'PaymentReceived',
      category: 'Finance Events',
      description: 'Emitted when payment is received',
      emittedBy: 'Billing API',
      consumedBy: ['Audit Agent'],
    },
  ],
  
  // Roles (locked)
  roles: [
    {
      name: 'Super_Admin',
      description: 'Platform-level administrator',
      permissions: [
        'Platform configuration',
        'Global analytics access',
        'Agent governance',
        'User and organization management',
      ],
    },
    {
      name: 'Admin',
      description: 'Operational administrator',
      permissions: [
        'Driver and vehicle allocation',
        'Exception approvals',
        'Warehouse oversight',
        'Operational dashboards',
      ],
    },
    {
      name: 'MSME_Seller',
      description: 'Business user managing inventory and fulfillment',
      permissions: [
        'Manage stock',
        'Accept and dispatch orders',
        'Assign shipments',
        'View revenue and logs',
      ],
    },
    {
      name: 'MSME_Buyer',
      description: 'Business user placing orders',
      permissions: [
        'Place orders',
        'Track deliveries',
        'Receive invoices',
        'View order history',
      ],
    },
    {
      name: 'Driver',
      description: 'Field user executing deliveries',
      permissions: [
        'View assigned deliveries',
        'Navigate route',
        'Mark delivery complete',
        'Report delays and incidents',
      ],
    },
  ],
  
  // Agents (Phase-1 only)
  agents: [
    {
      name: 'Monitoring Agent',
      purpose: 'Track shipment progress, calculate ETAs, detect delays',
      eventsConsumed: [
        'ShipmentCreated',
        'DriverAssigned',
        'RouteAssigned',
        'TruckLocationUpdated',
        'DeliveryCompleted',
      ],
      actions: [
        'Calculate ETA',
        'Update progress percentage',
        'Detect delays',
        'Log alerts',
      ],
      humanApprovalRequired: false,
    },
    {
      name: 'Exception Resolution Agent',
      purpose: 'Handle delivery exceptions and propose resolutions',
      eventsConsumed: ['ExceptionDetected', 'DeliveryCompleted'],
      actions: [
        'Analyze exception severity',
        'Propose driver reassignment',
        'Propose delivery rescheduling',
        'Handle failed deliveries',
      ],
      humanApprovalRequired: true,
      approvalRole: 'Admin',
    },
    {
      name: 'Audit Agent',
      purpose: 'Maintain immutable audit trail of all events',
      eventsConsumed: ['ALL'],
      actions: [
        'Record event to audit log',
        'Ensure immutability',
        'Provide audit query interface',
      ],
      humanApprovalRequired: false,
    },
  ],
};
