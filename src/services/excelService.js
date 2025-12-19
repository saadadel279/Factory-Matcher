/**
 * Excel Service
 * 
 * Handles parsing Excel files and converting them to factory objects.
 * Uses the xlsx library to read Excel files and extract factory data.
 * 
 * Expected Excel columns:
 * - name: Factory name (required)
 * - industry: Industry type (required)
 * - city: City location (required)
 * - capacity: Production capacity (required, number)
 * - priceLevel: Price level - low/medium/high (required)
 * - rating: Factory rating 1-5 (optional, defaults to 0)
 */

import * as XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';
import { addFactories } from '../db/indexedDb.js';
import { addToSyncQueue } from '../db/indexedDb.js';

/**
 * Parse a single Excel file and extract factory data
 * @param {File} file - Excel file to parse
 * @returns {Promise<Array>} Array of factory objects
 */
export async function parseExcelFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                // Get the first sheet
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];

                // Convert to JSON
                const jsonData = XLSX.utils.sheet_to_json(worksheet);

                // Convert to factory objects
                const factories = jsonData.map(row => createFactoryObject(row));

                resolve(factories);
            } catch (error) {
                reject(new Error(`Failed to parse Excel file: ${error.message}`));
            }
        };

        reader.onerror = () => {
            reject(new Error('Failed to read file'));
        };

        reader.readAsArrayBuffer(file);
    });
}

/**
 * Create a factory object from Excel row data
 * @param {Object} row - Raw row data from Excel
 * @returns {Object} Factory object with all required fields
 */
function createFactoryObject(row) {
    const now = Date.now();

    // Validate required fields
    if (!row.name || !row.industry || !row.city || !row.capacity || !row.priceLevel) {
        throw new Error(`Missing required fields in row: ${JSON.stringify(row)}`);
    }

    // Normalize priceLevel
    const priceLevel = String(row.priceLevel).toLowerCase();
    if (!['low', 'medium', 'high'].includes(priceLevel)) {
        throw new Error(`Invalid priceLevel: ${row.priceLevel}. Must be low, medium, or high.`);
    }

    return {
        id: uuidv4(),
        name: String(row.name).trim(),
        industry: String(row.industry).trim(),
        city: String(row.city).trim(),
        capacity: Number(row.capacity),
        priceLevel: priceLevel,
        rating: row.rating ? Number(row.rating) : 0,
        synced: false,
        createdAt: now,
        updatedAt: now
    };
}

/**
 * Import multiple Excel files and save factories to IndexedDB
 * @param {FileList|Array<File>} files - Excel files to import (exactly 3)
 * @returns {Promise<Object>} Import results with success/error info
 */
export async function importFactoriesFromExcel(files) {
    // Validate file count
    if (files.length !== 3) {
        throw new Error('Please select exactly 3 Excel files');
    }

    // Validate file types
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    for (const file of files) {
        const fileName = file.name.toLowerCase();
        const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));
        if (!hasValidExtension) {
            throw new Error(`Invalid file type: ${file.name}. Please upload Excel files (.xlsx, .xls, or .csv)`);
        }
    }

    try {
        // Parse all files
        const parsePromises = Array.from(files).map(file => parseExcelFile(file));
        const results = await Promise.all(parsePromises);

        // Flatten all factories into a single array
        const allFactories = results.flat();

        if (allFactories.length === 0) {
            throw new Error('No factory data found in the Excel files');
        }

        // Save to IndexedDB
        await addFactories(allFactories);

        // Add each factory to sync queue
        for (const factory of allFactories) {
            await addToSyncQueue({
                id: uuidv4(),
                collection: 'factories',
                documentId: factory.id,
                data: factory,
                operation: 'create',
                createdAt: Date.now()
            });
        }

        return {
            success: true,
            count: allFactories.length,
            factories: allFactories,
            message: `Successfully imported ${allFactories.length} factories from ${files.length} files`
        };

    } catch (error) {
        console.error('Error importing factories:', error);
        return {
            success: false,
            count: 0,
            factories: [],
            message: error.message
        };
    }
}

/**
 * Validate Excel file structure
 * @param {File} file - Excel file to validate
 * @returns {Promise<Object>} Validation result
 */
export async function validateExcelFile(file) {
    try {
        const factories = await parseExcelFile(file);

        return {
            valid: true,
            rowCount: factories.length,
            message: `File contains ${factories.length} valid factory records`
        };
    } catch (error) {
        return {
            valid: false,
            rowCount: 0,
            message: error.message
        };
    }
}

/**
 * Generate sample Excel data for testing
 * This is useful for development and testing
 */
export function generateSampleData() {
    const industries = ['Plastic', 'Textile', 'Metal', 'Food', 'Electronics'];
    const cities = ['Cairo', 'Alexandria', 'Giza', 'Shubra El-Kheima', 'Port Said'];
    const priceLevels = ['low', 'medium', 'high'];

    const sampleFactories = [];

    for (let i = 1; i <= 20; i++) {
        sampleFactories.push({
            name: `Factory ${i}`,
            industry: industries[Math.floor(Math.random() * industries.length)],
            city: cities[Math.floor(Math.random() * cities.length)],
            capacity: Math.floor(Math.random() * 1000) + 100,
            priceLevel: priceLevels[Math.floor(Math.random() * priceLevels.length)],
            rating: (Math.random() * 2 + 3).toFixed(1) // Random rating between 3.0 and 5.0
        });
    }

    return sampleFactories;
}

/**
 * Export sample data to Excel format (for testing)
 */
export function exportSampleToExcel() {
    const sampleData = generateSampleData();
    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Factories');

    // Generate download
    XLSX.writeFile(workbook, 'sample_factories.xlsx');
}
