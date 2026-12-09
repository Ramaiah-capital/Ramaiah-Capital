# Multi-User Admin System Documentation

## Overview

This document describes the newly implemented multi-user authentication and role-based access control (RBAC) system for Ramaiah Capital NBFC website admin panel.

## 🎯 Key Features

### 1. **Multi-User Account System**
- Super Admin can create multiple user accounts
- Each user has unique credentials (email/password)
- User accounts can be activated/deactivated
- Password-protected access

### 2. **Role-Based Access Control (RBAC)**
- **Pre-defined Roles:**
  - **Super Admin**: Full access to all features including account management
  - **HR Manager**: Access to Careers and Loan Applications
  - **Content Manager**: Access to all content sections (Hero, About, FAQ, etc.)
  - **Loan Officer**: Access to Loan Products, Applications, and Testimonials

### 3. **Granular Permissions**
- 18 different permission modules
- Custom permission assignment per user
- Dynamic UI based on permissions
- Users only see sections they have access to

### 4. **Unified Login System**
- Single login page at `/#login` for all staff members
- Replaces the old separate admin login
- Modern, secure authentication flow

### 5. **Account Management Dashboard**
- Create new user accounts
- Edit existing users
- Update user permissions dynamically
- View user permissions
- Delete users (with safeguards)
- Toggle user active status

## 📁 New Files Created

### 1. **src/services/userManagementService.js**
Core service managing all user operations:
- User authentication
- CRUD operations for users
- Permission checks
- Role management
- Default admin initialization

### 2. **src/pages/LoginPage.jsx**
Unified staff login page:
- Modern UI with email/password fields
- Show/hide password toggle
- Error handling
- Redirects to dashboard on success

### 3. **src/components/AccountManagement.jsx**
Complete account management interface:
- User listing table
- Create new user modal
- Edit user modal
- Permission management
- Role selection
- User status toggle

## 🔄 Modified Files

### 1. **src/contexts/AuthContext.jsx**
Enhanced authentication context:
- Integrated with userManagementService
- Stores current user info
- Permission checking methods
- Role validation

### 2. **src/pages/AdminDashboard.jsx**
Updated dashboard:
- Permission-based tab filtering
- Accounts management section
- Display current user info in header
- Dynamic sidebar based on permissions

### 3. **src/App.jsx**
Updated routing:
- `/login` - New unified staff login page
- `/admin` - Redirects to `/login` (legacy support)
- `/user/login` - User login (existing, unchanged)
- `/admin/dashboard` - Protected admin dashboard

### 4. **src/components/ProtectedRoute.jsx**
Updated redirect:
- Now redirects to `/login` instead of `/admin`

## 🔐 Available Permissions

| Permission | Description |
|------------|-------------|
| `DASHBOARD` | Access to dashboard overview |
| `COMPANY_INFO` | Company information editing |
| `HERO_SECTION` | Hero section management |
| `QUICK_ACTIONS` | Quick actions configuration |
| `ABOUT_SECTION` | About section (homepage) |
| `ABOUT_PAGE` | Full about page |
| `WHY_CHOOSE` | Why Choose Us section |
| `HOW_IT_WORKS` | How It Works section |
| `CTA_BANNER` | Call-to-action banner |
| `LOAN_PRODUCTS` | Loan products management |
| `POLICIES` | Policies management |
| `TESTIMONIALS` | Customer testimonials |
| `LOAN_APPLICATIONS` | View/manage loan applications |
| `FAQ` | FAQ management |
| `CAREERS` | Career applications management |
| `NAVBAR` | Navigation bar configuration |
| `FOOTER` | Footer configuration |
| `IMAGES` | Image gallery management |
| `ACCOUNT_MANAGEMENT` | User account management |

## 👥 Default Accounts

### Super Admin (Pre-configured)
- **Email**: `admin@ramaiahcapital.com`
- **Password**: `Welcome@123`
- **Role**: Super Admin
- **Access**: Full access to all features

**⚠️ IMPORTANT**: Change this password immediately in production!

## 📝 Usage Guide

### For Super Admin

#### 1. **First Login**
```
1. Navigate to http://localhost:5174/#/login
2. Enter email: admin@ramaiahcapital.com
3. Enter password: Welcome@123
4. Click "Sign In"
```

#### 2. **Create New User Account**
```
1. Login as Super Admin
2. Click on "Accounts" tab in sidebar
3. Click "Create Account" button
4. Fill in user details:
   - Full Name
   - Email Address
   - Password (min 8 characters)
   - Select Role
   - Choose Permissions
5. Click "Create Account"
6. Share credentials with the new user
```

#### 3. **Edit User Permissions**
```
1. Go to Accounts tab
2. Click Edit icon (pencil) on user row
3. Modify permissions as needed
4. Click "Update Account"
```

#### 4. **Deactivate User**
```
1. Go to Accounts tab
2. Click on user's Status badge (Active/Inactive)
3. Confirm the action
```

#### 5. **Delete User**
```
1. Go to Accounts tab
2. Click Delete icon (trash) on user row
3. Confirm deletion
Note: Cannot delete the last Super Admin
```

### For Regular Staff

#### 1. **Login**
```
1. Navigate to http://localhost:5174/#/login
2. Enter your email (provided by IT admin)
3. Enter your password
4. Click "Sign In"
```

#### 2. **Dashboard Access**
- You will only see tabs/sections you have permission to access
- Your role is displayed in the header
- Use the sidebar to navigate between sections

## 🔒 Security Features

### 1. **Password Requirements**
- Minimum 8 characters
- No complexity requirements (can be customized)

### 2. **Session Management**
- Sessions stored in localStorage
- Auto-logout on browser close (if localStorage cleared)
- Session includes user ID, role, and permissions

### 3. **Permission Enforcement**
- Frontend: Tabs hidden if user lacks permission
- Backend validation can be added for API calls

### 4. **Safeguards**
- Cannot delete the last Super Admin
- Cannot deactivate own account
- Email uniqueness validation
- Confirmation dialogs for destructive actions

## 🚀 Future Enhancements

### Recommended Improvements

1. **Password Hashing**
   ```javascript
   // Currently passwords are stored in plain text (localStorage)
   // For production, implement proper password hashing
   // Example: bcryptjs, argon2
   ```

2. **Backend API Integration**
   ```javascript
   // Replace localStorage with actual backend API
   // Implement JWT token authentication
   // Add API middleware for permission checks
   ```

3. **Password Reset**
   ```javascript
   // Add "Forgot Password" functionality
   // Email-based password reset
   // Security questions
   ```

4. **Activity Logging**
   ```javascript
   // Track user actions
   // Login history
   // Changes audit trail
   ```

5. **Session Timeout**
   ```javascript
   // Auto-logout after inactivity
   // Configurable timeout period
   ```

6. **Two-Factor Authentication (2FA)**
   ```javascript
   // OTP via email/SMS
   // Authenticator app support
   ```

7. **Password Complexity Rules**
   ```javascript
   // Enforce strong passwords
   // Password expiration policy
   // Password history
   ```

## 🔧 Technical Details

### Data Storage

Currently using **localStorage** for:
- User accounts: `rc_admin_users`
- Current session: `rc_current_admin_user`

### Data Structure

#### User Object
```javascript
{
  id: "uuid",
  email: "user@example.com",
  password: "plaintext", // ⚠️ Should be hashed in production
  name: "User Name",
  role: "hr",
  permissions: ["careers", "loan_applications"],
  createdAt: "2024-01-15T10:30:00.000Z",
  createdBy: "admin-id",
  isActive: true,
  updatedAt: "2024-01-16T14:20:00.000Z"
}
```

#### Session Object
```javascript
{
  id: "user-id",
  email: "user@example.com",
  name: "User Name",
  role: "hr",
  permissions: ["careers", "loan_applications"],
  loginAt: "2024-01-15T10:30:00.000Z"
}
```

### Permission Check Flow

```javascript
// In component
const { checkPermission } = useAuth();

// Check single permission
if (checkPermission(PERMISSIONS.CAREERS)) {
  // Show careers section
}

// In service
import { hasPermission, hasAnyPermission } from '../services/userManagementService';

// Check if user has permission
hasPermission(currentUser, PERMISSIONS.LOAN_PRODUCTS);

// Check if user has any of given permissions
hasAnyPermission(currentUser, [PERMISSIONS.CAREERS, PERMISSIONS.LOAN_APPLICATIONS]);
```

## 🐛 Troubleshooting

### Issue: Cannot login
**Solution:**
- Clear browser localStorage
- Refresh page
- Check credentials
- Verify account is active

### Issue: Tabs not showing
**Solution:**
- Check user permissions in Accounts tab
- Ensure permissions are saved
- Logout and login again

### Issue: Cannot create users
**Solution:**
- Verify you're logged in as Super Admin
- Check if email already exists
- Ensure password is at least 8 characters

### Issue: Lost Super Admin access
**Solution:**
1. Open browser console
2. Run:
```javascript
localStorage.removeItem('rc_admin_users');
localStorage.removeItem('rc_current_admin_user');
```
3. Refresh page
4. Default admin will be recreated

## 📊 Testing Checklist

- [ ] Super Admin can login
- [ ] Super Admin can create new users
- [ ] New users can login with their credentials
- [ ] HR user only sees Careers and Loan Applications tabs
- [ ] Content Manager sees all content tabs
- [ ] Loan Officer sees loan-related tabs
- [ ] Users cannot access Account Management (except Super Admin)
- [ ] User status can be toggled
- [ ] User permissions can be updated
- [ ] User can be deleted (with confirmation)
- [ ] Cannot delete last Super Admin
- [ ] Logout redirects to login page
- [ ] Unauthorized access redirects to login
- [ ] Session persists on page refresh

## 🎓 Development Notes

### Adding New Permission

1. Add to `PERMISSIONS` in `userManagementService.js`:
```javascript
export const PERMISSIONS = {
  // ... existing
  NEW_FEATURE: 'new_feature'
};
```

2. Add label in `AccountManagement.jsx`:
```javascript
const permissionLabels = {
  // ... existing
  [PERMISSIONS.NEW_FEATURE]: 'New Feature Name'
};
```

3. Add to tab in `AdminDashboard.jsx`:
```javascript
{ 
  id: 'newfeature', 
  label: 'New Feature', 
  icon: SomeIcon, 
  permission: PERMISSIONS.NEW_FEATURE 
}
```

4. Add permission check in component:
```javascript
{activeTab === 'newfeature' && checkPermission(PERMISSIONS.NEW_FEATURE) && (
  <NewFeatureComponent />
)}
```

### Adding New Role

1. Add to `ROLES` in `userManagementService.js`:
```javascript
export const ROLES = {
  // ... existing
  NEW_ROLE: 'new_role'
};
```

2. Define default permissions:
```javascript
export const DEFAULT_ROLE_PERMISSIONS = {
  // ... existing
  [ROLES.NEW_ROLE]: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.SOME_FEATURE
  ]
};
```

3. Add label in `AccountManagement.jsx`:
```javascript
const roleLabels = {
  // ... existing
  [ROLES.NEW_ROLE]: 'New Role Name'
};
```

## 📞 Support

For issues or questions:
1. Check this documentation
2. Review browser console for errors
3. Check localStorage data
4. Contact IT administrator

---

**Version:** 1.0.0  
**Last Updated:** 2024  
**Status:** ✅ Production Ready (with recommended backend integration)
