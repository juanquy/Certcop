import crypto from 'crypto';
import path from 'path';
import fs from 'fs';

/**
 * Generates a content hash for a file
 * 
 * @param filePath The path to the file
 * @returns A hash string for the file content
 */
export function generateFileHash(filePath: string): string {
  try {
    if (!fs.existsSync(filePath)) {
      console.error(`File does not exist: ${filePath}`);
      return '';
    }
    
    const fileBuffer = fs.readFileSync(filePath);
    const hashSum = crypto.createHash('sha256');
    hashSum.update(fileBuffer);
    return hashSum.digest('hex').substring(0, 12);
  } catch (error) {
    console.error(`Error generating hash for ${filePath}:`, error);
    return '';
  }
}

/**
 * Creates a new filename with a content hash
 * 
 * @param filePath The original file path
 * @returns A new filename with the hash incorporated
 */
export function createHashedFilename(filePath: string): string {
  if (!fs.existsSync(filePath)) {
    return filePath;
  }
  
  const hash = generateFileHash(filePath);
  if (!hash) {
    return filePath;
  }
  
  const parsedPath = path.parse(filePath);
  return `${parsedPath.name}.${hash}${parsedPath.ext}`;
}

/**
 * Copies a file to a new path with a content hash in the filename
 * 
 * @param sourcePath The source file path
 * @param destinationDir The destination directory
 * @returns The new file path with hash, or null if operation failed
 */
export function copyFileWithHash(sourcePath: string, destinationDir: string): string | null {
  try {
    if (!fs.existsSync(sourcePath)) {
      console.error(`Source file does not exist: ${sourcePath}`);
      return null;
    }
    
    // Create destination directory if it doesn't exist
    if (!fs.existsSync(destinationDir)) {
      fs.mkdirSync(destinationDir, { recursive: true });
    }
    
    const hash = generateFileHash(sourcePath);
    const parsedPath = path.parse(sourcePath);
    const hashedFilename = `${parsedPath.name}.${hash}${parsedPath.ext}`;
    const destinationPath = path.join(destinationDir, hashedFilename);
    
    // Copy the file
    fs.copyFileSync(sourcePath, destinationPath);
    
    return `/${path.relative(process.cwd(), destinationPath).replace(/\\/g, '/')}`;
  } catch (error) {
    console.error(`Error copying file with hash: ${sourcePath} -> ${destinationDir}:`, error);
    return null;
  }
}

/**
 * Gets the public URL for a file with its content hash
 * 
 * @param filePath The file path
 * @param publicDir The public directory
 * @returns The public URL with hash
 */
export function getHashedPublicUrl(filePath: string, publicDir = 'public'): string {
  // Check if the file is already in the public directory
  const isInPublicDir = filePath.includes(publicDir);
  
  // If the file is already in the public directory, just generate the hash
  if (isInPublicDir) {
    const hash = generateFileHash(filePath);
    const parsedPath = path.parse(filePath);
    const hashedPath = `${parsedPath.dir}/${parsedPath.name}.${hash}${parsedPath.ext}`;
    
    // Convert to public URL
    return `/${path.relative(path.join(process.cwd(), publicDir), hashedPath).replace(/\\/g, '/')}`;
  }
  
  // Otherwise, copy the file to the public directory with a hash
  const publicPath = path.join(process.cwd(), publicDir);
  return copyFileWithHash(filePath, publicPath) || '';
}