/**
 * Sync Status Component
 * 
 * Displays online/offline status, pending sync count, and sync controls.
 * Provides visual feedback for synchronization state.
 */

import { useState, useEffect } from 'react';
import {
    getOnlineStatus,
    getSyncingStatus,
    addSyncListener,
    manualSync,
    getSyncStats
} from '../services/syncService';

export default function SyncStatus() {
    const [isOnline, setIsOnline] = useState(getOnlineStatus());
    const [isSyncing, setIsSyncing] = useState(getSyncingStatus());
    const [syncStats, setSyncStats] = useState({ pending: 0, byCollection: {} });
    const [lastSync, setLastSync] = useState(null);
    const [syncMessage, setSyncMessage] = useState('');

    useEffect(() => {
        // Load initial stats
        loadSyncStats();

        // Subscribe to sync events
        const unsubscribe = addSyncListener(handleSyncEvent);

        // Refresh stats periodically
        const interval = setInterval(loadSyncStats, 5000);

        return () => {
            unsubscribe();
            clearInterval(interval);
        };
    }, []);

    const loadSyncStats = async () => {
        try {
            const stats = await getSyncStats();
            setSyncStats(stats);
        } catch (error) {
            console.error('Error loading sync stats:', error);
        }
    };

    const handleSyncEvent = (event) => {
        switch (event.type) {
            case 'online':
                setIsOnline(true);
                setSyncMessage('Connection restored');
                break;

            case 'offline':
                setIsOnline(false);
                setSyncMessage('Working offline');
                break;

            case 'syncStart':
                setIsSyncing(true);
                setSyncMessage('Syncing...');
                break;

            case 'syncProgress':
                setSyncMessage(`Syncing ${event.current}/${event.total}...`);
                break;

            case 'syncComplete':
                setIsSyncing(false);
                setLastSync(new Date());
                setSyncMessage(
                    event.synced > 0
                        ? `Synced ${event.synced} items`
                        : 'Everything up to date'
                );
                loadSyncStats();

                // Clear message after 3 seconds
                setTimeout(() => setSyncMessage(''), 3000);
                break;

            case 'syncError':
                setIsSyncing(false);
                setSyncMessage(`Sync error: ${event.error}`);
                break;
        }
    };

    const handleManualSync = async () => {
        if (!isOnline) {
            setSyncMessage('Cannot sync while offline');
            setTimeout(() => setSyncMessage(''), 3000);
            return;
        }

        try {
            setSyncMessage('Starting sync...');
            await manualSync();
        } catch (error) {
            setSyncMessage(`Sync failed: ${error.message}`);
        }
    };

    const getStatusColor = () => {
        if (!isOnline) return '#ef4444'; // Red
        if (isSyncing) return '#f59e0b'; // Orange
        if (syncStats.pending > 0) return '#3b82f6'; // Blue
        return '#10b981'; // Green
    };

    const getStatusText = () => {
        if (!isOnline) return 'Offline';
        if (isSyncing) return 'Syncing';
        if (syncStats.pending > 0) return `${syncStats.pending} pending`;
        return 'Synced';
    };

    return (
        <div className="sync-status">
            <div className="status-indicator">
                <div
                    className="status-dot"
                    style={{ backgroundColor: getStatusColor() }}
                />
                <span className="status-text">{getStatusText()}</span>
            </div>

            {syncStats.pending > 0 && (
                <div className="pending-details">
                    {Object.entries(syncStats.byCollection).map(([collection, count]) => (
                        <span key={collection} className="pending-item">
                            {collection}: {count}
                        </span>
                    ))}
                </div>
            )}

            {syncMessage && (
                <div className="sync-message">
                    {syncMessage}
                </div>
            )}

            {lastSync && (
                <div className="last-sync">
                    Last synced: {lastSync.toLocaleTimeString()}
                </div>
            )}

            <button
                onClick={handleManualSync}
                disabled={!isOnline || isSyncing}
                className="btn btn-sync"
                title="Sync now"
            >
                {isSyncing ? '⏳' : '🔄'}
            </button>
        </div>
    );
}
