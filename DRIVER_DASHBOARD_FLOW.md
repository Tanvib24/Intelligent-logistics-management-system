# Driver Dashboard - User Flow

## Screen 1: Orders List (Main View)

```
┌─────────────────────────────────────┐
│  My Deliveries                      │
│  Today's schedule                   │
├─────────────────────────────────────┤
│  ┌───┐  ┌───┐  ┌───┐               │
│  │ 5 │  │ 2 │  │ 3 │               │
│  │📦 │  │⏰ │  │✓ │               │
│  └───┘  └───┘  └───┘               │
│  Total  Pending Done                │
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐   │
│  │ Order #SHP-001-ABC    [HIGH]│   │
│  │ Agarwal Traders             │   │
│  │ 📍 123 MG Road, Mumbai      │   │
│  │ 💵 COD - Collect Cash       │   │
│  │ [PENDING]      View Details→│   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ Order #SHP-002-DEF  [MEDIUM]│   │
│  │ Kumar Enterprises           │   │
│  │ 📍 456 Park St, Bangalore   │   │
│  │ 💳 Online Paid              │   │
│  │ [PENDING]      View Details→│   │
│  └─────────────────────────────┘   │
└─────────────────────────────────────┘
```

**Key Features**:
- Stats at top (Total, Pending, Done)
- Each order card shows:
  - Order ID
  - Destination
  - Address
  - **Payment mode (COD/Online)** ← CRITICAL
  - Status
- Tap card → go to delivery view

---

## Screen 2: Delivery View (Order Selected)

```
┌─────────────────────────────────────┐
│  ← Back to Orders                   │
│  Delivery Details                   │
│  Order #SHP-001-ABC                 │
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐   │
│  │                             │   │
│  │      🗺️  MAP VIEW           │   │
│  │   (Route to destination)    │   │
│  │                             │   │
│  └─────────────────────────────┘   │
├─────────────────────────────────────┤
│  📍 Agarwal Traders                 │
│     123 MG Road, Mumbai,            │
│     Maharashtra 400001              │
├─────────────────────────────────────┤
│  Payment Collection                 │
│  ┌─────────────────────────────┐   │
│  │ 💵 Cash on Delivery         │   │
│  │ Collect cash from customer  │   │
│  │                             │   │
│  │ ⚠️ Remember to collect      │   │
│  │    payment before marking   │   │
│  │    as delivered             │   │
│  └─────────────────────────────┘   │
├─────────────────────────────────────┤
│  📦 Items to Deliver                │
│  Rice Bags ................ 50 kg   │
│  Wheat Flour .............. 30 kg   │
├─────────────────────────────────────┤
│  ⚠️ Special Instructions            │
│  Call before arrival. Deliver to    │
│  back entrance.                     │
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐   │
│  │   ▶️  START TRIP            │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │   ⚠️  REPORT ISSUE          │   │
│  └─────────────────────────────┘   │
└─────────────────────────────────────┘
```

**Key Features**:
- Map at top (full width)
- Destination prominently displayed
- **Payment mode card** (impossible to miss)
- Items list
- Special instructions (if any)
- Large action buttons

---

## Screen 3: In Progress (After Start Trip)

```
┌─────────────────────────────────────┐
│  ← Back to Orders                   │
│  Delivery Details                   │
│  Order #SHP-001-ABC                 │
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐   │
│  │                             │   │
│  │      🗺️  MAP VIEW           │   │
│  │   (Live tracking active)    │   │
│  │                             │   │
│  └─────────────────────────────┘   │
├─────────────────────────────────────┤
│  📍 Agarwal Traders                 │
│     123 MG Road, Mumbai             │
├─────────────────────────────────────┤
│  Payment Collection                 │
│  ┌─────────────────────────────┐   │
│  │ 💵 Cash on Delivery         │   │
│  │ Collect cash from customer  │   │
│  └─────────────────────────────┘   │
├─────────────────────────────────────┤
│  📦 Items to Deliver                │
│  Rice Bags ................ 50 kg   │
│  Wheat Flour .............. 30 kg   │
├─────────────────────────────────────┤
│  ┌─────────────────────────────┐   │
│  │   ✓  MARK AS DELIVERED      │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │   ⚠️  REPORT ISSUE          │   │
│  └─────────────────────────────┘   │
└─────────────────────────────────────┘
```

**Key Changes**:
- "Start Trip" button replaced with "Mark as Delivered"
- Map shows live tracking
- Payment mode still visible

---

## Modal 1: Delivery Confirmation (COD)

```
┌─────────────────────────────────────┐
│  Confirm Delivery              [X]  │
├─────────────────────────────────────┤
│                                     │
│  ┌─────────────────────────────┐   │
│  │ Cash Collection Required    │   │
│  │                             │   │
│  │ ☐ I have collected cash     │   │
│  │   from the customer         │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌──────────┐  ┌──────────────┐   │
│  │  Cancel  │  │ Confirm      │   │
│  │          │  │ Delivery     │   │
│  └──────────┘  └──────────────┘   │
└─────────────────────────────────────┘
```

**Key Features**:
- Yellow warning box
- Checkbox for cash collection
- Cannot confirm without checking
- Clear cancel option

---

## Modal 2: Delivery Confirmation (Online)

```
┌─────────────────────────────────────┐
│  Confirm Delivery              [X]  │
├─────────────────────────────────────┤
│                                     │
│  ┌─────────────────────────────┐   │
│  │ Payment already completed   │   │
│  │ online. No cash collection  │   │
│  │ needed.                     │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌──────────┐  ┌──────────────┐   │
│  │  Cancel  │  │ Confirm      │   │
│  │          │  │ Delivery     │   │
│  └──────────┘  └──────────────┘   │
└─────────────────────────────────────┘
```

**Key Features**:
- Blue info box
- No checkbox needed
- Direct confirmation

---

## Modal 3: Report Issue

```
┌─────────────────────────────────────┐
│  Report Issue                  [X]  │
├─────────────────────────────────────┤
│  Select the issue you're facing:    │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 🚗 Heavy Traffic            │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 🔧 Vehicle Problem          │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 👤 Customer Unavailable     │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 📍 Wrong Address            │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ ❓ Other Issue              │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌──────────┐  ┌──────────────┐   │
│  │  Cancel  │  │ Submit Issue │   │
│  └──────────┘  └──────────────┘   │
└─────────────────────────────────────┘
```

**Key Features**:
- Large, clear options
- Icons for quick recognition
- Simple selection
- No text input required

---

## Notification Toast

```
┌─────────────────────────────────────┐
│  ┌─────────────────────────────┐   │
│  │ 📦 New delivery assigned [X]│   │
│  │ Just now                    │   │
│  └─────────────────────────────┘   │
│                                     │
│  (Rest of screen content)           │
└─────────────────────────────────────┘
```

**Key Features**:
- Appears at top
- Auto-dismisses after 5 seconds
- Can be manually closed
- No history clutter

---

## Complete User Journey

1. **Driver logs in** → sees orders list
2. **Taps order** → sees delivery details + map
3. **Checks payment mode** → COD or Online (CLEAR)
4. **Taps "Start Trip"** → status changes to in progress
5. **Drives to destination** → map shows route
6. **Arrives** → taps "Mark as Delivered"
7. **If COD** → confirms cash collection
8. **If Online** → direct confirmation
9. **Delivery complete** → back to orders list
10. **If issue** → taps "Report Issue" → selects type

---

## Design Principles Applied

✅ **Mobile-First**: All buttons are thumb-friendly (minimum 44px)
✅ **High Contrast**: Payment mode uses bold colors
✅ **Minimal Text**: Icons + short labels
✅ **One Action**: Each screen has one primary action
✅ **Foolproof**: Cannot miss payment mode
✅ **Clear Hierarchy**: Most important info at top
✅ **No Confusion**: Every action is obvious

---

## Color Coding

- **Blue**: Primary actions (Start Trip)
- **Green**: Success/Complete (Mark as Delivered, COD badge)
- **Orange**: Warning/Issue (Report Issue)
- **Red**: High priority
- **Yellow**: Medium priority, Special instructions
- **Gray**: Low priority, Secondary info

---

## Touch Targets

All interactive elements meet minimum size requirements:
- Primary buttons: 64px height (h-16)
- Secondary buttons: 56px height (h-14)
- Order cards: Full width, 16px padding
- Modal options: 64px height (p-4)
- Close buttons: 44px × 44px

---

This flow ensures the driver can complete their job without confusion, mistakes, or missed payments.
