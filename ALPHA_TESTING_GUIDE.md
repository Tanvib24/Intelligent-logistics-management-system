# Alpha Testing Setup Guide

## Current Status
- Database has sample/dummy data for development
- Need to prepare for real MSME alpha testing

## Recommended Approach: Clean Slate

### Step 1: Backup Current Database
```powershell
# Create backup
pg_dump -U postgres -d logistics_core1 > backup_before_alpha.sql
```

### Step 2: Clean Sample Data

**Option A: Keep Only Your Account (Recommended)**
```sql
-- Delete all sample users except yours
DELETE FROM core.users WHERE email != 'maheenmeshram.skill02@gmail.com';

-- Delete all sample shipments
DELETE FROM core.shipment_items;
DELETE FROM core.shipments;

-- Delete sample vehicles and drivers
DELETE FROM core.drivers;
DELETE FROM core.vehicles;

-- Delete sample warehouses
DELETE FROM warehouse.warehouses;

-- Delete sample MSMEs (except yours if linked)
DELETE FROM core.msmes WHERE msme_id != 'b10f0da1-01a9-46c5-9905-6d8fd2ef6fd5';
```

**Option B: Keep Some Demo Data**
```sql
-- Mark demo data clearly
UPDATE core.msmes SET name = 'DEMO - ' || name WHERE msme_id != 'b10f0da1-01a9-46c5-9905-6d8fd2ef6fd5';
UPDATE core.users SET name = 'DEMO - ' || name WHERE email != 'maheenmeshram.skill02@gmail.com';
```

### Step 3: Create Alpha Tester Accounts

**For Each Alpha Tester:**

1. **Create their MSME company first**
2. **Create their user account**
3. **Link them together**

**Example Script:**
```javascript
// Create MSME and User for Alpha Tester
const { Pool } = require('pg');
const bcrypt = require('bcrypt');

async function createAlphaTester(companyName, userName, userEmail, role) {
  const pool = new Pool({
    host: 'localhost',
    database: 'logistics_core1',
    user: 'postgres',
    password: 'your_password'
  });

  try {
    // 1. Create MSME
    const msmeResult = await pool.query(
      `INSERT INTO core.msmes (msme_id, name, city_type) 
       VALUES (gen_random_uuid(), $1, 'urban') 
       RETURNING msme_id`,
      [companyName]
    );
    const msmeId = msmeResult.rows[0].msme_id;

    // 2. Create User
    const hashedPassword = await bcrypt.hash('TempPassword123!', 10);
    await pool.query(
      `INSERT INTO core.users (user_id, email, password_hash, name, role, msme_id, is_active) 
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, true)`,
      [userEmail, hashedPassword, userName, role, msmeId]
    );

    console.log(`✅ Created: ${userName} (${userEmail}) for ${companyName}`);
    console.log(`   Temporary Password: TempPassword123!`);
    console.log(`   MSME ID: ${msmeId}\n`);

  } finally {
    await pool.end();
  }
}

// Usage:
createAlphaTester('ABC Manufacturing', 'Rajesh Kumar', 'rajesh@abcmfg.com', 'MSME_Seller');
createAlphaTester('XYZ Distributors', 'Priya Sharma', 'priya@xyzdist.com', 'MSME_Buyer');
```

## Alpha Testing Workflow

### Week 1: Onboarding
1. **Send credentials** to alpha testers
2. **Schedule onboarding call** (30 mins each)
3. **Walk through basic features**:
   - Login
   - Dashboard overview
   - Create first warehouse
   - Add first vehicle/driver

### Week 2-3: Real Usage
1. **Seller creates shipments**
2. **Buyer tracks orders**
3. **Monitor system performance**
4. **Collect feedback daily**

### Week 4: Review & Iterate
1. **Analyze usage patterns**
2. **Fix critical bugs**
3. **Implement quick wins**
4. **Plan beta testing**

## What to Provide Alpha Testers

### 1. Access Credentials
```
Email: [their email]
Password: TempPassword123!
URL: http://localhost:5173 (or your hosted URL)

Please change your password after first login!
```

### 2. Quick Start Guide
- How to log in
- How to create a shipment
- How to track deliveries
- How to add vehicles/drivers
- How to manage warehouses

### 3. Feedback Form
- What works well?
- What's confusing?
- What's missing?
- Any bugs encountered?
- Feature requests?

## Monitoring During Alpha

### Daily Checks
- [ ] Check error logs
- [ ] Monitor API response times
- [ ] Review user activity
- [ ] Check for failed shipments
- [ ] Verify data integrity

### Weekly Reviews
- [ ] Analyze usage patterns
- [ ] Review feedback
- [ ] Prioritize fixes
- [ ] Update documentation
- [ ] Plan improvements

## Data Privacy & Security

### Important Notes
1. **Real data**: Treat all alpha data as confidential
2. **Backups**: Daily automated backups
3. **Access control**: Only alpha testers can see their data
4. **Audit trail**: All actions logged
5. **Data deletion**: Provide option to delete test data

### GDPR Compliance
- Get consent for data collection
- Explain what data is stored
- Provide data export option
- Allow account deletion

## Troubleshooting

### Common Issues

**Issue: Tester can't log in**
- Verify email is correct
- Check password was sent
- Confirm account is active
- Check role is assigned

**Issue: Tester can't create shipment**
- Verify they have MSME_Seller role
- Check warehouse exists
- Verify vehicle/driver available
- Check form validation

**Issue: Data not showing**
- Verify role-based filtering
- Check MSME ID linkage
- Confirm data was saved
- Review API responses

## Success Metrics

### Track These KPIs
1. **User Engagement**
   - Daily active users
   - Time spent in system
   - Features used most

2. **System Performance**
   - API response times
   - Error rates
   - Uptime percentage

3. **Feature Adoption**
   - Shipments created
   - Tracking views
   - Map usage
   - Dashboard visits

4. **User Satisfaction**
   - Feedback scores
   - Bug reports
   - Feature requests
   - Would they recommend?

## Next Steps After Alpha

### If Successful
1. Fix critical bugs
2. Implement top feature requests
3. Improve documentation
4. Plan beta testing (more users)
5. Consider production deployment

### If Issues Found
1. Analyze root causes
2. Prioritize fixes
3. Re-test internally
4. Schedule alpha round 2
5. Iterate until stable

## Contact & Support

**For Alpha Testers:**
- Email: maheenmeshram.skill02@gmail.com
- Response time: Within 24 hours
- Emergency: [Your phone number]

**For Technical Issues:**
- Create GitHub issue
- Email with screenshots
- Schedule debug session

---

**Remember:** Alpha testing is about learning and improving. Expect issues, gather feedback, and iterate quickly!
