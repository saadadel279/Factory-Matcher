# 🏭 Factory Matcher - Offline-First React Application

A production-ready, offline-first React application that matches users with suitable factories based on their requirements. Built with IndexedDB for local storage and Firebase Firestore for cloud synchronization.

## 🎯 Features

- **Offline-First Architecture**: Works completely offline, syncs automatically when online
- **Excel Import**: Import factory data from Excel files (.xlsx, .xls, .csv)
- **Smart Matching**: Rules-based scoring algorithm to find the best factory matches
- **Local Storage**: All data stored in IndexedDB for instant access
- **Auto-Sync**: Automatic synchronization with Firebase Firestore when online
- **Conflict Resolution**: Last Write Wins strategy for handling conflicts
- **Real-time Status**: Visual indicators for online/offline and sync status

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Modern web browser with IndexedDB support
- Firebase project (for cloud sync)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Firebase

Edit `src/firebase/firebaseConfig.js` and replace the placeholder configuration with your Firebase project credentials:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

**How to get Firebase credentials:**
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing one
3. Go to Project Settings (gear icon)
4. Scroll to "Your apps" section
5. Click web app icon (</>)
6. Copy the configuration object

### 3. Set Up Firestore

In Firebase Console:
1. Go to Firestore Database
2. Click "Create database"
3. Choose "Start in test mode" (or configure security rules)
4. Select a location

### 4. Run Development Server

```bash
npm run dev
```

The application will open at `http://localhost:5173`

## 📁 Project Structure

```
src/
├── db/
│   └── indexedDb.js          # IndexedDB operations
├── services/
│   ├── excelService.js       # Excel parsing and import
│   ├── scoringService.js     # Factory matching algorithm
│   └── syncService.js        # Firebase synchronization
├── components/
│   ├── FactoryImporter.jsx   # Excel file upload component
│   ├── UserForm.jsx          # Requirements form
│   ├── Results.jsx           # Match results display
│   └── SyncStatus.jsx        # Sync status indicator
├── firebase/
│   └── firebaseConfig.js     # Firebase configuration
├── App.jsx                   # Main application component
├── App.css                   # Application styles
└── main.jsx                  # React entry point
```

## 📊 Excel File Format

Your Excel files should contain the following columns:

| Column | Type | Required | Description |
|--------|------|----------|-------------|
| name | String | Yes | Factory name |
| industry | String | Yes | Industry type (e.g., Plastic, Textile) |
| city | String | Yes | City location |
| capacity | Number | Yes | Production capacity |
| priceLevel | String | Yes | Price level: low, medium, or high |
| rating | Number | No | Factory rating (1-5) |

**Example:**

| name | industry | city | capacity | priceLevel | rating |
|------|----------|------|----------|------------|--------|
| ABC Factory | Plastic | Cairo | 500 | medium | 4.5 |
| XYZ Manufacturing | Textile | Alexandria | 1000 | high | 4.8 |

### Generate Sample Data

The app includes a "Download Sample Excel" button that generates sample factory data for testing.

## 🎯 How to Use

### Step 1: Import Factory Data

1. Click on the **Import** tab
2. Select exactly 3 Excel files containing factory data
3. Click **Import Factories**
4. Wait for the import to complete

### Step 2: Search for Factories

1. Navigate to the **Search** tab
2. Fill in your requirements:
   - Select industry
   - Select city
   - Enter required production capacity
   - Choose budget level (low/medium/high)
3. Click **Find Matching Factories**

### Step 3: View Results

The app will display the top 3 matching factories with:
- Match score (0-100)
- Factory details (capacity, price level, rating)
- Score breakdown (why this factory matched)

## 🧮 Scoring Algorithm

The matching algorithm uses a rules-based scoring system:

| Rule | Points |
|------|--------|
| Same industry | +40 |
| Same city | +20 |
| Capacity ≥ required | +25 |
| Same budget level | +15 |

**Maximum possible score:** 100 points

## 💾 Data Storage

### Local Storage (IndexedDB)

All data is stored locally in IndexedDB with four object stores:

- **factories**: Imported factory data
- **users**: User requirement submissions
- **results**: Matching results
- **syncQueue**: Items pending synchronization

### Cloud Storage (Firebase Firestore)

When online, data is automatically synced to Firestore collections:

- `factories`
- `users`
- `results`

## 🔄 Synchronization

### Automatic Sync

- Triggers automatically when internet connection is restored
- Syncs all pending items from the sync queue
- Updates sync status in real-time

### Manual Sync

Click the sync button (🔄) in the header to manually trigger synchronization.

### Conflict Resolution

The app uses **Last Write Wins** strategy:
- Compares `updatedAt` timestamps
- Keeps the most recent version
- Updates local data if remote is newer

## 🌐 Offline Functionality

The app is designed to work completely offline:

- ✅ Import Excel files
- ✅ Submit requirements
- ✅ Find matching factories
- ✅ View results
- ✅ Store all data locally

When you go back online, all changes sync automatically to Firebase.

## 🔧 Development

### Build for Production

```bash
npm run build
```

The build output will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## 🛠️ Technologies Used

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **IndexedDB (idb)** - Local database
- **Firebase Firestore** - Cloud database
- **xlsx** - Excel file parsing
- **uuid** - Unique ID generation

## 📝 Architecture

### Offline-First Flow

```
User Action
    ↓
Save to IndexedDB (Local)
    ↓
Add to Sync Queue
    ↓
[When Online]
    ↓
Sync to Firestore (Cloud)
    ↓
Update Local Sync Status
```

### Data Flow

```
Excel Files → Parse → Validate → IndexedDB → Sync Queue → Firestore
                                      ↓
User Form → Requirements → Matching Algorithm → Results → IndexedDB → Firestore
```

## 🔒 Security Notes

**Important:** The current Firebase configuration uses placeholder credentials. For production:

1. Add your actual Firebase credentials
2. Configure Firestore security rules
3. Implement authentication if needed
4. Never commit Firebase credentials to version control

## 🐛 Troubleshooting

### Excel Import Fails

- Ensure files are valid Excel format (.xlsx, .xls, .csv)
- Check that all required columns are present
- Verify data types match expected format

### Sync Not Working

- Check internet connection
- Verify Firebase configuration is correct
- Check browser console for errors
- Ensure Firestore is enabled in Firebase Console

### IndexedDB Errors

- Clear browser data and reload
- Check browser supports IndexedDB
- Ensure sufficient storage space

## 📄 License

This project is open source and available for use in your projects.

## 🤝 Contributing

Contributions are welcome! Feel free to submit issues or pull requests.

## 📞 Support

For issues or questions, please create an issue in the repository.

---

**Built with ❤️ for offline-first applications**
