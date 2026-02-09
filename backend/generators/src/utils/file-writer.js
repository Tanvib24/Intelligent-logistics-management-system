/**
 * File Writer Utility
 * 
 * Provides safe file writing with directory isolation checks.
 * Ensures files are only written to allowed directories.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Allowed directories for documentation generation
const ALLOWED_DIRECTORIES = [
  '/docs/',
  '/backend/agents/',
  '/backend/api/',
];

// Forbidden directories that should never be modified
const FORBIDDEN_DIRECTORIES = [
  '/backend/schema/',
  '/frontend/',
];

/**
 * Validates that a file path is within allowed directories
 * @param {string} filePath - The file path to validate
 * @returns {boolean} - True if path is allowed, false otherwise
 */
export function isPathAllowed(filePath) {
  const normalizedPath = path.normalize(filePath).replace(/\\/g, '/');
  
  // Check if path is in forbidden directories
  for (const forbidden of FORBIDDEN_DIRECTORIES) {
    if (normalizedPath.includes(forbidden)) {
      return false;
    }
  }
  
  // Check if path is in allowed directories
  for (const allowed of ALLOWED_DIRECTORIES) {
    if (normalizedPath.includes(allowed)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Writes content to a file with directory isolation checks
 * @param {string} filePath - The file path relative to project root
 * @param {string} content - The content to write
 * @throws {Error} - If path is not allowed or write fails
 */
export function writeFile(filePath, content) {
  if (!isPathAllowed(filePath)) {
    throw new Error(
      `Operation rejected: Cannot write to ${filePath}. ` +
      `Only allowed directories: ${ALLOWED_DIRECTORIES.join(', ')}`
    );
  }
  
  // Get the project root (3 levels up from this file)
  const projectRoot = path.resolve(__dirname, '../../../..');
  const fullPath = path.join(projectRoot, filePath);
  
  // Ensure directory exists
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  // Write the file
  try {
    fs.writeFileSync(fullPath, content, 'utf8');
    return { success: true, path: filePath };
  } catch (error) {
    throw new Error(`Cannot write to ${filePath}: ${error.message}`);
  }
}

/**
 * Writes multiple files with directory isolation checks
 * @param {Array<{path: string, content: string}>} files - Array of file objects
 * @returns {Array<{success: boolean, path: string, error?: string}>} - Results for each file
 */
export function writeFiles(files) {
  const results = [];
  
  for (const file of files) {
    try {
      const result = writeFile(file.path, file.content);
      results.push(result);
    } catch (error) {
      results.push({
        success: false,
        path: file.path,
        error: error.message,
      });
    }
  }
  
  return results;
}

/**
 * Checks if a file exists
 * @param {string} filePath - The file path relative to project root
 * @returns {boolean} - True if file exists
 */
export function fileExists(filePath) {
  const projectRoot = path.resolve(__dirname, '../../../..');
  const fullPath = path.join(projectRoot, filePath);
  return fs.existsSync(fullPath);
}
