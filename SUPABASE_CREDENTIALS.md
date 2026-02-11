# Supabase Database Credentials

## ⚠️ SECURITY WARNING
**This file contains sensitive credentials. DO NOT commit to version control!**

## Database Connection Details

### Password
```
IntelligentLogistics@12345
```

### Connection String Format
```
postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/postgres
```

### Environment Variables

Add these to your `.env` files:

#### Backend API Server (.env)
```env
# Supabase Database
DB_HOST=your-project-ref.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=IntelligentLogistics@12345supabase

# Or use connection string
DATABASE_URL=postgresql://postgres:IntelligentLogistics@12345@your-project-ref.supabase.co:5432/postgres
```

#### Agents Service (.env)
```env
DB_HOST=your-project-ref.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=IntelligentLogistics@12345supabase
```

## Security Best Practices

1. **Never commit this file to Git**
   - Add to `.gitignore`: `SUPABASE_CREDENTIALS.md`
   
2. **Use environment variables**
   - Store in `.env` files (already in `.gitignore`)
   
3. **Rotate passwords regularly**
   - Change password every 90 days
   - Update in Supabase dashboard
   
4. **Use connection pooling**
   - Enable in Supabase settings
   - Use transaction mode for better performance

5. **Enable SSL**
   - Always use SSL for production
   - Add `?sslmode=require` to connection string

## Quick Setup Commands

### Update Backend .env
```powershell
cd msme-smart-logistics/backend/api-server
# Edit .env file and add password
```

### Update Agents Service .env
```powershell
cd msme-smart-logistics/backend/agents-service
# Edit .env file and add password
```

### Test Connection
```powershell
cd msme-smart-logistics/backend
node validate-supabase-connection.js
```

## Supabase Dashboard Access

- **URL**: https://supabase.com/dashboard
- **Project**: [Your Project Name]
- **Database Password**: IntelligentLogistics@12345

## Connection Pooler

For production, use Supabase's connection pooler:

```
postgresql://postgres.your-project-ref:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres
```

## Backup Information

- **Automatic Backups**: Enabled in Supabase
- **Backup Frequency**: Daily
- **Retention**: 7 days (free tier) / 30 days (pro tier)

## Support

If you need to reset the password:
1. Go to Supabase Dashboard
2. Settings → Database
3. Reset Database Password
4. Update all `.env` files

---

**Last Updated**: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
