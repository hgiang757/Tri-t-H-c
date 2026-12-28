import 'dotenv/config';
import { createApp } from './app.js';
import { seedDatabase } from './db/seed.js';
import { isCloudSyncConfigured, pullCloudVaultAndMerge } from './services/accountVault.js';

const PORT = Number(process.env.PORT) || 4000;

// Ensure DB migrations and initial question bank seed are applied cleanly
seedDatabase();

if (isCloudSyncConfigured()) {
  pullCloudVaultAndMerge()
    .then((ok) => {
      if (ok) console.log('☁️ Đã đồng bộ tài khoản từ Cloud Backup về máy chủ chính.');
    })
    .catch(() => {});
}

const app = createApp();
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Triết Học Master API đang chạy tại http://localhost:${PORT}`);
});
