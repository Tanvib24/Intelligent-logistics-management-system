# Install PostgreSQL on Windows - Quick Guide

## Step 1: Download PostgreSQL

1. Open your browser
2. Go to: **https://www.postgresql.org/download/windows/**
3. Click **"Download the installer"**
4. Download **PostgreSQL 14 or later** (Windows x86-64)

## Step 2: Install PostgreSQL

1. **Run the downloaded installer** (double-click the .exe file)

2. **Follow the installation wizard**:
   - Click "Next" on welcome screen
   - Installation Directory: Keep default `C:\Program Files\PostgreSQL\14`
   - Select Components: **Check all boxes**
     - ✅ PostgreSQL Server
     - ✅ pgAdmin 4
     - ✅ Command Line Tools
   - Data Directory: Keep default
   - **Password**: Enter a password (e.g., `postgres123`)
     - ⚠️ **REMEMBER THIS PASSWORD!** You'll need it
   - Port: Keep default `5432`
   - Locale: Keep default
   - Click "Next" to install (takes 2-5 minutes)
   - Uncheck "Launch Stack Builder"
   - Click "Finish"

## Step 3: Verify Installation

1. Open **Command Prompt** (press `Win + R`, type `cmd`, press Enter)

2. Run:
   ```cmd
   psql --version
   ```

3. You should see: `psql (PostgreSQL) 14.x`

### If you get "command not found":

1. Press `Win + R`
2. Type: `sysdm.cpl` and press Enter
3. Click **"Environment Variables"**
4. Under "System variables", find **"Path"** and click **"Edit"**
5. Click **"New"**
6. Add: `C:\Program Files\PostgreSQL\14\bin`
7. Click **OK** on all windows
8. **Restart Command Prompt** and try again

## Step 4: Run Automated Setup

Once PostgreSQL is installed, run the automated setup script:

1. Open **PowerShell** in the backend folder:
   ```powershell
   cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend
   ```

2. Run the setup script:
   ```powershell
   .\setup-database.ps1
   ```

3. Enter your PostgreSQL password when prompted

The script will:
- ✅ Create the `msme_logistics` database
- ✅ Load all tables and schema
- ✅ Configure both services (.env files)
- ✅ Test the connection

## That's It!

After the script completes, you can start your backend services:

**Terminal 1 - API Server:**
```cmd
cd api-server
npm run dev
```

**Terminal 2 - Agents Service:**
```cmd
cd agents-service
npm run dev
```

**Test:**
```cmd
curl http://localhost:3000/health
```

---

**Need help?** See the full guide: `DATABASE_SETUP_WINDOWS.md`
