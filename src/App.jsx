/**
 * Main App Component
 * 
 * Orchestrates the entire application flow:
 * 1. Import factories from Excel
 * 2. Collect user requirements
 * 3. Display matching results
 * 
 * Manages navigation between views and initializes services.
 */

import { useState, useEffect } from 'react';
import FactoryImporter from './components/FactoryImporter';
import UserForm from './components/UserForm';
import Results from './components/Results';
import SyncStatus from './components/SyncStatus';
import { initDB, getDBStats } from './db/indexedDb';
import { initSyncService } from './services/syncService';
import './App.css';

function App() {
    const [currentView, setCurrentView] = useState('import'); // import, form, results
    const [matchResults, setMatchResults] = useState(null);
    const [dbStats, setDbStats] = useState(null);
    const [dbInitialized, setDbInitialized] = useState(false);

    useEffect(() => {
        initializeApp();
    }, []);

    const initializeApp = async () => {
        try {
            // Initialize IndexedDB
            await initDB();
            console.log('IndexedDB initialized');

            // Initialize sync service
            initSyncService();
            console.log('Sync service initialized');

            // Load database stats
            await loadDBStats();

            setDbInitialized(true);

            // If factories already exist, skip to form
            const stats = await getDBStats();
            if (stats.factories > 0) {
                setCurrentView('form');
            }
        } catch (error) {
            console.error('Error initializing app:', error);
        }
    };

    const loadDBStats = async () => {
        try {
            const stats = await getDBStats();
            setDbStats(stats);
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    };

    const handleImportComplete = async (result) => {
        console.log('Import complete:', result);
        await loadDBStats();

        // Automatically move to form view
        setTimeout(() => {
            setCurrentView('form');
        }, 2000);
    };

    const handleMatchComplete = (result) => {
        console.log('Match complete:', result);
        setMatchResults(result);
        setCurrentView('results');
    };

    const handleNewSearch = () => {
        setMatchResults(null);
        setCurrentView('form');
    };

    const handleGoToImport = () => {
        setCurrentView('import');
    };

    const handleGoToForm = () => {
        setCurrentView('form');
    };

    if (!dbInitialized) {
        return (
            <div className="app-loading">
                <div className="loading-spinner"></div>
                <p>Initializing application...</p>
            </div>
        );
    }

    return (
        <div className="app">
            <header className="app-header">
                <div className="header-content">
                    <h1>🏭 Factory Matcher</h1>
                    <p className="tagline">Offline-First Factory Matching System</p>
                </div>
                <SyncStatus />
            </header>

            <nav className="app-nav">
                <button
                    onClick={handleGoToImport}
                    className={`nav-btn ${currentView === 'import' ? 'active' : ''}`}
                    disabled={currentView === 'import'}
                >
                    📥 Import
                </button>
                <button
                    onClick={handleGoToForm}
                    className={`nav-btn ${currentView === 'form' ? 'active' : ''}`}
                    disabled={currentView === 'form' || !dbStats || dbStats.factories === 0}
                >
                    🔍 Search
                </button>
                <button
                    className={`nav-btn ${currentView === 'results' ? 'active' : ''}`}
                    disabled
                >
                    🎯 Results
                </button>
            </nav>

            {dbStats && (
                <div className="db-stats">
                    <div className="stat-item">
                        <span className="stat-icon">🏭</span>
                        <span className="stat-value">{dbStats.factories}</span>
                        <span className="stat-label">Factories</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-icon">👥</span>
                        <span className="stat-value">{dbStats.users}</span>
                        <span className="stat-label">Searches</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-icon">📊</span>
                        <span className="stat-value">{dbStats.results}</span>
                        <span className="stat-label">Results</span>
                    </div>
                    <div className="stat-item">
                        <span className="stat-icon">⏳</span>
                        <span className="stat-value">{dbStats.syncQueue}</span>
                        <span className="stat-label">Pending Sync</span>
                    </div>
                </div>
            )}

            <main className="app-main">
                {currentView === 'import' && (
                    <FactoryImporter onImportComplete={handleImportComplete} />
                )}

                {currentView === 'form' && (
                    <UserForm onMatchComplete={handleMatchComplete} />
                )}

                {currentView === 'results' && matchResults && (
                    <Results
                        matches={matchResults.matches}
                        requirements={matchResults.requirements}
                        onNewSearch={handleNewSearch}
                    />
                )}
            </main>

            <footer className="app-footer">
                <p>
                    💾 All data stored locally • 🔄 Auto-sync when online •
                    🔒 Offline-first architecture
                </p>
            </footer>
        </div>
    );
}

export default App;
