/**
 * IndexedDB Database Layer
 * 
 * This module handles all local database operations for the offline-first application.
 * It creates and manages four object stores:
 * - factories: Store factory data imported from Excel
 * - users: Store user requirement submissions
 * - results: Store matching results
 * - syncQueue: Track items that need to be synced to Firebase
 */

import { openDB } from 'idb';

const DB_NAME = 'FactoryMatcherDB';
const DB_VERSION = 1;

/**
 * Initialize and open the IndexedDB database
 * Creates object stores and indexes on first run or version upgrade
 */
export async function initDB() {
    const db = await openDB(DB_NAME, DB_VERSION, {
        upgrade(db, oldVersion, newVersion, transaction) {
            // Create factories store
            if (!db.objectStoreNames.contains('factories')) {
                const factoryStore = db.createObjectStore('factories', { keyPath: 'id' });
                factoryStore.createIndex('industry', 'industry', { unique: false });
                factoryStore.createIndex('city', 'city', { unique: false });
                factoryStore.createIndex('synced', 'synced', { unique: false });
            }

            // Create users store
            if (!db.objectStoreNames.contains('users')) {
                const userStore = db.createObjectStore('users', { keyPath: 'id' });
                userStore.createIndex('createdAt', 'createdAt', { unique: false });
                userStore.createIndex('synced', 'synced', { unique: false });
            }

            // Create results store
            if (!db.objectStoreNames.contains('results')) {
                const resultStore = db.createObjectStore('results', { keyPath: 'id' });
                resultStore.createIndex('userId', 'userId', { unique: false });
                resultStore.createIndex('createdAt', 'createdAt', { unique: false });
                resultStore.createIndex('synced', 'synced', { unique: false });
            }

            // Create syncQueue store
            if (!db.objectStoreNames.contains('syncQueue')) {
                const syncStore = db.createObjectStore('syncQueue', { keyPath: 'id' });
                syncStore.createIndex('collection', 'collection', { unique: false });
                syncStore.createIndex('createdAt', 'createdAt', { unique: false });
            }
        },
    });

    return db;
}

/**
 * Get the database instance
 */
export async function getDB() {
    return await openDB(DB_NAME, DB_VERSION);
}

// ==================== FACTORIES OPERATIONS ====================

/**
 * Add a single factory to the database
 */
export async function addFactory(factory) {
    const db = await getDB();
    await db.add('factories', factory);
}

/**
 * Add multiple factories in a transaction
 */
export async function addFactories(factories) {
    const db = await getDB();
    const tx = db.transaction('factories', 'readwrite');

    await Promise.all([
        ...factories.map(factory => tx.store.add(factory)),
        tx.done
    ]);
}

/**
 * Get all factories from the database
 */
export async function getAllFactories() {
    const db = await getDB();
    return await db.getAll('factories');
}

/**
 * Get a single factory by ID
 */
export async function getFactory(id) {
    const db = await getDB();
    return await db.get('factories', id);
}

/**
 * Update a factory
 */
export async function updateFactory(factory) {
    const db = await getDB();
    await db.put('factories', factory);
}

/**
 * Delete a factory
 */
export async function deleteFactory(id) {
    const db = await getDB();
    await db.delete('factories', id);
}

/**
 * Get factories by industry
 */
export async function getFactoriesByIndustry(industry) {
    const db = await getDB();
    return await db.getAllFromIndex('factories', 'industry', industry);
}

/**
 * Get factories by city
 */
export async function getFactoriesByCity(city) {
    const db = await getDB();
    return await db.getAllFromIndex('factories', 'city', city);
}

// ==================== USERS OPERATIONS ====================

/**
 * Add a user requirement submission
 */
export async function addUser(user) {
    const db = await getDB();
    await db.add('users', user);
}

/**
 * Get all users
 */
export async function getAllUsers() {
    const db = await getDB();
    return await db.getAll('users');
}

/**
 * Get a single user by ID
 */
export async function getUser(id) {
    const db = await getDB();
    return await db.get('users', id);
}

/**
 * Update a user
 */
export async function updateUser(user) {
    const db = await getDB();
    await db.put('users', user);
}

// ==================== RESULTS OPERATIONS ====================

/**
 * Add matching results
 */
export async function addResult(result) {
    const db = await getDB();
    await db.add('results', result);
}

/**
 * Get all results
 */
export async function getAllResults() {
    const db = await getDB();
    return await db.getAll('results');
}

/**
 * Get results by user ID
 */
export async function getResultsByUserId(userId) {
    const db = await getDB();
    return await db.getAllFromIndex('results', 'userId', userId);
}

/**
 * Get a single result by ID
 */
export async function getResult(id) {
    const db = await getDB();
    return await db.get('results', id);
}

/**
 * Update a result
 */
export async function updateResult(result) {
    const db = await getDB();
    await db.put('results', result);
}

// ==================== SYNC QUEUE OPERATIONS ====================

/**
 * Add an item to the sync queue
 */
export async function addToSyncQueue(item) {
    const db = await getDB();
    await db.add('syncQueue', item);
}

/**
 * Get all items in the sync queue
 */
export async function getSyncQueue() {
    const db = await getDB();
    return await db.getAll('syncQueue');
}

/**
 * Remove an item from the sync queue
 */
export async function removeFromSyncQueue(id) {
    const db = await getDB();
    await db.delete('syncQueue', id);
}

/**
 * Clear the entire sync queue
 */
export async function clearSyncQueue() {
    const db = await getDB();
    const tx = db.transaction('syncQueue', 'readwrite');
    await tx.store.clear();
    await tx.done;
}

/**
 * Get unsynced items from a specific collection
 */
export async function getUnsyncedByCollection(collection) {
    const db = await getDB();
    return await db.getAllFromIndex('syncQueue', 'collection', collection);
}

// ==================== UTILITY OPERATIONS ====================

/**
 * Clear all data from the database (useful for testing)
 */
export async function clearAllData() {
    const db = await getDB();
    const tx = db.transaction(['factories', 'users', 'results', 'syncQueue'], 'readwrite');

    await Promise.all([
        tx.objectStore('factories').clear(),
        tx.objectStore('users').clear(),
        tx.objectStore('results').clear(),
        tx.objectStore('syncQueue').clear(),
        tx.done
    ]);
}

/**
 * Get database statistics
 */
export async function getDBStats() {
    const db = await getDB();

    const [factories, users, results, syncQueue] = await Promise.all([
        db.count('factories'),
        db.count('users'),
        db.count('results'),
        db.count('syncQueue')
    ]);

    return {
        factories,
        users,
        results,
        syncQueue
    };
}
