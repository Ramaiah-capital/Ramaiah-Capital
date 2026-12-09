# Admin Panel Documentation

## Overview
The Ramaiah Capital NBFC website now includes a fully functional admin panel that allows authorized users to manage website content, including company information, features, process steps, and images.

## Accessing the Admin Panel

### Login Credentials
- **Email:** `admin@ramaiahcapital.com`
- **Password:** `Welcome@123`

### Access URL
Navigate to: `#/admin` or simply type `/admin` after the base URL

Example:
- If your site is at `http://localhost:5173`, go to `http://localhost:5173/#/admin`
- For production: `https://yoursite.com/#/admin`

## Features

### 1. **Company Information Management**
Edit all company details including:
- Company name and tagline
- Description
- Address
- Contact information (phone, email)
- Business hours
- Registration details
- Grievance officer information

### 2. **Features Section ("Why Choose Us")**
- Add, edit, or remove feature cards
- Customize titles, descriptions, and icons
- Supports Lucide React icon names

### 3. **Process Management ("How It Works")**
- Manage step-by-step process flow
- Add or remove steps
- Edit titles and descriptions for each step

### 4. **Image Management**
Manage all website images:
- **Company Logo**: Upload/replace the main logo
- **Hero Image**: Update the homepage hero banner
- **CEO Image**: Upload leadership photos
- **Gallery**: Add, edit, or remove gallery images

## How to Use

### Logging In
1. Navigate to `#/admin`
2. Enter the credentials:
   - Email: `admin@ramaiahcapital.com`
   - Password: `Welcome@123`
3. Click "Sign In"

### Making Changes
1. Once logged in, you'll see the admin dashboard
2. Use the sidebar to navigate between sections:
   - **Company Info**: Edit basic company details
   - **Features**: Manage "Why Choose Us" section
   - **How It Works**: Edit process steps
   - **Images**: Upload and manage images

3. Make your desired changes in the forms
4. Click the **"Save Changes"** button in the top-right corner
5. You'll see a success notification when changes are saved

### Previewing Changes
- Click the **"Preview Site"** button to open the website in a new tab
- This allows you to see how your changes will look

### Logging Out
- Click the **"Logout"** button in the top-right corner
- You'll be redirected back to the login page

## Data Persistence

Currently, the admin panel stores data in the browser's `localStorage`. This means:
- ✅ Changes persist across browser sessions
- ✅ No backend/database required for testing
- ⚠️ Data is stored per browser/device
- ⚠️ Clearing browser data will reset changes

### Data Stored:
- `adminToken`: Authentication token
- `companyInfo`: Company information
- `whyChoose`: Features/benefits
- `howItWorks`: Process steps
- `images`: Image references

## Security Features

1. **Protected Routes**: Admin dashboard is only accessible when logged in
2. **Session Management**: Automatic token-based authentication
3. **Password Protection**: Only authorized users can access
4. **Secure Login**: Password field with show/hide toggle

## Future Enhancements

For production deployment, consider:
- Backend API integration for permanent data storage
- Database (MySQL, PostgreSQL, MongoDB)
- Multi-user support with different permission levels
- Image upload to cloud storage (AWS S3, Cloudinary)
- Activity logs and audit trails
- Password reset functionality
- Two-factor authentication (2FA)

## Technical Details

### File Structure
```
src/
├── contexts/
│   └── AuthContext.jsx          # Authentication context
├── components/
│   └── ProtectedRoute.jsx       # Route protection wrapper
├── pages/
│   ├── AdminLogin.jsx           # Admin login page
│   └── AdminDashboard.jsx       # Main admin dashboard
└── App.jsx                       # Updated with admin routes
```

### Dependencies
The admin panel uses existing dependencies:
- React Router DOM (routing)
- Lucide React (icons)
- Tailwind CSS (styling)

No additional packages required!

## Troubleshooting

### Can't Login?
- Ensure you're using the correct credentials
- Email: `admin@ramaiahcapital.com`
- Password: `Welcome@123` (case-sensitive)

### Changes Not Saving?
- Make sure to click "Save Changes" after editing
- Check browser console for errors
- Ensure localStorage is enabled in your browser

### Can't Access Admin Panel?
- Make sure the URL includes `#/admin` or `/admin`
- Try refreshing the page
- Clear browser cache if needed

## Support

For technical support or questions, contact the development team.

---

**Last Updated:** November 2026
**Version:** 1.0.0
