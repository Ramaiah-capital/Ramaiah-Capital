# Setup Checklist - Multi-User Admin System

## 🚀 Initial Setup (First Time)

### Phase 1: Verify Installation
- [ ] Application is running (`npm run dev`)
- [ ] No build errors
- [ ] Browser console shows no errors
- [ ] Navigate to `http://localhost:5174/#/login` successfully

### Phase 2: Test Super Admin Access
- [ ] Login with default credentials:
  - Email: `admin@ramaiahcapital.com`
  - Password: `Welcome@123`
- [ ] Successfully redirected to dashboard
- [ ] All tabs visible in sidebar (17 tabs + Accounts)
- [ ] User info shows in header ("Super Admin • SUPER_ADMIN")
- [ ] Can navigate between tabs

### Phase 3: Access Account Management
- [ ] Click "Accounts" tab in sidebar
- [ ] Account management page loads
- [ ] See default Super Admin in user table
- [ ] "Create Account" button visible

---

## 👥 Creating Test Accounts

### Create HR Manager Account
- [ ] Click "Create Account" button
- [ ] Fill in form:
  ```
  Name: Test HR Manager
  Email: hr.test@ramaiahcapital.com
  Password: TestHR@123
  Role: HR Manager
  ```
- [ ] Verify permissions auto-filled:
  - [x] Dashboard Overview
  - [x] Career Applications
  - [x] Loan Applications
- [ ] Click "Create Account"
- [ ] Success message appears
- [ ] New user appears in table

### Create Content Manager Account
- [ ] Click "Create Account" button
- [ ] Fill in form:
  ```
  Name: Test Content Manager
  Email: content.test@ramaiahcapital.com
  Password: TestContent@123
  Role: Content Manager
  ```
- [ ] Verify permissions auto-filled (13 content-related permissions)
- [ ] Click "Create Account"
- [ ] Success message appears
- [ ] New user appears in table

### Create Loan Officer Account
- [ ] Click "Create Account" button
- [ ] Fill in form:
  ```
  Name: Test Loan Officer
  Email: loan.test@ramaiahcapital.com
  Password: TestLoan@123
  Role: Loan Officer
  ```
- [ ] Verify permissions auto-filled:
  - [x] Dashboard Overview
  - [x] Loan Products
  - [x] Loan Applications
  - [x] Testimonials
- [ ] Click "Create Account"
- [ ] Success message appears
- [ ] New user appears in table

---

## 🧪 Testing User Accounts

### Test HR Manager Login
- [ ] Logout from Super Admin
- [ ] Login with HR credentials
- [ ] Verify dashboard loads
- [ ] Check sidebar shows only:
  - [x] Careers
  - [x] Loan Applications
- [ ] Verify "Accounts" tab NOT visible
- [ ] Verify other content tabs NOT visible
- [ ] Navigate to Careers tab
- [ ] Verify careers content loads
- [ ] Navigate to Loan Applications tab
- [ ] Verify applications load

### Test Content Manager Login
- [ ] Logout from HR account
- [ ] Login with Content Manager credentials
- [ ] Verify dashboard loads
- [ ] Check sidebar shows content tabs:
  - [x] Company Info
  - [x] Navbar
  - [x] Hero Section
  - [x] Quick Actions
  - [x] Why Choose Us
  - [x] How It Works
  - [x] About (Home)
  - [x] About Page
  - [x] CTA Banner
  - [x] FAQ
  - [x] Footer
  - [x] Images
- [ ] Verify "Accounts" tab NOT visible
- [ ] Verify "Careers" tab NOT visible
- [ ] Verify "Loan Applications" tab NOT visible
- [ ] Test navigating to 2-3 tabs
- [ ] Verify content loads properly

### Test Loan Officer Login
- [ ] Logout from Content Manager
- [ ] Login with Loan Officer credentials
- [ ] Verify dashboard loads
- [ ] Check sidebar shows only:
  - [x] Loan Products
  - [x] Loan Applications
  - [x] Testimonials
- [ ] Verify "Accounts" tab NOT visible
- [ ] Navigate to each available tab
- [ ] Verify content loads properly

---

## ✏️ Testing Permission Updates

### Update HR Manager Permissions
- [ ] Login as Super Admin
- [ ] Go to Accounts tab
- [ ] Click Edit (pencil icon) on HR Manager
- [ ] Add "FAQ" permission (check the box)
- [ ] Click "Update Account"
- [ ] Success message appears
- [ ] Logout and login as HR Manager
- [ ] Verify "FAQ" tab now visible
- [ ] Verify can access FAQ content

### Remove Permission from Content Manager
- [ ] Login as Super Admin
- [ ] Go to Accounts tab
- [ ] Click Edit on Content Manager
- [ ] Uncheck "Images" permission
- [ ] Click "Update Account"
- [ ] Logout and login as Content Manager
- [ ] Verify "Images" tab NOT visible anymore

---

## 🔐 Testing Security Features

### Test Invalid Login
- [ ] Logout from any account
- [ ] Try login with wrong email
- [ ] Verify error message: "Invalid email or password"
- [ ] Try login with wrong password
- [ ] Verify error message displays
- [ ] Try login with empty fields
- [ ] Verify validation message

### Test Inactive User
- [ ] Login as Super Admin
- [ ] Go to Accounts tab
- [ ] Click Status badge on HR Manager (toggle to Inactive)
- [ ] Verify badge changes to gray "Inactive"
- [ ] Logout
- [ ] Try login with HR Manager credentials
- [ ] Verify login fails with appropriate error
- [ ] Login back as Super Admin
- [ ] Reactivate HR Manager account
- [ ] Logout and login as HR Manager
- [ ] Verify login works now

### Test Protected Routes
- [ ] Logout from all accounts
- [ ] Manually navigate to: `http://localhost:5174/#/admin/dashboard`
- [ ] Verify redirected to login page
- [ ] Login with any valid account
- [ ] Verify redirected to dashboard

### Test Cannot Delete Last Super Admin
- [ ] Login as Super Admin
- [ ] Go to Accounts tab
- [ ] Try to delete the Super Admin account
- [ ] Verify error message prevents deletion

---

## 🎨 Testing UI/UX

### Login Page UI
- [ ] Login page displays correctly
- [ ] Form is centered and styled
- [ ] Shield icon visible
- [ ] "Staff Portal" heading
- [ ] "Ramaiah Capital NBFC" subtitle
- [ ] Email field has mail icon
- [ ] Password field has lock icon
- [ ] Show/Hide password toggle works
- [ ] "Back to Website" link works
- [ ] Responsive on mobile (if applicable)

### Dashboard UI
- [ ] Header shows user name and role
- [ ] Sidebar can be toggled (mobile)
- [ ] All tabs have icons
- [ ] Active tab highlighted in orange
- [ ] "Save All" button works
- [ ] "Preview" button opens website
- [ ] Logout button works
- [ ] Save notification appears after save

### Account Management UI
- [ ] Table displays all users
- [ ] User avatars/icons show
- [ ] Role badges colored correctly
- [ ] Status badges toggle on click
- [ ] Action buttons (view/edit/delete) work
- [ ] Create modal opens/closes
- [ ] Edit modal opens/closes
- [ ] View permissions modal works
- [ ] Form validation works
- [ ] Success/error messages display

---

## 📱 Testing on Different Browsers

### Chrome/Edge
- [ ] All features work
- [ ] No console errors
- [ ] UI renders correctly

### Firefox
- [ ] All features work
- [ ] No console errors
- [ ] UI renders correctly

### Safari (if Mac available)
- [ ] All features work
- [ ] No console errors
- [ ] UI renders correctly

---

## 🔄 Testing Data Persistence

### Test Session Persistence
- [ ] Login as any user
- [ ] Navigate to a specific tab
- [ ] Refresh the page (F5)
- [ ] Verify still logged in
- [ ] Verify same tab active

### Test Account Data Persistence
- [ ] Create a new account
- [ ] Close browser completely
- [ ] Reopen browser
- [ ] Navigate to admin panel
- [ ] Verify created account still exists

### Test Permission Changes Persistence
- [ ] Update user permissions
- [ ] Refresh page
- [ ] Check user again
- [ ] Verify changes persisted

---

## 🚨 Emergency Testing

### Super Admin Password Reset
- [ ] Open browser console (F12)
- [ ] Run emergency reset command:
  ```javascript
  localStorage.removeItem('rc_admin_users');
  localStorage.removeItem('rc_current_admin_user');
  location.reload();
  ```
- [ ] Verify default Super Admin recreated
- [ ] Login with default credentials works
- [ ] Verify all previously created accounts are gone (expected)

---

## 📊 Performance Testing

### Load Testing
- [ ] Create 10+ test accounts
- [ ] Verify accounts table loads quickly
- [ ] Verify no lag when opening modals
- [ ] Verify no lag when switching tabs

### Data Validation
- [ ] Try creating user with existing email
- [ ] Verify error: "Email already exists"
- [ ] Try creating user with password < 8 chars
- [ ] Verify error: "Password must be at least 8 characters"
- [ ] Try saving with empty required fields
- [ ] Verify validation errors appear

---

## ✅ Production Readiness

### Pre-Deployment
- [ ] All above tests passed
- [ ] Default Super Admin password CHANGED
- [ ] Backup Super Admin account created
- [ ] All production staff accounts created
- [ ] All permissions verified
- [ ] Documentation reviewed
- [ ] Staff training completed
- [ ] Support plan in place

### Post-Deployment
- [ ] Production URL works: `https://yoursite.com/#/login`
- [ ] SSL certificate valid
- [ ] All accounts work on production
- [ ] No console errors in production
- [ ] Backup system in place
- [ ] Monitoring set up

---

## 📋 Final Checklist

### Documentation
- [ ] Read `MULTI_USER_SYSTEM_DOCUMENTATION.md`
- [ ] Read `QUICK_START_GUIDE.md`
- [ ] Read `IMPLEMENTATION_SUMMARY.md`
- [ ] Understand emergency procedures
- [ ] Know how to create accounts
- [ ] Know how to manage permissions

### Training
- [ ] Super Admin trained
- [ ] HR staff trained
- [ ] Content managers trained
- [ ] Loan officers trained
- [ ] Support procedures documented

### Backup & Recovery
- [ ] Backup procedure documented
- [ ] Recovery procedure tested
- [ ] Emergency contacts listed
- [ ] Escalation process defined

---

## 🎉 Sign-off

Once all items are checked:

**Tested By:** ___________________________  
**Date:** ___________________________  
**Signature:** ___________________________  

**Approved for Production:** ☐ Yes ☐ No  
**Notes:** ___________________________

---

**You're Ready to Go Live! 🚀**
