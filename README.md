# Online Voting System

A complete, modern online voting system built with HTML, CSS, Vanilla JavaScript, Node.js, Express, and SQLite.

## Features

- **Voter Registration**: Register with CNIC (13 digits), name, father's name, address, and optional photo
- **Voter Login**: Simple CNIC-based login (no password required)
- **Cast Vote**: Step-by-step voting process (Select Election → Party → Candidate → Confirm)
- **Election Results**: View results with visual charts (only after election is stopped)
- **Admin Dashboard**: Complete election management system
  - Create/Manage Elections
  - Add Parties with symbols
  - Add Candidates with photos
  - Start/Stop Elections
  - Delete Elections

## Security Features

- Unique CNIC validation (13 digits, numbers only)
- One vote per CNIC per election
- CNIC must be registered before voting
- Results only available after election is stopped
- Server-side validation and constraints

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: SQLite (file-based)
- **Images**: Base64 encoding stored in database

## Quick Start

### Prerequisites

- Node.js LTS (v16 or higher) - [Download](https://nodejs.org/)
- Windows OS (for run.bat) or PowerShell (for run.ps1)

### Installation & Run

**Option 1: Using Batch Script (Windows)**
1. Double-click `run.bat`
2. The script will:
   - Check for Node.js installation
   - Install dependencies automatically
   - Create database and schema
   - Start the server
   - Open browser automatically

**Option 2: Using PowerShell Script**
1. Right-click `run.ps1` → Run with PowerShell
2. Follow the same automatic setup process

**Option 3: Manual Setup**
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create .env file (copy from .env.example or create manually)
# PORT=3000
# ADMIN_USERNAME=admin
# ADMIN_PASSWORD=admin123

# Start server
npm start
```

Then open `http://localhost:3000` in your browser.

## Default Admin Credentials

- **Username**: `admin`
- **Password**: `admin123`

*Change these in `backend/.env` file for production use.*

## Project Structure

```
project-root/
├── run.bat                 # Windows launcher script
├── run.ps1                 # PowerShell launcher script
├── README.md               # This file
├── bg.jpg                  # Background image for all pages (served via /assets/bg.jpg)
├── frontend/
│   ├── css/
│   │   └── style.css      # Shared stylesheet
│   ├── js/
│   │   ├── api.js         # API helper functions
│   │   └── app.js         # Utility functions
│   ├── index.html         # Home page
│   ├── voter-register.html
│   ├── voter-login.html
│   ├── cast-vote.html
│   ├── results.html
│   ├── admin-login.html
│   └── admin-dashboard.html
└── backend/
    ├── package.json
    ├── server.js           # Express server
    ├── db.js              # Database connection & helpers
    ├── schema.sql         # Database schema (reference)
    ├── .env.example       # Environment variables template
    └── data/
        └── voting.db      # SQLite database (auto-created)
```

## API Endpoints

### Voter Endpoints
- `POST /api/voters/register` - Register new voter
- `POST /api/voters/login` - Login with CNIC

### Election Endpoints
- `GET /api/elections/active` - Get active elections
- `GET /api/elections/:id/parties` - Get parties for election
- `GET /api/parties/:id/candidates` - Get candidates for party

### Vote Endpoints
- `POST /api/votes/cast` - Cast a vote

### Results Endpoints
- `GET /api/results/:electionId` - Get election results

### Admin Endpoints
- `POST /api/admin/login` - Admin login
- `POST /api/admin/elections` - Create election
- `POST /api/admin/elections/:id/start` - Start election
- `POST /api/admin/elections/:id/stop` - Stop election
- `POST /api/admin/elections/:id/reset` - Delete election
- `POST /api/admin/parties` - Add party
- `POST /api/admin/candidates` - Add candidate

## Usage Guide

### For Voters

1. **Register**: Go to "Voter Registration" and fill in your details
   - CNIC must be exactly 13 digits
   - All fields except photo are required
   
2. **Login**: Go to "Voter Login" and enter your CNIC

3. **Cast Vote**: 
   - Select an active election
   - Choose a party
   - Select a candidate
   - Confirm your vote

4. **View Results**: Check "Results" page after election ends

### For Administrators

1. **Login**: Go to "Admin" → Enter credentials

2. **Create Election**: 
   - Enter election name and optional description
   - Click "Create Election"

3. **Add Parties**: 
   - Select election
   - Enter party name
   - Upload party symbol/image (optional)

4. **Add Candidates**: 
   - Select election
   - Select party
   - Enter candidate name
   - Upload candidate photo (optional)

5. **Manage Elections**: 
   - Start election (changes status to "running")
   - Stop election (changes status to "stopped", results become available)
   - Delete election (removes all associated data)

## Database Schema

- **voters**: CNIC (unique), name, father_name, address, photo
- **elections**: name, description, status (draft/running/stopped)
- **parties**: election_id, name, image
- **candidates**: election_id, party_id, name, image
- **votes**: election_id, cnic, party_id, candidate_id (unique constraint on election_id + cnic)

## Features & Design

- **Modern UI**: Dark theme with glassmorphism effects
- **Smooth Animations**: Page transitions, hover effects, loading states
- **Responsive Design**: Works on desktop and mobile
- **Toast Notifications**: User-friendly feedback messages
- **Form Validation**: Client-side and server-side validation
- **Image Support**: Base64 encoded images stored in database

## Troubleshooting

### Port Already in Use
If port 3000 is already in use, change `PORT` in `backend/.env` file.

### Database Errors
Delete `backend/data/voting.db` and restart the server. The database will be recreated automatically.

### Dependencies Issues
Delete `backend/node_modules` and `backend/package-lock.json`, then run `npm install` again.

### Browser Not Opening
Manually navigate to `http://localhost:3000` after the server starts.

## Development Notes

- Images are stored as Base64 strings in the database (max 2MB per image)
- CNIC validation: exactly 13 digits, numbers only
- One vote per CNIC per election is enforced at database level
- Results are only available when election status is "stopped"
- All API responses include proper HTTP status codes and error messages

## License

This is a university project for educational purposes.

## Support

For issues or questions, check the code comments or review the API endpoints in `backend/server.js`.

---

**Built with ❤️ for secure and transparent digital voting**
