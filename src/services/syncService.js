/**
 * Sync Service
 * 
 * Handles synchronization between IndexedDB (local) and Firebase Firestore (cloud).
 * Implements offline-first architecture with automatic sync when online.
 * 
 * Features:
 * - Online/offline detection
 * - Automatic sync when connection is restored
 * - Last Write Wins conflict resolution
 * - Sync queue management
 */

import { collection, doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig.js';
import {
    getSyncQueue,
    removeFromSyncQueue,
    updateFactory,
    updateUser,
    updateResult
} from '../db/indexedDb.js';

// Sync status
let isOnline = navigator.onLine;
let isSyncing = false;
let syncListeners = [];

/**
 * Initialize sync service
 * Sets up online/offline event listeners
 */
export function initSyncService() {
    // Listen for online/offline events
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial sync if online
    if (isOnline) {
        syncAll();
    }

    console.log('Sync service initialized. Online status:', isOnline);
}

/**
 * Handle online event
 */
function handleOnline() {
    console.log('Connection restored. Starting sync...');
    isOnline = true;
    notifyListeners({ type: 'online' });
    syncAll();
}

/**
 * Handle offline event
 */
function handleOffline() {
    console.log('Connection lost. App will continue in offline mode.');
    isOnline = false;
    notifyListeners({ type: 'offline' });
}

/**
 * Check if currently online
 */
export function getOnlineStatus() {
    return isOnline;
}

/**
 * Check if currently syncing
 */
export function getSyncingStatus() {
    return isSyncing;
}

/**
 * Add a listener for sync events
 * @param {Function} callback - Callback function to receive sync events
 */
export function addSyncListener(callback) {
    syncListeners.push(callback);

    // Return unsubscribe function
    return () => {
        syncListeners = syncListeners.filter(listener => listener !== callback);
    };
}

/**
 * Notify all listeners of sync events
 */
function notifyListeners(event) {
    syncListeners.forEach(listener => {
        try {
            listener(event);
        } catch (error) {
            console.error('Error in sync listener:', error);
        }
    });
}

/**
 * Sync all pending items from sync queue to Firestore
 */
export async function syncAll() {
    if (!isOnline) {
        console.log('Cannot sync: offline');
        return {
            success: false,
            message: 'Cannot sync while offline'
        };
    }

    if (isSyncing) {
        console.log('Sync already in progress');
        return {
            success: false,
            message: 'Sync already in progress'
        };
    }

    if (!db) {
        console.warn('Firebase not configured. Skipping sync.');
        return {
            success: false,
            message: 'Firebase not configured'
        };
    }

    isSyncing = true;
    notifyListeners({ type: 'syncStart' });

    try {
        const queue = await getSyncQueue();

        if (queue.length === 0) {
            console.log('Sync queue is empty');
            isSyncing = false;
            notifyListeners({ type: 'syncComplete', synced: 0 });
            return {
                success: true,
                synced: 0,
                message: 'Nothing to sync'
            };
        }

        console.log(`Syncing ${queue.length} items...`);

        let syncedCount = 0;
        const errors = [];

        // Process each item in the queue
        for (const item of queue) {
            try {
                await syncItem(item);
                await removeFromSyncQueue(item.id);
                syncedCount++;

                notifyListeners({
                    type: 'syncProgress',
                    current: syncedCount,
                    total: queue.length
                });
            } catch (error) {
                console.error(`Error syncing item ${item.id}:`, error);
                errors.push({ item, error: error.message });
            }
        }

        isSyncing = false;
        notifyListeners({
            type: 'syncComplete',
            synced: syncedCount,
            errors: errors.length
        });

        console.log(`Sync complete. Synced: ${syncedCount}, Errors: ${errors.length}`);

        return {
            success: true,
            synced: syncedCount,
            errors,
            message: `Successfully synced ${syncedCount} items`
        };

    } catch (error) {
        console.error('Sync error:', error);
        isSyncing = false;
        notifyListeners({ type: 'syncError', error: error.message });

        return {
            success: false,
            message: error.message
        };
    }
}

/**
 * Sync a single item to Firestore
 * @param {Object} item - Sync queue item
 */
async function syncItem(item) {
    const { collection: collectionName, documentId, data, operation } = item;

    // Get Firestore collection reference
    const collectionRef = collection(db, collectionName);
    const docRef = doc(collectionRef, documentId);

    if (operation === 'create' || operation === 'update') {
        // Check for conflicts using Last Write Wins
        const existingDoc = await getDoc(docRef);

        if (existingDoc.exists()) {
            const existingData = existingDoc.data();

            // Compare timestamps - keep the most recent
            if (existingData.updatedAt && data.updatedAt) {
                if (existingData.updatedAt > data.updatedAt) {
                    console.log(`Skipping ${documentId}: remote version is newer`);

                    // Update local data with remote version
                    await updateLocalData(collectionName, documentId, existingData);
                    return;
                }
            }
        }

        // Prepare data for Firestore
        const firestoreData = {
            ...data,
            synced: true,
            syncedAt: serverTimestamp()
        };

        // Write to Firestore
        await setDoc(docRef, firestoreData);

        // Update local synced status
        await updateLocalData(collectionName, documentId, { ...data, synced: true });

        console.log(`Synced ${collectionName}/${documentId}`);
    }
}

/**
 * Update local data after sync
 */
async function updateLocalData(collectionName, documentId, data) {
    switch (collectionName) {
        case 'factories':
            await updateFactory(data);
            break;
        case 'users':
            await updateUser(data);
            break;
        case 'results':
            await updateResult(data);
            break;
    }
}

/**
 * Manually trigger sync
 */
export async function manualSync() {
    console.log('Manual sync triggered');
    return await syncAll();
}

/**
 * Get sync statistics
 */
export async function getSyncStats() {
    const queue = await getSyncQueue();

    const stats = {
        pending: queue.length,
        byCollection: {}
    };

    // Group by collection
    queue.forEach(item => {
        if (!stats.byCollection[item.collection]) {
            stats.byCollection[item.collection] = 0;
        }
        stats.byCollection[item.collection]++;
    });

    return stats;
}

/**
 * Cleanup - remove event listeners
 */
export function cleanupSyncService() {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    syncListeners = [];
    console.log('Sync service cleaned up');
}
