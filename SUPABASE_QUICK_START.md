# 🎯 Supabase Quick Start - 5 Minutes Setup

## Your Supabase Project
**URL**: https://hrawioxahfinjocdyelg.supabase.co  
**Password**: `IntelligentLogistics@12345`

---

## ⚡ Quick Setup (3 Steps)

### Step 1: Open SQL Editor (30 seconds)

1. Click this link: https://hrawioxahfinjocdyelg.supabase.co
2. Log in to your Supabase account
3. Click **"SQL Editor"** in the left sidebar (looks like `</>`)
4. Click **"New Query"** button

### Step 2: Run 3 Scripts (3 minutes)

Copy and paste each script into the SQL Editor, then click "Run":

#### Script 1️⃣: Core Tables
**File**: `backend/supabase-migration/01_create_schemas_and_core_tables.sql`
- Creates: users, vehicles, drivers, warehouses, shipments
- Time: ~30 seconds

#### Script 2️⃣: Tracking Tables
**File**: `backend/supabase-migration/02_create_tracking_schema.sql`
- Creates: GPS tracking, geofences, routes
- Time: ~30 seconds

#### Script 3️⃣: Agent Tables
**File**: `backend/schema/agent-state-schema.sql`
- Creates: AI agent state management
- Time: ~30 seconds

### Step 3: Verify Setup (1 minute)

Run this command in your terminal:

```powershell
cd msme-smart-logistics\backend
node test-supabase-connection.js
```

Expected output:
```
✓ Connected to Supabase!
✓ Found schemas:
  - audit
  - core
  - tracking
  - warehouse
```

---

## ✅ That's It!

Your database is now ready. Start your application:

```powershell
# Terminal 1: API Server
cd msme-smart-logistics\backend\api-server
npm start

# Terminal 2: Agents Service
cd msme-smart-logistics\backend\agents-service
npm start

# Terminal 3: Frontend
cd msme-smart-logistics\frontend
npm run dev
```

Access at: http://localhost:5173

---

## 🆘 Troubleshooting

**Can't connect?**
- Check if project is paused in dashboard
- Click "Resume Project" if needed

**Script error?**
- It's safe to re-run scripts (they use `IF NOT EXISTS`)
- Check for typos in copy/paste

**Need detailed guide?**
- See: `SUPABASE_SETUP_INSTRUCTIONS.md`
- See: `backend/supabase-migration/MIGRATION_GUIDE.md`

---

## 📊 What You Get

✅ User authentication & authorization  
✅ Fleet management (vehicles, drivers)  
✅ Warehouse inventory tracking  
✅ Real-time GPS tracking  
✅ Geofencing & alerts  
✅ AI-powered agents  
✅ Audit trail  
✅ Analytics dashboard  

**Total Setup Time**: 5 minutes  
**Code Changes Required**: 0  

🎉 **You're all set!**
