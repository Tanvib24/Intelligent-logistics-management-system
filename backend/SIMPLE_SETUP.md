# Simple Database Setup - Step by Step

Follow these commands exactly in PowerShell or Command Prompt.

## Step 1: Add PostgreSQL to PATH (for this session)

```powershell
$env:Path += ";C:\Program Files\PostgreSQL\18\bin"
```

## Step 2: Check if database exists

```powershell
psql -U postgres -c "SELECT datname FROM pg_database WHERE datname = 'logistics_core1';"
```

Enter your password when prompted.

**If you see `logistics_core1` in the output:**
- Your database exists! Skip to Step 4.

**If you see `(0 rows)`:**
- Database doesn't exist. Continue to Step 3.

## Step 3: Create the database (if it doesn't exist)

```powershell
psql -U postgres -c "CREATE DATABASE logistics_core1;"
```

You should see: `CREATE DATABASE`

## Step 4: Load the schema

Navigate to the backend folder first:

```powershell
cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend
```

Then load the schema:

```powershell
psql -U postgres -d logistics_core1 -f schema\logistics_core1.sql
```

You'll see many `CREATE TABLE`, `CREATE INDEX` messages. This is normal.

## Step 5: Verify tables were created

```powershell
psql -U postgres -d logistics_core1 -c "\dt"
```

You should see a list of tables including:
- users
- msmes
- warehouses
- drivers
- vehicles
- shipments
- stock_movements
- audit_log

## Step 6: Update .env files with your password

**For API Server:**

1. Open: `api-server\.env` in Notepad
2. Find the line: `DATABASE_PASSWORD=your_password_here`
3. Replace `your_password_here` with your actual PostgreSQL password
4. Save the file

**For Agents Service:**

1. Open: `agents-service\.env` in Notepad
2. Find the line: `DATABASE_PASSWORD=your_password_here`
3. Replace `your_password_here` with your actual PostgreSQL password
4. Save the file

## Step 7: Start the services

**Terminal 1 - API Server:**
```powershell
cd api-server
npm run dev
```

**Terminal 2 - Agents Service (open a new PowerShell window):**
```powershell
cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend\agents-service
npm run dev
```

## Step 8: Test

In a third terminal:
```powershell
curl http://localhost:3000/health
```

You should see: `{"status":"ok","timestamp":"..."}`

---

## If you get errors:

**"psql: command not found"**
- Run Step 1 again to add PostgreSQL to PATH

**"password authentication failed"**
- Check you're entering the correct password
- Make sure you updated the .env files with the correct password

**"database does not exist"**
- Run Step 3 to create the database

**"relation does not exist"**
- Run Step 4 to load the schema

---

That's it! Your backend should now be running.
