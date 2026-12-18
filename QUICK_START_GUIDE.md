# Quick Start Guide - Multi-User Admin System

## 🚀 Getting Started in 5 Minutes

### Step 1: Access the Login Page

Open your browser and navigate to:
```
http://localhost:5174/#/login
```
or in production:
```
https://yourwebsite.com/#/login
```

### Step 2: Login as Super Admin

Use the default credentials:
- **Email:** `admin@ramaiahcapital.com`
- **Password:** `Welcome@123`

![Login Screen](https://via.placeholder.com/800x400?text=Login+Screen)

### Step 3: Create Your First Staff Account

1. After logging in, click **"Accounts"** tab in the left sidebar
2. Click the **"Create Account"** button (top right)
3. Fill in the form:

#### Example: Creating HR Manager Account
```
Full Name: Jane Smith
Email: hr@ramaiahcapital.com
Password: HRPass2024!
Role: HR Manager
```

4. The permissions will auto-fill based on role, but you can customize:
   - ✅ Dashboard Overview
   - ✅ Career Applications
   - ✅ Loan Applications

5. Click **"Create Account"**

### Step 4: Test the New Account

1. Click **Logout** (top right, red button)
2. Login with the new credentials:
   - Email: `hr@ramaiahcapital.com`
   - Password: `HRPass2024!`

3. Notice that only the tabs they have permission to see are visible!

### Step 5: Manage Permissions

1. Login back as Super Admin
2. Go to **Accounts** tab
3. Click the **Edit** (pencil icon) on any user
4. Add or remove permissions by checking/unchecking boxes
5. Click **"Update Account"**

---

## 🎭 Test Scenarios

### Scenario 1: HR Manager

**Create Account:**
- Name: Sarah Johnson
- Email: sarah.hr@ramaiahcapital.com
- Password: Sarah@HR123
- Role: HR Manager

**Can Access:**
- ✅ Dashboard
- ✅ Careers (view job applications)
- ✅ Loan Applications

**Cannot Access:**
- ❌ Company Info
- ❌ Hero Section
- ❌ Loan Products
- ❌ Accounts Management

### Scenario 2: Content Manager

**Create Account:**
- Name: Mike Content
- Email: mike.content@ramaiahcapital.com
- Password: Mike@Content123
- Role: Content Manager

**Can Access:**
- ✅ Dashboard
- ✅ Company Info
- ✅ Hero Section
- ✅ About Pages
- ✅ FAQ
- ✅ Images
- ✅ Footer/Navbar

**Cannot Access:**
- ❌ Loan Applications
- ❌ Careers
- ❌ Accounts Management

### Scenario 3: Loan Officer

**Create Account:**
- Name: John Loans
- Email: john.loans@ramaiahcapital.com
- Password: John@Loan123
- Role: Loan Officer

**Can Access:**
- ✅ Dashboard
- ✅ Loan Products
- ✅ Loan Applications
- ✅ Testimonials

**Cannot Access:**
- ❌ Content sections
- ❌ Careers
- ❌ Accounts Management

---

## 🛠️ Common Tasks

### How to Add a New Permission to Existing User

1. Login as Super Admin
2. Navigate to **Accounts** tab
3. Click **Edit** (pencil icon) on the user
4. Scroll to **"Access Permissions"** section
5. Check the new permission boxes
6. Click **"Update Account"**

### How to Deactivate a User (Without Deleting)

1. Go to **Accounts** tab
2. Click on the **Status badge** (green "Active")
3. It will toggle to gray "Inactive"
4. User cannot login anymore, but account is preserved

### How to Reactivate a User

1. Go to **Accounts** tab
2. Find the inactive user (gray badge)
3. Click on the **Status badge** (gray "Inactive")
4. It will toggle to green "Active"
5. User can login again

### How to Delete a User

1. Go to **Accounts** tab
2. Click **Delete** (trash icon) on the user row
3. Confirm the deletion
4. User is permanently removed

**⚠️ Note:** You cannot delete the last Super Admin account!

### How to Change User Role

1. Go to **Accounts** tab
2. Click **Edit** on the user
3. Select new role from dropdown
4. Permissions will auto-update to role defaults
5. Customize permissions if needed
6. Click **"Update Account"**

---

## 🎯 URL Routes

| URL | Purpose | Access |
|-----|---------|--------|
| `/#/login` | Staff login page | Public |
| `/#/admin` | Legacy admin login (redirects to /login) | Public |
| `/#/admin/dashboard` | Admin dashboard | Protected |
| `/#/user/login` | Customer/User login | Public |

---

## 🔐 Security Tips

### For Super Admin

1. **Change default password immediately:**
   - Login as admin
   - Go to Accounts tab
   - Edit admin account
   - Update password
   - Click Update Account

2. **Create role-specific accounts:**
   - Don't share Super Admin credentials
   - Create separate accounts for each staff member
   - Assign minimum required permissions

3. **Regular audits:**
   - Review active accounts monthly
   - Deactivate accounts of departed employees
   - Review and update permissions as roles change

4. **Backup your data:**
   - Users are stored in localStorage
   - Export data regularly if not using backend

### For Staff Members

1. **Keep credentials secure:**
   - Don't share your login details
   - Use a strong password
   - Logout when done

2. **Report issues:**
   - Contact IT admin if you can't access required features
   - Report any suspicious activity

---

## 📱 Mobile Access

The admin panel is responsive but works best on:
- Desktop: ✅ Full experience
- Tablet: ✅ Good experience
- Mobile: ⚠️ Limited (sidebar collapses)

**Recommendation:** Use desktop/laptop for admin tasks.

---

## 🆘 Troubleshooting

### "Invalid email or password"
- Check email is correct
- Check password (case-sensitive)
- Verify account is Active
- Contact Super Admin

### "Tabs missing after login"
- You may not have permission to those sections
- Contact Super Admin to grant access
- Logout and login again after permission update

### "Cannot create new user"
- Verify you're Super Admin
- Email might already be in use
- Password must be 8+ characters

### "Forgot Super Admin password"
**Emergency Reset:**
1. Open browser console (F12)
2. Paste and run:
```javascript
localStorage.removeItem('rc_admin_users');
localStorage.removeItem('rc_current_admin_user');
location.reload();
```
3. Login with default credentials
4. **Create backup admin account immediately**

---

## 📚 Next Steps

After basic setup:

1. ✅ Change default Super Admin password
2. ✅ Create accounts for all staff members
3. ✅ Test each account to verify permissions
4. ✅ Train staff on using their dashboards
5. ✅ Set up regular backup routine
6. ✅ Document your custom permission assignments

---

## 📞 Need Help?

Refer to the complete documentation:
- `MULTI_USER_SYSTEM_DOCUMENTATION.md` - Full technical documentation
- Contact IT Administrator for access issues
- Check browser console for error messages

---

**Happy Managing! 🎉**
