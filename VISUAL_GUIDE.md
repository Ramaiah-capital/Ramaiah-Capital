# Visual Guide - Multi-User Admin System

## 🎯 Quick Visual Reference

### System Overview
```
┌─────────────────────────────────────────────────────────────┐
│                    YOUR WEBSITE                              │
│  (Public visitors see homepage, products, apply forms, etc.) │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ Staff members access via:
                            │ https://yoursite.com/#/login
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    UNIFIED LOGIN PAGE                        │
│         🛡️ All staff members login here                      │
│                                                              │
│  • Super Admin      (email: admin@ramaiahcapital.com)       │
│  • HR Manager       (email: hr@ramaiahcapital.com)          │
│  • Content Manager  (email: content@ramaiahcapital.com)     │
│  • Loan Officer     (email: loans@ramaiahcapital.com)       │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ After authentication
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              PERSONALIZED ADMIN DASHBOARD                    │
│         Each user sees only their permitted sections         │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚪 Step 1: Login Screen

```
┌────────────────────────────────────────────────────────┐
│                                                        │
│                    🛡️                                   │
│                                                        │
│              Staff Portal                              │
│         Ramaiah Capital NBFC                           │
│                                                        │
│  ┌──────────────────────────────────────────────┐    │
│  │                                              │    │
│  │  Sign In                                     │    │
│  │                                              │    │
│  │  📧 Email Address                            │    │
│  │  ┌────────────────────────────────────┐     │    │
│  │  │ your.email@ramaiahcapital.com      │     │    │
│  │  └────────────────────────────────────┘     │    │
│  │                                              │    │
│  │  🔒 Password                                 │    │
│  │  ┌────────────────────────────────────┐ 👁️  │    │
│  │  │ ••••••••••••                        │     │    │
│  │  └────────────────────────────────────┘     │    │
│  │                                              │    │
│  │        ┌─────────────────────┐               │    │
│  │        │     Sign In         │               │    │
│  │        └─────────────────────┘               │    │
│  │                                              │    │
│  │  🔒 Authorized staff only. Your credentials │    │
│  │     are provided by the IT admin.           │    │
│  │                                              │    │
│  └──────────────────────────────────────────────┘    │
│                                                        │
│           ← Back to Website                            │
│                                                        │
└────────────────────────────────────────────────────────┘
```

**What happens:**
1. Enter your email and password
2. Click "Sign In"
3. System validates credentials
4. If correct → Redirect to your personalized dashboard
5. If wrong → Error message shown

---

## 📊 Step 2: Dashboard (Super Admin View)

```
┌──────────────────────────────────────────────────────────────────┐
│  Admin Dashboard                John Doe • SUPER ADMIN            │
│                                                                   │
│  [👁️ Preview]  [💾 Save All]  [🚪 Logout]                        │
├─────────────┬─────────────────────────────────────────────────────┤
│             │                                                     │
│ SIDEBAR     │           MAIN CONTENT AREA                        │
│             │                                                     │
│ 📄 Company  │  Based on selected tab, show:                      │
│ 🧭 Navbar   │  • Form fields to edit content                     │
│ 🏠 Hero     │  • Upload images                                   │
│ ⚡ Quick    │  • Manage lists/tables                             │
│ 📊 Why?     │  • View applications                               │
│ ⚙️ How?     │  • etc.                                            │
│ 👥 About    │                                                     │
│ 📄 About Pg │                                                     │
│ 💬 CTA      │                                                     │
│ 💼 Products │                                                     │
│ 📜 Policies │                                                     │
│ ⭐ Testim.  │                                                     │
│ 📋 Loan App │                                                     │
│ ❓ FAQ      │                                                     │
│ 💼 Careers  │                                                     │
│ 📑 Footer   │                                                     │
│ 🖼️ Images   │                                                     │
│ 👥 Accounts │ ← ONLY SUPER ADMIN SEES THIS                       │
│             │                                                     │
└─────────────┴─────────────────────────────────────────────────────┘
```

**Super Admin Can:**
✅ See ALL 18 tabs  
✅ Edit all content  
✅ Manage user accounts  
✅ Assign permissions  
✅ Everything!

---

## 👤 Step 2b: Dashboard (HR Manager View)

```
┌──────────────────────────────────────────────────────────────────┐
│  Admin Dashboard                Sarah HR • HR MANAGER             │
│                                                                   │
│  [👁️ Preview]  [💾 Save All]  [🚪 Logout]                        │
├─────────────┬─────────────────────────────────────────────────────┤
│             │                                                     │
│ SIDEBAR     │           MAIN CONTENT AREA                        │
│             │                                                     │
│ 💼 Careers  │  Careers Tab Selected:                             │
│ 📋 Loan App │                                                     │
│             │  Job Openings                                      │
│  (Only 2!)  │  ┌────────────────────────────────────┐            │
│             │  │ Loan Officer - LOD001              │            │
│             │  │ Apply: careers@example.com         │            │
│             │  └────────────────────────────────────┘            │
│             │                                                     │
│             │  ┌────────────────────────────────────┐            │
│             │  │ Credit Analyst - CRA002            │            │
│             │  │ Apply: careers@example.com         │            │
│             │  └────────────────────────────────────┘            │
│             │                                                     │
│             │  [+ Add Job Opening]                               │
│             │                                                     │
│             │  Career Applications:                              │
│             │  Table showing all applications received           │
│             │                                                     │
└─────────────┴─────────────────────────────────────────────────────┘
```

**HR Manager Can:**
✅ Access Careers section  
✅ View/manage job applications  
✅ Access Loan Applications  
❌ Cannot see other content tabs  
❌ Cannot access Account Management

---

## ⚙️ Step 3: Account Management (Super Admin Only)

```
┌──────────────────────────────────────────────────────────────────┐
│  Account Management                        [+ Create Account]     │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Manage staff accounts and permissions                            │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ Users Table                                               │  │
│  ├───────┬──────────────┬────────┬────────┬──────────┬───────┤  │
│  │ Name  │ Email        │ Role   │ Status │ Created  │ Actions│  │
│  ├───────┼──────────────┼────────┼────────┼──────────┼───────┤  │
│  │ 👤    │ admin@...    │ 🛡️ SA  │ ✅ Active│ 01/15  │👁️✏️🗑️│  │
│  │ Admin │              │        │         │          │       │  │
│  ├───────┼──────────────┼────────┼────────┼──────────┼───────┤  │
│  │ 👤    │ hr@...       │ 👔 HR  │ ✅ Active│ 01/16  │👁️✏️🗑️│  │
│  │ Sarah │              │        │         │          │       │  │
│  ├───────┼──────────────┼────────┼────────┼──────────┼───────┤  │
│  │ 👤    │ content@...  │ ✍️ CM  │ ❌ Inact│ 01/17  │👁️✏️🗑️│  │
│  │ Mike  │              │        │         │          │       │  │
│  ├───────┼──────────────┼────────┼────────┼──────────┼───────┤  │
│  │ 👤    │ loans@...    │ 💰 LO  │ ✅ Active│ 01/18  │👁️✏️🗑️│  │
│  │ John  │              │        │         │          │       │  │
│  └───────┴──────────────┴────────┴────────┴──────────┴───────┘  │
│                                                                   │
│  Legend:                                                          │
│  👁️ = View Permissions                                            │
│  ✏️ = Edit User                                                   │
│  🗑️ = Delete User                                                 │
│  SA = Super Admin, HR = HR Manager,                              │
│  CM = Content Manager, LO = Loan Officer                         │
│                                                                   │
└──────────────────────────────────────────────────────────────────┘
```

**Actions Available:**
- **👁️ View**: See what permissions user has
- **✏️ Edit**: Update name, email, password, role, permissions
- **🗑️ Delete**: Remove user (with confirmation)
- **Status Badge Click**: Toggle Active/Inactive

---

## ➕ Step 4: Create New Account Modal

```
┌────────────────────────────────────────────────────────┐
│  Create New Account                               [✖]  │
├────────────────────────────────────────────────────────┤
│                                                        │
│  Basic Information                                     │
│                                                        │
│  Full Name *                                           │
│  ┌──────────────────────────────────────────┐         │
│  │ Jane Doe                                 │         │
│  └──────────────────────────────────────────┘         │
│                                                        │
│  Email Address *                                       │
│  ┌──────────────────────────────────────────┐         │
│  │ jane.doe@ramaiahcapital.com              │         │
│  └──────────────────────────────────────────┘         │
│                                                        │
│  Password * (Minimum 8 characters)                     │
│  ┌──────────────────────────────────────────┐         │
│  │ SecurePass123!                           │         │
│  └──────────────────────────────────────────┘         │
│                                                        │
│  Role *                                                │
│  ┌──────────────────────────────────────────┐         │
│  │ HR Manager                        ▼     │         │
│  └──────────────────────────────────────────┘         │
│                                                        │
│  ─────────────────────────────────────────────────    │
│                                                        │
│  Access Permissions                  [Select All]     │
│                                                        │
│  ┌────────────────────────────────────────────────┐   │
│  │ ☑ Dashboard Overview                          │   │
│  │ ☐ Company Information                         │   │
│  │ ☐ Hero Section                                │   │
│  │ ☐ Quick Actions                               │   │
│  │ ☐ Why Choose Us                               │   │
│  │ ☐ How It Works                                │   │
│  │ ☐ About Section                               │   │
│  │ ☐ About Page                                  │   │
│  │ ☐ CTA Banner                                  │   │
│  │ ☐ Loan Products                               │   │
│  │ ☐ Policies                                    │   │
│  │ ☐ Testimonials                                │   │
│  │ ☑ Loan Applications                           │   │
│  │ ☐ FAQ Management                              │   │
│  │ ☑ Career Applications                         │   │
│  │ ☐ Navigation Bar                              │   │
│  │ ☐ Footer                                      │   │
│  │ ☐ Images                                      │   │
│  │ ☐ Account Management                          │   │
│  └────────────────────────────────────────────────┘   │
│                                                        │
│  ─────────────────────────────────────────────────    │
│                                                        │
│           [Cancel]       [💾 Create Account]          │
│                                                        │
└────────────────────────────────────────────────────────┘
```

**Process:**
1. Fill in user details
2. Select role (permissions auto-fill)
3. Customize permissions if needed
4. Click "Create Account"
5. Share credentials with new user

---

## 🔄 Permission Update Flow

```
SCENARIO: HR Manager needs access to FAQ section

┌─────────────────────────────────────────────────────┐
│ Step 1: Super Admin logs in                        │
└─────────────────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────────────────┐
│ Step 2: Goes to Accounts tab                       │
└─────────────────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────────────────┐
│ Step 3: Clicks Edit ✏️ on HR Manager row           │
└─────────────────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────────────────┐
│ Step 4: Modal opens, scroll to permissions         │
│                                                     │
│   Current permissions (checked):                   │
│   ☑ Dashboard                                      │
│   ☑ Careers                                        │
│   ☑ Loan Applications                              │
│                                                     │
│   Add new permission:                              │
│   ☑ FAQ Management  ← CHECK THIS BOX               │
└─────────────────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────────────────┐
│ Step 5: Click "Update Account"                     │
└─────────────────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────────────────┐
│ Step 6: Success! HR Manager now has FAQ access     │
└─────────────────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────────────────┐
│ Step 7: HR Manager logs in next time               │
│         FAQ tab now visible in their dashboard!    │
└─────────────────────────────────────────────────────┘
```

---

## 🎭 Role Comparison Chart

```
┌───────────────────┬──────────┬────────┬────────┬──────────┐
│   Permission      │ Super    │   HR   │Content │  Loan    │
│                   │  Admin   │ Manager│ Manager│ Officer  │
├───────────────────┼──────────┼────────┼────────┼──────────┤
│ Dashboard         │    ✅    │   ✅   │   ✅   │    ✅    │
│ Company Info      │    ✅    │   ❌   │   ✅   │    ❌    │
│ Hero Section      │    ✅    │   ❌   │   ✅   │    ❌    │
│ Quick Actions     │    ✅    │   ❌   │   ✅   │    ❌    │
│ About Section     │    ✅    │   ❌   │   ✅   │    ❌    │
│ About Page        │    ✅    │   ❌   │   ✅   │    ❌    │
│ Why Choose        │    ✅    │   ❌   │   ✅   │    ❌    │
│ How It Works      │    ✅    │   ❌   │   ✅   │    ❌    │
│ CTA Banner        │    ✅    │   ❌   │   ✅   │    ❌    │
│ Loan Products     │    ✅    │   ❌   │   ❌   │    ✅    │
│ Policies          │    ✅    │   ❌   │   ❌   │    ❌    │
│ Testimonials      │    ✅    │   ❌   │   ❌   │    ✅    │
│ Loan Applications │    ✅    │   ✅   │   ❌   │    ✅    │
│ FAQ               │    ✅    │   ❌   │   ✅   │    ❌    │
│ Careers           │    ✅    │   ✅   │   ❌   │    ❌    │
│ Navbar            │    ✅    │   ❌   │   ✅   │    ❌    │
│ Footer            │    ✅    │   ❌   │   ✅   │    ❌    │
│ Images            │    ✅    │   ❌   │   ✅   │    ❌    │
│ Account Mgmt      │    ✅    │   ❌   │   ❌   │    ❌    │
├───────────────────┼──────────┼────────┼────────┼──────────┤
│ TOTAL ACCESS      │   18/18  │  2/18  │ 13/18  │   3/18   │
└───────────────────┴──────────┴────────┴────────┴──────────┘
```

---

## 🔐 Security Workflow

```
┌──────────────────────────────────────────────────────────┐
│                   USER TRIES TO LOGIN                     │
└──────────────────────────────────────────────────────────┘
                      ↓
         ┌────────────────────────┐
         │  Email & Password      │
         │  Entered               │
         └────────────────────────┘
                      ↓
         ┌────────────────────────┐
         │  Check if user exists  │
         └────────────────────────┘
                      ↓
              ┌───────┴───────┐
              ↓               ↓
       ┌──────────┐    ┌──────────┐
       │ NOT FOUND│    │  FOUND   │
       └──────────┘    └──────────┘
              ↓               ↓
       ┌──────────┐    ┌──────────┐
       │  ERROR:  │    │  Check   │
       │ Invalid  │    │ Password │
       │ Email    │    └──────────┘
       └──────────┘           ↓
                       ┌──────┴──────┐
                       ↓             ↓
                ┌───────────┐ ┌───────────┐
                │  WRONG    │ │  CORRECT  │
                └───────────┘ └───────────┘
                       ↓             ↓
                ┌───────────┐ ┌───────────┐
                │  ERROR:   │ │ Check if  │
                │ Invalid   │ │  Active   │
                │ Password  │ └───────────┘
                └───────────┘        ↓
                              ┌──────┴──────┐
                              ↓             ↓
                       ┌───────────┐ ┌───────────┐
                       │ INACTIVE  │ │  ACTIVE   │
                       └───────────┘ └───────────┘
                              ↓             ↓
                       ┌───────────┐ ┌───────────┐
                       │  ERROR:   │ │ CREATE    │
                       │ Account   │ │ SESSION   │
                       │ Disabled  │ └───────────┘
                       └───────────┘        ↓
                                     ┌───────────┐
                                     │ REDIRECT  │
                                     │    TO     │
                                     │ DASHBOARD │
                                     └───────────┘
```

---

## 📱 Responsive Behavior

### Desktop (1920x1080)
```
┌────────────────────────────────────────────────┐
│ [Header]                           [Actions]   │
├──────────┬─────────────────────────────────────┤
│          │                                     │
│ Sidebar  │       Main Content Area            │
│ Always   │       (Wide and spacious)          │
│ Visible  │                                     │
│          │                                     │
└──────────┴─────────────────────────────────────┘
```

### Tablet (768x1024)
```
┌────────────────────────────────────────────────┐
│ [Toggle] [Header]              [Actions]       │
├──────────┬─────────────────────────────────────┤
│          │                                     │
│ Sidebar  │   Main Content                     │
│ Can be   │   (Medium width)                   │
│ Toggled  │                                     │
│          │                                     │
└──────────┴─────────────────────────────────────┘
```

### Mobile (375x667)
```
┌────────────────────────────┐
│ [☰] Header     [Actions]   │
├────────────────────────────┤
│                            │
│   Main Content Only        │
│   (Sidebar hidden)         │
│                            │
│   Click ☰ to show          │
│   sidebar overlay          │
│                            │
└────────────────────────────┘
```

---

## 🎯 Key URLs Reference

```
┌──────────────────────────────────────────────────────┐
│              IMPORTANT URLS                          │
├──────────────────────────────────────────────────────┤
│                                                      │
│  🌐 Main Website                                     │
│  → http://localhost:5174/                            │
│                                                      │
│  🛡️ Staff Login (New!)                               │
│  → http://localhost:5174/#/login                     │
│                                                      │
│  🔐 Admin Dashboard                                  │
│  → http://localhost:5174/#/admin/dashboard           │
│                                                      │
│  👤 Customer Login (Existing)                        │
│  → http://localhost:5174/#/user/login                │
│                                                      │
│  📝 Customer Registration                            │
│  → http://localhost:5174/#/register                  │
│                                                      │
└──────────────────────────────────────────────────────┘
```

---

## ✅ Quick Reference Commands

### For Developers
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### For Super Admin
```
Default Login:
Email: admin@ramaiahcapital.com
Password: Welcome@123

⚠️ CHANGE THIS IMMEDIATELY!
```

### Emergency Reset
```javascript
// Open browser console (F12) and run:
localStorage.removeItem('rc_admin_users');
localStorage.removeItem('rc_current_admin_user');
location.reload();
```

---

**Now you have a complete visual understanding of the system! 🎉**
