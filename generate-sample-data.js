/**
 * Generate Sample Excel Files
 * 
 * This script creates 3 Excel files with random factory data for testing.
 * Run this file with Node.js to generate the files.
 */

import XLSX from 'xlsx';

// Sample data pools
const industries = ['Plastic', 'Textile', 'Metal', 'Food', 'Electronics', 'Automotive', 'Pharmaceutical', 'Chemical'];
const cities = ['Cairo', 'Alexandria', 'Giza', 'Shubra El-Kheima', 'Port Said', 'Suez', 'Luxor', 'Aswan', 'Mansoura', 'Tanta'];
const priceLevels = ['low', 'medium', 'high'];

const factoryNames = [
    'Advanced Manufacturing Co.',
    'Elite Industries',
    'Prime Factory',
    'Global Production Ltd.',
    'Superior Manufacturing',
    'Apex Industries',
    'Precision Works',
    'Quality Manufacturers',
    'Innovation Factory',
    'Excellence Industries',
    'Modern Production Co.',
    'Tech Manufacturing',
    'Premier Industries',
    'Dynamic Factory',
    'Professional Manufacturing',
    'Standard Industries',
    'Reliable Production',
    'Expert Manufacturing',
    'Leading Factory',
    'Top Industries'
];

/**
 * Generate random factory data
 */
function generateFactory(index) {
    return {
        name: `${factoryNames[index % factoryNames.length]} ${Math.floor(index / factoryNames.length) + 1}`,
        industry: industries[Math.floor(Math.random() * industries.length)],
        city: cities[Math.floor(Math.random() * cities.length)],
        capacity: Math.floor(Math.random() * 1500) + 100, // 100-1600
        priceLevel: priceLevels[Math.floor(Math.random() * priceLevels.length)],
        rating: (Math.random() * 2 + 3).toFixed(1) // 3.0-5.0
    };
}

/**
 * Create an Excel file with factory data
 */
function createExcelFile(filename, count, startIndex) {
    const factories = [];

    for (let i = 0; i < count; i++) {
        factories.push(generateFactory(startIndex + i));
    }

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(factories);

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Factories');

    // Write file
    XLSX.writeFile(workbook, filename);

    console.log(`✅ Created ${filename} with ${count} factories`);
}

// Generate 3 Excel files
console.log('🏭 Generating sample factory data...\n');

createExcelFile('factories_1.xlsx', 25, 0);
createExcelFile('factories_2.xlsx', 25, 25);
createExcelFile('factories_3.xlsx', 25, 50);

console.log('\n✨ Done! You now have 3 Excel files with 75 total factories.');
console.log('📁 Files created:');
console.log('   - factories_1.xlsx (25 factories)');
console.log('   - factories_2.xlsx (25 factories)');
console.log('   - factories_3.xlsx (25 factories)');
console.log('\n💡 Import these files in the Factory Matcher application!');
