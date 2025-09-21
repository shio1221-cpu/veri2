#!/usr/bin/env tsx

import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import { db as firestore } from '../server/firestore';
import { Timestamp } from 'firebase-admin/firestore';

interface ImportResult {
  collectionName: string;
  filename: string;
  rowsProcessed: number;
  rowsImported: number;
  errors: string[];
}

// Parse CSV field values
function parseField(value: string, fieldName: string): any {
  if (!value || value.trim() === '') return null;
  
  // Handle JSON arrays and objects
  if (value.startsWith('[') || value.startsWith('{')) {
    try {
      return JSON.parse(value);
    } catch (error) {
      console.warn(`Failed to parse JSON field ${fieldName}: ${value}`);
      return value;
    }
  }
  
  // Handle timestamps
  if (fieldName.includes('At') || fieldName.includes('_at')) {
    const date = new Date(value);
    if (!isNaN(date.getTime())) {
      return Timestamp.fromDate(date);
    }
  }
  
  // Handle booleans
  if (value.toLowerCase() === 'true') return true;
  if (value.toLowerCase() === 'false') return false;
  
  // Handle numbers
  if (!isNaN(Number(value)) && !isNaN(parseFloat(value))) {
    // Check if it's an integer or float
    const num = Number(value);
    return Number.isInteger(num) ? parseInt(value) : parseFloat(value);
  }
  
  return value;
}

// Import single CSV file to Firestore collection
async function importCsvToCollection(
  filename: string,
  collectionName: string
): Promise<ImportResult> {
  console.log(`📋 Importing ${filename} to ${collectionName} collection...`);
  
  const csvPath = path.join('data', filename);
  const result: ImportResult = {
    collectionName,
    filename,
    rowsProcessed: 0,
    rowsImported: 0,
    errors: []
  };

  if (!fs.existsSync(csvPath)) {
    const error = `CSV file not found: ${csvPath}`;
    result.errors.push(error);
    console.error(`❌ ${error}`);
    return result;
  }

  const rows: any[] = [];
  
  // Read CSV file
  await new Promise<void>((resolve, reject) => {
    fs.createReadStream(csvPath)
      .pipe(csv())
      .on('data', (row) => {
        rows.push(row);
      })
      .on('end', resolve)
      .on('error', reject);
  });

  if (rows.length === 0) {
    console.log(`⚠️  No data found in ${filename}`);
    return result;
  }

  console.log(`📊 Processing ${rows.length} rows from ${filename}...`);
  
  // Process rows in batches of 400 (Firestore batch limit is 500)
  const batchSize = 400;
  const collection = firestore.collection(collectionName);
  
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = firestore.batch();
    const batchRows = rows.slice(i, i + batchSize);
    
    for (const row of batchRows) {
      result.rowsProcessed++;
      
      try {
        // Process each field
        const document: any = {};
        for (const [key, value] of Object.entries(row)) {
          document[key] = parseField(value as string, key);
        }
        
        // Use the id from CSV as document ID (preserving PostgreSQL UUIDs)
        const docId = document.id;
        if (!docId) {
          result.errors.push(`Missing ID for row ${result.rowsProcessed} in ${filename}`);
          continue;
        }
        
        // Remove id from document data (it's used as the document ID)
        delete document.id;
        
        // Add to batch
        const docRef = collection.doc(docId);
        batch.set(docRef, document);
        result.rowsImported++;
        
      } catch (error) {
        const errorMsg = `Error processing row ${result.rowsProcessed}: ${error}`;
        result.errors.push(errorMsg);
        console.error(errorMsg);
      }
    }
    
    // Commit batch
    try {
      await batch.commit();
      console.log(`✅ Imported batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(rows.length/batchSize)} (${batchRows.length} documents)`);
    } catch (error) {
      const errorMsg = `Batch commit failed: ${error}`;
      result.errors.push(errorMsg);
      console.error(errorMsg);
    }
  }

  console.log(`✅ Completed importing ${filename}: ${result.rowsImported}/${result.rowsProcessed} rows imported`);
  
  if (result.errors.length > 0) {
    console.log(`⚠️  ${result.errors.length} errors occurred during import`);
    result.errors.forEach(error => console.log(`   - ${error}`));
  }

  return result;
}

// Verify import by checking document counts
async function verifyImport(collectionName: string, expectedCount: number): Promise<boolean> {
  try {
    const snapshot = await firestore.collection(collectionName).get();
    const actualCount = snapshot.size;
    
    if (actualCount === expectedCount) {
      console.log(`✅ ${collectionName}: ${actualCount}/${expectedCount} documents verified`);
      return true;
    } else {
      console.log(`❌ ${collectionName}: ${actualCount}/${expectedCount} documents (mismatch!)`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Error verifying ${collectionName}: ${error}`);
    return false;
  }
}

async function main() {
  console.log('🚀 Starting CSV to Firestore import...\n');
  
  // Read export index for expected counts
  const indexPath = path.join('data', 'export-index.json');
  let expectedCounts: {[key: string]: number} = {};
  
  if (fs.existsSync(indexPath)) {
    const indexData = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    expectedCounts = indexData.tables.reduce((acc: any, table: any) => {
      acc[table.tableName] = table.rowCount;
      return acc;
    }, {});
    console.log('📄 Using export index for verification counts');
  }

  const importResults: ImportResult[] = [];
  
  try {
    // Import in dependency order: brands → products → users → campaigns → reviews
    importResults.push(await importCsvToCollection('brands.csv', 'brands'));
    importResults.push(await importCsvToCollection('products.csv', 'products'));
    importResults.push(await importCsvToCollection('users.csv', 'users'));
    importResults.push(await importCsvToCollection('campaigns.csv', 'campaigns'));
    importResults.push(await importCsvToCollection('reviews.csv', 'reviews'));

    // Verification phase
    console.log('\n🔍 Verifying imports...');
    let allVerified = true;
    for (const result of importResults) {
      const expected = expectedCounts[result.collectionName] || result.rowsImported;
      const verified = await verifyImport(result.collectionName, expected);
      allVerified = allVerified && verified;
    }

    // Summary
    console.log('\n📊 Import Summary:');
    console.log('==================');
    let totalImported = 0;
    let totalErrors = 0;
    
    importResults.forEach(result => {
      console.log(`${result.collectionName}: ${result.rowsImported}/${result.rowsProcessed} rows imported`);
      if (result.errors.length > 0) {
        console.log(`   ⚠️  ${result.errors.length} errors`);
      }
      totalImported += result.rowsImported;
      totalErrors += result.errors.length;
    });
    
    console.log(`\nTotal: ${totalImported} documents imported`);
    if (totalErrors > 0) {
      console.log(`⚠️  Total: ${totalErrors} errors occurred`);
    }
    
    if (allVerified) {
      console.log('\n🎉 Migration completed successfully! All data verified.');
    } else {
      console.log('\n❌ Migration completed with verification issues.');
    }
    
  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  }
}

main();