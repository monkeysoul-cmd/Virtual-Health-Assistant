/**
 * Persistent File-based JSON Database Driver
 * Provides reliable, synchronized storage for appointments and audit records.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('./index');

const parsedMaxDocs = parseInt(process.env.MAX_COLLECTION_DOCS || '5000', 10);
const MAX_COLLECTION_DOCS = Number.isFinite(parsedMaxDocs) && parsedMaxDocs >= 10 ? parsedMaxDocs : 5000;

class JsonDatabase {
  constructor(storageDir) {
    this.storageDir = path.resolve(storageDir);
    this.ensureDirectoryExists();
  }

  ensureDirectoryExists() {
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
    }
  }

  getFilePath(collectionName) {
    if (typeof collectionName !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(collectionName)) {
      throw new Error('Invalid collection name.');
    }
    const resolved = path.resolve(this.storageDir, `${collectionName}.json`);
    if (!resolved.startsWith(this.storageDir + path.sep)) {
      throw new Error('Invalid collection path.');
    }
    return resolved;
  }

  /**
   * Reads all documents in a collection (fails closed on read or parse corruption)
   * @param {string} collectionName
   * @returns {Array<any>}
   */
  readCollection(collectionName) {
    const filePath = this.getFilePath(collectionName);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify([], null, 2), 'utf8');
      return [];
    }

    let parsed;
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      parsed = JSON.parse(raw || '[]');
    } catch (err) {
      console.error(`[DB] Error reading collection "${collectionName}":`, err.message);
      const dbErr = new Error(`Failed to read storage collection "${collectionName}".`);
      dbErr.statusCode = 500;
      dbErr.code = 'DATABASE_READ_ERROR';
      throw dbErr;
    }

    if (!Array.isArray(parsed)) {
      const dbErr = new Error(`Corrupted storage format in collection "${collectionName}".`);
      dbErr.statusCode = 500;
      dbErr.code = 'DATABASE_CORRUPT';
      throw dbErr;
    }

    return parsed;
  }

  /**
   * Atomically writes all documents in a collection using a unique temp file
   * @param {string} collectionName
   * @param {Array<any>} data
   * @returns {boolean}
   */
  writeCollection(collectionName, data) {
    const filePath = this.getFilePath(collectionName);
    const tempPath = `${filePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    try {
      this.ensureDirectoryExists();
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
      fs.renameSync(tempPath, filePath);
      return true;
    } catch (err) {
      console.error(`[DB] Error writing collection "${collectionName}":`, err.message);
      try {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
      } catch {
        // Ignore cleanup failure
      }
      return false;
    }
  }

  /**
   * Finds documents matching a predicate or filter object
   * @param {string} collectionName
   * @param {Function|object} query
   * @returns {Array<any>}
   */
  find(collectionName, query = {}) {
    const items = this.readCollection(collectionName);
    if (typeof query === 'function') {
      return items.filter(query);
    }
    return items.filter(item => {
      return Object.keys(query).every(key => Object.hasOwn(item, key) && item[key] === query[key]);
    });
  }

  /**
   * Finds a single document by ID or filter
   * @param {string} collectionName
   * @param {string|Function|object} query
   * @returns {any|null}
   */
  findOne(collectionName, query) {
    const items = this.readCollection(collectionName);
    if (typeof query === 'string') {
      return items.find(item => item.id === query) || null;
    }
    if (typeof query === 'function') {
      return items.find(query) || null;
    }
    return items.find(item => {
      return Object.keys(query).every(key => Object.hasOwn(item, key) && item[key] === query[key]);
    }) || null;
  }

  /**
   * Inserts a document into collection
   * @param {string} collectionName
   * @param {object} doc
   * @returns {object}
   */
  insert(collectionName, doc) {
    let items = this.readCollection(collectionName);

    if (items.length >= MAX_COLLECTION_DOCS) {
      // Reclaim space from stale appointments older than 30 days before rejecting new writes
      const cutoffDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      items = items.filter(item => !(typeof item?.date === 'string' && item.date < cutoffDate));
      if (items.length >= MAX_COLLECTION_DOCS) {
        const capErr = new Error('Storage capacity limit reached. Please try again later.');
        capErr.statusCode = 503;
        capErr.code = 'STORAGE_CAPACITY_EXCEEDED';
        throw capErr;
      }
    }

    const newDoc = {
      id: doc.id || `doc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...doc
    };
    items.push(newDoc);
    if (!this.writeCollection(collectionName, items)) {
      const writeErr = new Error(`Failed to persist record to "${collectionName}".`);
      writeErr.statusCode = 500;
      writeErr.code = 'DATABASE_WRITE_ERROR';
      throw writeErr;
    }
    return newDoc;
  }

  /**
   * Updates an existing document
   * @param {string} collectionName
   * @param {string} id
   * @param {object} updates
   * @returns {object|null}
   */
  update(collectionName, id, updates) {
    const items = this.readCollection(collectionName);
    const idx = items.findIndex(item => item.id === id);
    if (idx === -1) return null;

    items[idx] = {
      ...items[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    if (!this.writeCollection(collectionName, items)) {
      const writeErr = new Error(`Failed to update record in "${collectionName}".`);
      writeErr.statusCode = 500;
      writeErr.code = 'DATABASE_WRITE_ERROR';
      throw writeErr;
    }
    return items[idx];
  }

  /**
   * Deletes a document by id
   * @param {string} collectionName
   * @param {string} id
   * @returns {boolean}
   */
  delete(collectionName, id) {
    const items = this.readCollection(collectionName);
    const initialLen = items.length;
    const filtered = items.filter(item => item.id !== id);
    if (filtered.length === initialLen) return false;
    if (!this.writeCollection(collectionName, filtered)) {
      const writeErr = new Error(`Failed to delete record from "${collectionName}".`);
      writeErr.statusCode = 500;
      writeErr.code = 'DATABASE_WRITE_ERROR';
      throw writeErr;
    }
    return true;
  }
}

const db = new JsonDatabase(config.storageDir);

module.exports = db;
