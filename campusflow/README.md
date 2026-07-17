# CampusFlow - University Management Portal

A modern, full-featured student portal built with vanilla JavaScript, Tailwind CSS, and Firebase.

## Features

- **Authentication** - Email/password and Google Sign-In via Firebase Auth
- **Dashboard** - Overview with GPA, courses, assignments, and attendance stats
- **Course Registration** - Browse, search, and register for courses
- **GPA Calculator** - Calculate semester GPA with grade point tracking
- **Assignment Management** - View, search, and submit assignments
- **Notice Board** - Stay updated with campus announcements
- **Student Profile** - Manage personal information
- **Dark Mode** - Toggle between light and dark themes
- **Responsive Design** - Works on desktop, tablet, and mobile

## Tech Stack

- HTML5
- CSS3 (Custom + Tailwind CSS)
- JavaScript (ES6+)
- Firebase Authentication
- Cloud Firestore
- Local Storage (GPA persistence)

## Setup

### 1. Firebase Configuration

1. Create a project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication (Email/Password and Google providers)
3. Create a Firestore Database
4. Copy your Firebase config to `js/firebase-config.js`

### 2. Firestore Collections

Create these collections in Firestore:

- `users` - User profiles
- `courses` - Course catalog
- `assignments` - Assignment data
- `notices` - Campus notices
- `registrations` - Course registrations

### 3. Run Locally

```bash
# Serve with any static server
npx serve .
# or
python -m http.server 3000
```

## Deployment

Deploy the frontend to Vercel, Netlify, or any static hosting service.

## Project Structure

```
campusflow/
├── index.html          # Login page
├── dashboard.html      # Student dashboard
├── courses.html        # Course registration
├── gpa-calculator.html # GPA calculator
├── assignments.html    # Assignment management
├── notices.html        # Notice board
├── profile.html        # Student profile
├── css/
│   └── style.css      # Global styles
├── js/
│   ├── firebase-config.js # Firebase setup
│   ├── auth.js        # Authentication logic
│   └── app.js         # Main application logic
└── README.md
```

## Future Improvements

- QR code generation for course registration
- Email notifications
- PDF export for transcripts
- Real-time chat support
- PWA support for offline access
- Calendar integration
- File upload to Firebase Storage
