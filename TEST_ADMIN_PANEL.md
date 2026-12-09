# 🧪 Admin Panel Testing Guide

## Quick Test Checklist

Use this checklist to verify everything works:

### ✅ Step 1: Start the Server
```bash
npm run dev
```
Expected: Server starts on `http://localhost:5173`

---

### ✅ Step 2: Access Login Page
Open browser and go to:
```
http://localhost:5173/#/admin
```

**Expected Result:**
- Beautiful login page appears
- Shows "Admin Portal" heading
- Has email and password fields
- Shows "Sign In" button

---

### ✅ Step 3: Test Wrong Credentials (Security Check)
**Test 1 - Wrong Email:**
- Email: `wrong@email.com`
- Password: `Welcome@123`
- Click "Sign In"

**Expected:** Red error message: "Invalid credentials"

**Test 2 - Wrong Password:**
- Email: `admin@ramaiahcapital.com`
- Password: `wrongpassword`
- Click "Sign In"

**Expected:** Red error message: "Invalid credentials"

---

### ✅ Step 4: Login Successfully
**Correct Credentials:**
- Email: `admin@ramaiahcapital.com`
- Password: `Welcome@123`
- Click "Sign In"

**Expected Result:**
- Redirects to admin dashboard
- Shows sidebar with 4 tabs
- Shows "Admin Dashboard" header
- Shows "Save Changes" and "Logout" buttons

---

### ✅ Step 5: Test Company Info Tab
1. Click "Company Info" in sidebar (should be selected by default)
2. Try editing:
   - Company name
   - Tagline
   - Description
   - Any other field

**Expected:**
- Can type in all fields
- Changes are reflected immediately in the form

---

### ✅ Step 6: Test Features Tab
1. Click "Features" in sidebar
2. Click "Add Feature" button

**Expected:**
- New feature card appears
- Has fields for Title, Description, Icon

3. Edit an existing feature
4. Click the trash icon on any feature

**Expected:**
- Feature is removed immediately

---

### ✅ Step 7: Test How It Works Tab
1. Click "How It Works" in sidebar
2. Click "Add Step" button

**Expected:**
- New step appears with auto-incremented number

3. Edit a step
4. Delete a step

**Expected:**
- Works smoothly

---

### ✅ Step 8: Test Images Tab
1. Click "Images" in sidebar
2. Click any "Upload" button

**Expected:**
- File picker opens
- Can select an image file

3. Select an image

**Expected:**
- Image preview appears immediately
- Image is displayed in the preview box

---

### ✅ Step 9: Test Save Functionality
1. Make any change (edit company name, for example)
2. Click "Save Changes" button (orange, top-right)

**Expected:**
- Green success notification appears
- Says "Changes saved successfully!"
- Notification disappears after 3 seconds

---

### ✅ Step 10: Test Preview Site
1. Click "Preview Site" button (eye icon, top-right)

**Expected:**
- New browser tab opens
- Shows the public website
- You can see if changes are visible

---

### ✅ Step 11: Test Persistence
1. Make a change and save it
2. Click "Logout"
3. Login again
4. Check the same section

**Expected:**
- Your previous changes are still there
- Data persisted in localStorage

---

### ✅ Step 12: Test Logout
1. Click "Logout" button (red, top-right)

**Expected:**
- Redirects to login page
- Can't access dashboard without logging in again

---

### ✅ Step 13: Test Protected Route
1. After logging out, try to manually access:
```
http://localhost:5173/#/admin/dashboard
```

**Expected:**
- Automatically redirects to login page
- Dashboard is protected

---

### ✅ Step 14: Test Responsive Design
1. Login to admin dashboard
2. Resize browser window (make it narrow like mobile)

**Expected:**
- Layout adjusts for smaller screens
- Sidebar becomes vertical
- Everything remains usable

---

## 🎯 Advanced Testing

### Test Multiple Sessions
1. Login on one browser
2. Open incognito/private window
3. Try to access `#/admin/dashboard` directly

**Expected:** Redirects to login (each session is independent)

### Test Image Upload Types
Try uploading:
- ✅ .jpg file
- ✅ .png file
- ✅ .gif file
- ✅ .webp file

**Expected:** All image formats should work

### Test Large Text
1. In Company Info, paste a very long description (1000+ words)
2. Save

**Expected:** 
- Saves successfully
- Text is preserved

### Test Navigation
1. Make changes in Company Info (don't save)
2. Switch to Features tab
3. Switch back to Company Info

**Expected:**
- Changes are still there (not lost)
- Can make changes across tabs before saving

---

## 🐛 Common Issues & Solutions

### Issue: Login button doesn't work
**Check:**
- Are you using correct credentials?
- Is password case-sensitive? (Yes!)
- Check browser console (F12) for errors

### Issue: Changes not saving
**Check:**
- Did you click "Save Changes" button?
- Check browser console for errors
- Is localStorage enabled?

### Issue: Images not uploading
**Check:**
- File format supported? (jpg, png, gif, webp)
- File size reasonable? (<10MB recommended)
- Browser permissions?

### Issue: Can't access dashboard after login
**Check:**
- Browser console for errors
- Try clearing cache and login again
- Check if token is in localStorage (F12 > Application > localStorage)

### Issue: Logout doesn't work
**Check:**
- Browser console for errors
- Manually clear localStorage: F12 > Console > `localStorage.clear()`

---

## 📊 Test Results Template

Copy and fill out:

```
ADMIN PANEL TEST RESULTS
Date: _______________
Tested By: _______________

[ ] Step 1: Server started successfully
[ ] Step 2: Login page loads
[ ] Step 3: Wrong credentials rejected
[ ] Step 4: Correct login works
[ ] Step 5: Company Info tab works
[ ] Step 6: Features tab works
[ ] Step 7: How It Works tab works
[ ] Step 8: Images tab works
[ ] Step 9: Save functionality works
[ ] Step 10: Preview site works
[ ] Step 11: Data persists
[ ] Step 12: Logout works
[ ] Step 13: Protected routes work
[ ] Step 14: Responsive design works

NOTES:
_________________________________
_________________________________
_________________________________

OVERALL: ✅ PASS / ❌ FAIL
```

---

## 🎉 Success Criteria

The admin panel is working correctly if:

✅ Can login with correct credentials
✅ Wrong credentials are rejected
✅ All 4 tabs are accessible
✅ Can edit all fields
✅ Can add/remove items in Features and How It Works
✅ Can upload images
✅ Save button shows success notification
✅ Changes persist after logout/login
✅ Logout works and protects dashboard
✅ Responsive design works
✅ No console errors

---

## 📞 Support

If any test fails:
1. Check browser console (F12) for errors
2. Review the code in the affected component
3. Check the documentation files
4. Contact development team

---

**Happy Testing! 🚀**

Generated: November 2026
For: Ramaiah Capital NBFC Admin Panel
