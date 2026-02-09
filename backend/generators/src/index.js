#!/usr/bin/env node

/**
 * Documentation Generator - Main Entry Point
 * 
 * Orchestrates the generation of all Phase-1 documentation.
 */

import { systemDefinition } from './data/system-definition.js';
import { writeFile } from './utils/file-writer.js';
import { generateAgentsReadme } from './generators/agents-readme-generator.js';

console.log('🚀 Starting MSME Phase-1 Documentation Generation...\n');

// Track generation results
const results = {
  success: [],
  failed: [],
};

/**
 * Generate a document using a generator function
 */
function generateDocument(generatorFn, filePath, description) {
  try {
    const content = generatorFn(systemDefinition);
    writeFile(filePath, content);
    results.success.push(filePath);
    console.log(`✅ Generated: ${filePath}`);
  } catch (error) {
    results.failed.push({ path: filePath, error: error.message });
    console.error(`❌ Failed: ${filePath} - ${error.message}`);
  }
}

// Main generation flow
async function generateAll() {
  console.log('📋 System Definition Loaded:');
  console.log(`   - ${systemDefinition.events.length} events`);
  console.log(`   - ${systemDefinition.roles.length} roles`);
  console.log(`   - ${systemDefinition.agents.length} agents`);
  console.log(`   - ${systemDefinition.databaseTables.length} database tables\n`);
  
  console.log('📝 Generating documentation...\n');
  
  // Generate agent architecture README
  generateDocument(
    generateAgentsReadme,
    'msme-smart-logistics/backend/agents/README.md',
    'Agent Architecture Overview'
  );
  
  // TODO: Add more generators here as they are implemented
  // generateDocument(generateEventsDoc, 'msme-smart-logistics/docs/events.md', 'Events Catalog');
  // generateDocument(generateSecurityDoc, 'msme-smart-logistics/docs/security.md', 'Security Model');
  // etc.
  
  console.log('\n✨ Generation Complete!\n');
  console.log(`✅ Success: ${results.success.length} files`);
  console.log(`❌ Failed: ${results.failed.length} files`);
  
  if (results.failed.length > 0) {
    console.log('\n❌ Failed files:');
    results.failed.forEach(f => console.log(`   - ${f.path}: ${f.error}`));
    process.exit(1);
  }
}

// Run generation
generateAll().catch(error => {
  console.error('💥 Generation failed:', error);
  process.exit(1);
});
