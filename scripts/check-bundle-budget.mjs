#!/usr/bin/env node
/**
 * Bundle size budget enforcement.
 * Reads webpack bundle analyzer output and fails if any chunk exceeds its budget.
 */

import fs from 'node:fs';
import path from 'node:path';

const BUDGETS = {
  // Lazy-loaded heavy chunks (loaded on demand)
  'maplibre-gl': 290 * 1024,      // 290 KB gz
  'hls.js': 190 * 1024,           // 190 KB gz (chunk name: a4634e51...)
  // Initial load chunks (must stay small)
  'framework': 80 * 1024,          // 80 KB gz
  'supabase': 50 * 1024,           // 50 KB gz
  'main': 50 * 1024,               // 50 KB gz
  'app/page': 45 * 1024,           // 45 KB gz
  'framer-motion': 15 * 1024,      // 15 KB gz
  'lucide-react': 12 * 1024,       // 12 KB gz
};

function parseAnalyzerHtml(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf-8');
  const scriptMatch = html.match(/window\.chartData\s*=\s*(\[.*?\]);/s);
  if (!scriptMatch) {
    throw new Error('Could not find chartData in analyzer HTML');
  }
  const chartData = JSON.parse(scriptMatch[1]);
  
  const chunks = {};
  for (const entry of chartData) {
    if (entry.isAsset && entry.label) {
      // Extract chunk name from label like "static/chunks/maplibre-gl.xxx.js"
      const match = entry.label.match(/static\/chunks\/([^.]+)/);
      if (match) {
        const name = match[1];
        // Normalize chunk names
        let normalized = name;
        if (name.startsWith('maplibre-gl')) normalized = 'maplibre-gl';
        else if (name.startsWith('hls-js') || name.startsWith('a4634e51')) normalized = 'hls.js';
        else if (name.startsWith('framework')) normalized = 'framework';
        else if (name.startsWith('supabase')) normalized = 'supabase';
        else if (name.startsWith('main-')) normalized = 'main';
        else if (name.startsWith('app/page')) normalized = 'app/page';
        else if (name.startsWith('framer-motion')) normalized = 'framer-motion';
        else if (name.startsWith('lucide-react')) normalized = 'lucide-react';
        
        if (BUDGETS[normalized] !== undefined) {
          chunks[normalized] = entry.gzipSize;
        }
      }
    }
  }
  return chunks;
}

function checkBudgets(chunks) {
  let hasFailures = false;
  console.info('\n📦 Bundle Size Budget Check\n');
  console.info('Chunk'.padEnd(20), 'Size (KB)'.padStart(10), 'Budget (KB)'.padStart(12), 'Status');
  console.info('─'.repeat(55));
  
  for (const [name, budget] of Object.entries(BUDGETS)) {
    const size = chunks[name];
    if (size === undefined) {
      console.warn(`${name.padEnd(20)} ${'MISSING'.padStart(10)} ${(budget / 1024).toFixed(0).padStart(10)} ⚠️  Not found`);
      continue;
    }
    const sizeKb = (size / 1024).toFixed(1);
    const budgetKb = (budget / 1024).toFixed(0);
    const pct = ((size / budget) * 100).toFixed(0);
    const status = size > budget ? '❌ OVER' : '✅ OK';
    if (size > budget) hasFailures = true;
    console.info(`${name.padEnd(20)} ${sizeKb.padStart(10)} ${budgetKb.padStart(11)} ${status} (${pct}%)`);
  }
  
  // Check total initial JS (excluding lazy-loaded)
  const initialChunks = ['framework', 'supabase', 'main', 'app/page', 'framer-motion', 'lucide-react'];
  const totalInitial = initialChunks.reduce((sum, name) => sum + (chunks[name] || 0), 0);
  const totalBudget = 250 * 1024; // 250 KB total initial JS budget
  const totalPct = ((totalInitial / totalBudget) * 100).toFixed(0);
  const totalStatus = totalInitial > totalBudget ? '❌ OVER' : '✅ OK';
  if (totalInitial > totalBudget) hasFailures = true;
  
  console.info('─'.repeat(55));
  console.info(`${'Total Initial JS'.padEnd(20)} ${(totalInitial / 1024).toFixed(1).padStart(10)} ${(totalBudget / 1024).toFixed(0).padStart(11)} ${totalStatus} (${totalPct}%)`);
  console.info('');
  
  return hasFailures;
}

const analyzerPath = path.resolve('.next/analyze/client.html');
if (!fs.existsSync(analyzerPath)) {
  console.error('❌ Bundle analyzer output not found. Run with ANALYZE=true first.');
  process.exit(1);
}

const chunks = parseAnalyzerHtml(analyzerPath);
const failed = checkBudgets(chunks);

if (failed) {
  console.error('💥 Bundle size budget exceeded. Consider code-splitting or removing dependencies.');
  process.exit(1);
} else {
  console.info('✅ All bundle sizes within budget.');
  process.exit(0);
}
