# Alpha Testing Quick Reference

## Database Status
✅ **CLEAN SLATE COMPLETE**
- All sample data removed
- Only your Super_Admin account remains
- Ready for real alpha testers

## Your Account
- **Email**: maheenmeshram.skill02@gmail.com
- **Role**: Super_Admin
- **MSME ID**: b10f0da1-01a9-46c5-9905-6d8fd2ef6fd5

## Create Alpha Tester Accounts

### Command
```powershell
cd msme-smart-logistics/backend
node create-alpha-tester.js "<Company>" "<Name>" "<Email>" <Role> [Password]
```

### Examples

**Create a Seller (can create shipments):**
```powershell
node create-alpha-tester.js "ABC Manufacturing" "Rajesh Kumar" rajesh@abcmfg.com MSME_Seller
```

**Create a Buyer (can track orders):**
```powershell
node create-alpha-tester.js "XYZ Distributors" "Priya Sharma" priya@xyzdist.com MSME_Buyer
```

**With custom password:**
```powershell
node create-alpha-tester.js "PQR Logistics" "Amit Patel" amit@pqrlog.com MSME_Seller MyPass@789
```

### Available Roles
- `MSME_Seller` - Can create shipments, manage vehicles/drivers
- `MSME_Buyer` - Can track orders, view shipments
- `Admin` - Full access to their MSME data
- `Super_Admin` - System-wide access (use sparingly)

## Services Running

Check if services are running:
```powershell
# API Server (Port 3000)
# Agents Service (Port 3001)
# Frontend (Port 5173)
```

## What to Send Alpha Testers

### Email Template
```
Subject: Welcome to MSME Smart Logistics - Alpha Testing

Hi [Name],

Welcome to the alpha testing program! Here are your credentials:

Company: [Company Name]
Email: [Email]
Temporary Password: [Password]
Login URL: http://localhost:5173 (or your hosted URL)

⚠️ Please change your password after first login!

Getting Started:
1. Log in with the credentials above
2. Explore the dashboard
3. [For Sellers] Add a warehouse, vehicle, and driver
4. [For Sellers] Create your first shipment
5. [For Buyers] Track shipments in real-time

We'd love your feedback! Please note:
- What works well
- What's confusing
- Any bugs you encounter
- Features you'd like to see

Contact: maheenmeshram.skill02@gmail.com

Thanks for helping us improve!
```

## Daily Monitoring Checklist

### Check Database
```powershell
cd msme-smart-logistics/backend
node list-users.js
```

### Check Logs
- API Server logs
- Agents Service logs
- Frontend console errors

### Review Activity
- New shipments created
- Tracking updates
- User logins
- Error rates

## Common Support Issues

### "Can't log in"
1. Verify email is correct
2. Check password (case-sensitive)
3. Confirm account exists: `node list-users.js`
4. Check if account is active

### "Can't create shipment"
1. Must have MSME_Seller role
2. Need at least one warehouse
3. Need at least one vehicle
4. Need at least one driver

### "No data showing"
1. Check user's MSME ID
2. Verify role permissions
3. Check if data was saved
4. Review browser console

## Feedback Collection

### Questions to Ask
1. How easy was it to create your first shipment?
2. Is the tracking information clear?
3. What feature do you use most?
4. What's missing that you need?
5. Would you use this in production?

### Track Metrics
- Time to first shipment
- Number of shipments created
- Features used
- Error frequency
- User satisfaction (1-10)

## Next Steps After Alpha

1. ✅ Database cleaned
2. ⏳ Create tester accounts
3. ⏳ Send credentials
4. ⏳ Onboard testers
5. ⏳ Monitor usage
6. ⏳ Collect feedback
7. ⏳ Fix critical issues
8. ⏳ Plan beta testing
