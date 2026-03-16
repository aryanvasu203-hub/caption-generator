const fs = require("fs");
const path = require("path");

const storePath = path.join(__dirname, "..", "data", "fileStore.json");
const records = new Map();

function ensureStoreFile() {
  const dir = path.dirname(storePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(storePath)) {
    fs.writeFileSync(storePath, "[]", "utf8");
  }
}

function loadStore() {
  ensureStoreFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(storePath, "utf8"));
    parsed.forEach((record) => records.set(record.id, record));
  } catch {
    records.clear();
  }
}

function persistStore() {
  fs.writeFileSync(storePath, JSON.stringify(Array.from(records.values()), null, 2), "utf8");
}

function createRecord(record) {
  records.set(record.id, record);
  persistStore();
  return record;
}

function updateRecord(id, updates) {
  const existing = records.get(id);
  if (!existing) {
    return null;
  }

  const nextRecord = {
    ...existing,
    ...updates,
    updatedAt: new Date().toISOString()
  };

  records.set(id, nextRecord);
  persistStore();
  return nextRecord;
}

function getRecord(id) {
  return records.get(id) || null;
}

function listRecords() {
  return Array.from(records.values());
}

loadStore();

module.exports = {
  createRecord,
  updateRecord,
  getRecord,
  listRecords
};

