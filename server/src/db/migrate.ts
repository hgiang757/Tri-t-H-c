import 'dotenv/config';
import { getDb, runMigrations, getDbPath } from './db.js';

const db = getDb();
runMigrations(db);
console.log(`✅ Đã chạy migration thành công tại: ${getDbPath()}`);
