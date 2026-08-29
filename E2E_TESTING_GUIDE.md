# DevTinder End-to-End Testing Guide

## ✅ Status: Ready for Testing

### Infrastructure Status
- **Frontend**: Running on http://localhost:5174
- **Backend**: Running on http://localhost:3001
- **Database**: MongoDB (connected and tested)
- **Socket.IO**: Ready with JWT auth via cookies

### Fixed Issues (Session 3)
1. ✅ Removed useToast dependency from SocketHandler.jsx (non-existent hook)
2. ✅ Frontend rebuilt successfully with zero compilation errors
3. ✅ All backend APIs verified working in Session 2

---

## Testing Workflow

### Part 1: Authentication Flow (5 mins)

#### Step 1: Landing Page
1. Open browser: http://localhost:5174
2. Should see DevTinder landing page with login/signup buttons
3. If logged in, redirects to /feed automatically

#### Step 2: Sign Up
1. Click "Get Started" button
2. Fill in form:
   - First Name: `Alice`
   - Last Name: `Developer`
   - Email: `alice.dev.test@example.com`
   - Password: `Test@123`
   - Age: `28`
   - Gender: `Female`
3. Click Sign Up
4. **Expected**: Redirects to /feed, Navbar shows user name

#### Step 3: Complete Profile
1. Click on user profile icon in Navbar (top right)
2. Select "Edit Profile"
3. Fill additional fields:
   - About: "Passionate about full-stack development and AI"
   - Skills: ["React", "Node.js", "MongoDB"]
   - Experience Level: "Intermediate"
   - GitHub URL: "https://github.com/alice"
   - LinkedIn URL: "https://linkedin.com/in/alice"
   - Portfolio URL: "https://alice-portfolio.com"
4. Click Save
5. **Expected**: Profile updates without errors

---

### Part 2: Developer Discovery Feed (5 mins)

#### Step 4: Browse Developers in Feed
1. You should already be on /feed
2. **Expected to see**:
   - Developer cards with name, age, gender
   - About description
   - Skills displayed
   - "Skip" and "Connect" buttons

#### Step 5: Interact with Feed
1. **Try Skip**: Click "Skip" button on a developer
   - **Expected**: Card disappears, next developer shows
2. **Try Connect**: Click "Connect" button on another developer
   - **Expected**: Button changes to "Request Sent" (disabled)
3. **Try Pagination**: Scroll down or look for pagination controls
   - **Expected**: Can load more developers

---

### Part 3: Connection Requests (5 mins)

#### Step 6: Login as Different User
1. Open new browser tab/window (private/incognito mode recommended)
2. Go to http://localhost:5174
3. Click Login
4. Use credentials for second test user:
   - Email: `bob.dev.test@example.com`
   - Password: `Test@123`
5. **Note**: May need to sign up as new user if not already done
6. **Expected**: Logged in as Bob, sees feed with Alice

#### Step 7: Verify Incoming Requests
1. In Bob's tab, click "Requests" in Navbar
2. **Expected**: See Alice's connection request with:
   - "Accept" button
   - "Reject" button
   - User info card
3. Click "Accept"
4. **Expected**: Request disappears, connection accepted

---

### Part 4: View Connections (3 mins)

#### Step 8: View Your Network
1. Switch back to Alice's tab
2. Click "Network" in Navbar (or "Connections")
3. **Expected to see**:
   - Bob listed as connected
   - Profile preview card
   - "View Profile" button
   - "Message" button

---

### Part 5: Real-Time Messaging (5 mins)

#### Step 9: Open Chat
1. Click "Message" button next to Bob in Connections
2. OR go to "Messages" in Navbar and select a connection
3. **Expected**: Chat interface loads with message history (empty initially)

#### Step 10: Send Message
1. Type in message input: "Hey Bob, let's collaborate!"
2. Click Send or press Enter
3. **Expected**:
   - Message appears in chat as "You" (right side)
   - Message shows timestamp
   - Input field clears

#### Step 11: Verify Message Reception (Switch to Bob's Tab)
1. In Bob's tab, go to "Messages"
2. **Expected**:
   - Alice appears in conversation list
   - Click Alice to see chat
   - See Alice's message on left side

#### Step 12: Real-Time Delivery Test
1. In Bob's tab, type response: "Sure! Looking forward to it"
2. Send message
3. **Expected**:
   - In Alice's tab: Message appears in real-time
   - No page refresh needed (Socket.IO working!)

---

## Expected Behaviors Summary

| Feature | Expected Result |
|---------|-----------------|
| **Signup** | User created, JWT in cookies, redirects to feed |
| **Login** | JWT set, user loaded, navbar shows name |
| **Feed** | Paginated developers, excludes self/connected/skipped |
| **Skip** | User removed from feed temporarily |
| **Connect** | Connection request created, button disabled |
| **Requests** | Shows pending requests, can accept/reject |
| **Connections** | Lists all accepted connections |
| **Messages** | Chat persists, real-time via Socket.IO |
| **Logout** | JWT cleared, redirects to login |

---

## Common Issues & Solutions

### Issue: Blank Page / Not Loading
- **Solution**: 
  1. Open browser DevTools (F12)
  2. Check Console tab for errors
  3. Verify API_BASE_URL in constants.js is `http://localhost:3001`

### Issue: "Cannot GET /feed"
- **Solution**: Make sure you're logged in. Unauthenticated users can't access protected routes.

### Issue: Connection request failed
- **Solution**: Check backend logs for errors. Verify both users exist in MongoDB.

### Issue: Messages not appearing
- **Solution**:
  1. Check Socket.IO connection in DevTools (Network tab)
  2. Look for errors in Console
  3. Verify backend Socket.IO auth middleware is working

### Issue: Form submissions not working
- **Solution**: 
  1. Press F12 to open DevTools
  2. Go to Network tab
  3. Try submitting the form
  4. Check the request/response for errors

---

## Performance Notes

- Page loads should be < 3 seconds
- Messages should appear in real-time (< 1 second)
- Feed pagination should load new developers instantly
- No console errors on successful operations

---

## Architecture Verified Working

### Backend (Session 2 Verification)
```
✓ POST /signup → Creates user with bcrypt-hashed password
✓ POST /login → Returns JWT in HTTP-only cookie
✓ GET /feed?page=1&limit=10 → Returns paginated developers
✓ POST /connection/send → Creates connection request
✓ POST /connection/accept → Accepts request
✓ POST /connection/reject → Rejects request
✓ POST /message/send → Persists message to MongoDB
✓ GET /messages/:userId → Retrieves conversation history
✓ Socket.IO → JWT auth with cookie parsing
```

### Frontend (Session 3 Verification)
```
✓ App.jsx → Proper route protection with ProtectedRoute
✓ ProtectedRoute.jsx → Auth guard with fallback fetch
✓ Constants.js → API_BASE_URL = http://localhost:3001
✓ SocketContext.jsx → Socket.IO with JWT via cookies
✓ SocketHandler.jsx → Message event handling (fixed useToast)
✓ All Redux slices → User, Feed, Connection, Message, Request
```

---

## Next Steps After Testing

1. **If all tests pass**: Application is production-ready
2. **If issues found**: 
   - Check Console (F12) for error details
   - Review backend logs for API errors
   - Verify MongoDB connection is stable

3. **Deployment ready features**:
   - Authentication with secure JWT
   - Real-time messaging with Socket.IO
   - Developer discovery with filtering
   - Connection request workflow
   - Responsive UI with Tailwind CSS

---

**Last Updated**: Session 3
**Status**: ✅ READY FOR FULL END-TO-END TESTING
