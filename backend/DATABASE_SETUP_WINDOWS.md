# Database Setup Guide for Windows

This guide will walk you through setting up PostgreSQL database for the MSME Smart Logistics backend on Windows.

## Step 1: Install PostgreSQL

### Download PostgreSQL

1. Open your web browser
2. Go to: https://www.postgresql.org/download/windows/
3. Click on "Download the installer"
4. Download **PostgreSQL 14** or later (recommended: latest version)
5. Choose the Windows x86-64 installer

### Install PostgreSQL

1. **Run the installer** (double-click the downloaded .exe file)

2. **Installation wizard**:
   - Click "Next" on the welcome screen
   
3. **Installation Directory**:
   - Keep default: `C:\Program Files\PostgreSQL\14`
   - Click "Next"
   
4. **Select Components**:
   - ✅ PostgreSQL Server (required)
   - ✅ pgAdmin 4 (recommended - GUI tool)
   - ✅ Command Line Tools (required)
   - Click "Next"
   
5. **Data Directory**:
   - Keep default: `C:\Program Files\PostgreSQL\14\data`
   - Click "Next"
   
6. **Password**:
   - **IMPORTANT**: Enter a password for the `postgres` superuser
   - **Remember this password!** You'll need it later
   - Example: `postgres123` (use a stronger password in production)
   - Re-enter the password to confirm
   - Click "Next"
   
7. **Port**:
   - Keep default: `5432`
   - Click "Next"
   
8. **Locale**:
   - Keep default: `[Default locale]`
   - Click "Next"
   
9. **Summary**:
   - Review settings
   - Click "Next"
   
10. **Installation**:
    - Click "Next" to start installation
    - Wait for installation to complete (2-5 minutes)
    
11. **Finish**:
    - Uncheck "Launch Stack Builder" (not needed)
    - Click "Finish"

### Verify Installation

1. Open **Command Prompt** (cmd) or **PowerShell**

2. Test PostgreSQL is installed:
   ```cmd
   psql --version
   ```
   
   You should see something like:
   ```
   psql (PostgreSQL) 14.x
   ```

3. If you get "command not found", add PostgreSQL to PATH:
   - Open System Properties → Environment Variables
   - Edit "Path" variable
   - Add: `C:\Program Files\PostgreSQL\14\bin`
   - Click OK and restart Command Prompt

## Step 2: Create the Database

### Option A: Using Command Line (Recommended)

1. **Open Command Prompt** or **PowerShell**

2. **Connect to PostgreSQL**:
   ```cmd
   psql -U postgres
   ```
   
3. **Enter the password** you set during installation

4. **Create the database**:
   ```sql
   CREATE DATABASE msme_logistics;
   ```
   
   You should see:
   ```
   CREATE DATABASE
   ```

5. **Connect to the new database**:
   ```sql
   \c msme_logistics
   ```
   
   You should see:
   ```
   You are now connected to database "msme_logistics" as user "postgres".
   ```

6. **Exit psql**:
   ```sql
   \q
   ```

### Option B: Using pgAdmin (GUI)

1. **Open pgAdmin 4** from Start Menu

2. **Enter master password** (if prompted, create one)

3. **Connect to PostgreSQL**:
   - Expand "Servers" in left panel
   - Click on "PostgreSQL 14"
   - Enter the password you set during installation

4. **Create Database**:
   - Right-click on "Databases"
   - Select "Create" → "Database..."
   - Database name: `msme_logistics`
   - Owner: `postgres`
   - Click "Save"

## Step 3: Run the Database Schema

### Navigate to Schema Directory

1. **Open Command Prompt** or **PowerShell**

2. **Navigate to your project**:
   ```cmd
   cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend\schema
   ```

### Run the SQL Script

**Method 1: Using psql command**:
```cmd
psql -U postgres -d msme_logistics -f logistics_core1.sql
```

Enter your password when prompted.

**Method 2: Using pgAdmin**:
1. Open pgAdmin 4
2. Connect to PostgreSQL server
3. Click on "msme_logistics" database
4. Click "Tools" → "Query Tool"
5. Click "Open File" icon
6. Select `logistics_core1.sql` from the schema folder
7. Click "Execute" (F5)

### Verify Tables Were Created

**Using Command Line**:
```cmd
psql -U postgres -d msme_logistics
```

Then run:
```sql
\dt
```

You should see a list of tables:
```
 Schema |        Name         | Type  |  Owner   
--------+---------------------+-------+----------
 public | audit_log           | table | postgres
 public | drivers             | table | postgres
 public | msmes               | table | postgres
 public | shipments           | table | postgres
 public | stock_movements     | table | postgres
 public | users               | table | postgres
 public | vehicles            | table | postgres
 public | warehouses          | table | postgres
```

Exit with:
```sql
\q
```

## Step 4: Configure Backend Services

### API Server Configuration

1. **Navigate to API server**:
   ```cmd
   cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend\api-server
   ```

2. **Create .env file**:
   ```cmd
   copy .env.example .env
   ```

3. **Edit .env file**:
   - Open `.env` in Notepad or VS Code
   - Update these lines:
   ```env
   DATABASE_HOST=localhost
   DATABASE_PORT=5432
   DATABASE_NAME=msme_logistics
   DATABASE_USER=postgres
   DATABASE_PASSWORD=postgres123
   ```
   (Replace `postgres123` with your actual password)

4. **Save the file**

### Agents Service Configuration

1. **Navigate to agents service**:
   ```cmd
   cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend\agents-service
   ```

2. **Create .env file**:
   ```cmd
   copy .env.example .env
   ```

3. **Edit .env file**:
   - Open `.env` in Notepad or VS Code
   - Update these lines:
   ```env
   DATABASE_HOST=localhost
   DATABASE_PORT=5432
   DATABASE_NAME=msme_logistics
   DATABASE_USER=postgres
   DATABASE_PASSWORD=postgres123
   ```
   (Replace `postgres123` with your actual password)

4. **Save the file**

## Step 5: Test Database Connection

### Test from Command Line

```cmd
psql -U postgres -d msme_logistics -c "SELECT COUNT(*) FROM users;"
```

You should see:
```
 count 
-------
     0
(1 row)
```

This confirms the database and tables are working!

### Test from API Server

1. **Navigate to API server**:
   ```cmd
   cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend\api-server
   ```

2. **Start the server**:
   ```cmd
   npm run dev
   ```

3. **Look for this message**:
   ```
   ✅ Database connected successfully
   🚀 API Server running on port 3000
   ```

4. **If you see this, database is connected!**

5. **Stop the server**: Press `Ctrl+C`

## Step 6: Start the Complete System

### Terminal 1: Start API Server

```cmd
cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend\api-server
npm run dev
```

Keep this terminal open.

### Terminal 2: Start Agents Service

Open a **new** Command Prompt or PowerShell window:

```cmd
cd C:\Users\Maheen\Unfied_int_system\unified-msme-system\msme-smart-logistics\backend\agents-service
npm run dev
```

Keep this terminal open.

### Terminal 3: Test the System

Open a **third** Command Prompt or PowerShell window:

```cmd
curl http://localhost:3000/health
```

You should see:
```json
{"status":"ok","timestamp":"2024-..."}
```

## Troubleshooting

### Problem: "psql: command not found"

**Solution**: Add PostgreSQL to PATH
1. Press `Win + R`
2. Type: `sysdm.cpl` and press Enter
3. Click "Environment Variables"
4. Under "System variables", find "Path"
5. Click "Edit"
6. Click "New"
7. Add: `C:\Program Files\PostgreSQL\14\bin`
8. Click OK on all windows
9. Restart Command Prompt

### Problem: "password authentication failed"

**Solution**: Check your password
1. Make sure you're using the correct password
2. Try resetting the password:
   ```cmd
   psql -U postgres
   ALTER USER postgres PASSWORD 'new_password';
   ```

### Problem: "database does not exist"

**Solution**: Create the database
```cmd
psql -U postgres
CREATE DATABASE msme_logistics;
\q
```

### Problem: "could not connect to server"

**Solution**: Start PostgreSQL service
1. Press `Win + R`
2. Type: `services.msc` and press Enter
3. Find "postgresql-x64-14"
4. Right-click → Start
5. Set "Startup type" to "Automatic"

### Problem: "port 5432 already in use"

**Solution**: Check if PostgreSQL is running
```cmd
netstat -ano | findstr :5432
```

If another process is using it, either:
- Stop that process
- Or change the port in PostgreSQL configuration

### Problem: Tables not created

**Solution**: Run the schema script again
```cmd
cd backend\schema
psql -U postgres -d msme_logistics -f logistics_core1.sql
```

## Quick Reference Commands

### Connect to PostgreSQL
```cmd
psql -U postgres
```

### Connect to specific database
```cmd
psql -U postgres -d msme_logistics
```

### List databases
```sql
\l
```

### List tables
```sql
\dt
```

### Describe table structure
```sql
\d table_name
```

### Run SQL file
```cmd
psql -U postgres -d msme_logistics -f filename.sql
```

### Exit psql
```sql
\q
```

### Check PostgreSQL service status
```cmd
sc query postgresql-x64-14
```

### Start PostgreSQL service
```cmd
net start postgresql-x64-14
```

### Stop PostgreSQL service
```cmd
net stop postgresql-x64-14
```

## Next Steps

Once your database is set up and both services are running:

1. **Create a test user**:
   ```cmd
   curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"SecurePass123!\",\"name\":\"Admin User\",\"role\":\"Super_Admin\"}"
   ```

2. **Login**:
   ```cmd
   curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"SecurePass123!\"}"
   ```

3. **Use the access token** from the response to make authenticated API calls

## Summary

✅ **PostgreSQL installed** on your Windows machine
✅ **Database created**: `msme_logistics`
✅ **Schema loaded**: All tables created
✅ **Services configured**: Both `.env` files updated
✅ **Connection tested**: Database is accessible

Your database is now ready to use with the MSME Smart Logistics backend!

## Support

If you encounter any issues:
- Check the Troubleshooting section above
- Review PostgreSQL logs: `C:\Program Files\PostgreSQL\14\data\log`
- Verify services are running in Windows Services
- Check firewall settings if connecting remotely

---

**Need help?** Check the main setup guide: `backend/SETUP_GUIDE.md`
