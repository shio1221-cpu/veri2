#!/usr/bin/env tsx

import { sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { users, brands, products, campaigns, reviews } from '../shared/schema';
import { db } from '../server/db'; // Use existing database connection

interface ExportResult {
  tableName: string;
  filename: string;
  rowCount: number;
  sha256: string;
}

// CSV escape function
function escapeCsv(value: any): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// Convert array/object fields to JSON strings
function serializeField(value: any): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value) || typeof value === 'object') {
    return escapeCsv(JSON.stringify(value));
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return escapeCsv(value);
}

// Export table to CSV
async function exportTableToCsv<T>(
  tableName: string, 
  table: any,
  filename: string
): Promise<ExportResult> {
  console.log(`📋 Exporting ${tableName}...`);
  
  const rows = await db.select().from(table);
  const csvPath = path.join('data', filename);
  
  if (rows.length === 0) {
    console.log(`⚠️  No data found in ${tableName}`);
    fs.writeFileSync(csvPath, '');
    return {
      tableName,
      filename,
      rowCount: 0,
      sha256: crypto.createHash('sha256').update('').digest('hex')
    };
  }

  // Get headers from first row
  const headers = Object.keys(rows[0]);
  let csvContent = headers.join(',') + '\n';

  // Add data rows
  for (const row of rows) {
    const csvRow = headers.map(header => serializeField(row[header])).join(',');
    csvContent += csvRow + '\n';
  }

  // Write to file
  fs.writeFileSync(csvPath, csvContent, 'utf8');
  
  // Calculate hash
  const hash = crypto.createHash('sha256').update(csvContent).digest('hex');
  
  console.log(`✅ Exported ${rows.length} rows to ${filename} (${hash.substring(0, 8)}...)`);
  
  return {
    tableName,
    filename,
    rowCount: rows.length,
    sha256: hash
  };
}

async function main() {
  console.log('🚀 Starting PostgreSQL to CSV export...\n');
  
  // Ensure data directory exists
  if (!fs.existsSync('data')) {
    fs.mkdirSync('data', { recursive: true });
  }

  const exportResults: ExportResult[] = [];
  
  try {
    // Export tables in dependency order: brands → products → users → campaigns → reviews
    exportResults.push(await exportTableToCsv('brands', brands, 'brands.csv'));
    exportResults.push(await exportTableToCsv('products', products, 'products.csv'));
    exportResults.push(await exportTableToCsv('users', users, 'users.csv'));
    exportResults.push(await exportTableToCsv('campaigns', campaigns, 'campaigns.csv'));
    exportResults.push(await exportTableToCsv('reviews', reviews, 'reviews.csv'));

    // Create summary index file
    const indexData = {
      exportedAt: new Date().toISOString(),
      totalRows: exportResults.reduce((sum, result) => sum + result.rowCount, 0),
      tables: exportResults
    };

    fs.writeFileSync('data/export-index.json', JSON.stringify(indexData, null, 2));

    // Display summary
    console.log('\n📊 Export Summary:');
    console.log('================');
    exportResults.forEach(result => {
      console.log(`${result.tableName}: ${result.rowCount} rows → ${result.filename}`);
    });
    console.log(`\nTotal: ${indexData.totalRows} rows exported`);
    console.log('📄 Index file: data/export-index.json');
    
  } catch (error) {
    console.error('❌ Export failed:', error);
    process.exit(1);
  }
}

main();