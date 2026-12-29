import 'dotenv/config';
import { createApp } from './app.js';
import { seedDatabase } from './db/seed.js';
import {
  isCloudSyncConfigured,
  pullCloudVaultAndMerge,
  syncAllAccountsWithVault,
} from './services/accountVault.js';

const PORT = Number(process.env.PORT) || 4000;

async function bootstrap() {
  // 1. Apply migrations, seed official question bank, and hydrate from local Master Vault
  seedDatabase();

  // 2. Await Permanent Cloud Account Memory hydration BEFORE accepting traffic
  //    so Render rebuilds / cold starts immediately restore all previously created accounts.
  if (isCloudSyncConfigured()) {
    try {
      const ok = await Promise.race([
        pullCloudVaultAndMerge(),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 8000)),
      ]);
      if (ok) {
        syncAllAccountsWithVault();
        console.log('☁️ Đã khôi phục vĩnh viễn toàn bộ tài khoản từ Cloud Memory về máy chủ chính.');
      }
    } catch (err) {
      console.warn('⚠️ Không thể kéo Cloud Memory khi khởi động (sẽ tự động thử lại khi đăng nhập):', err);
    }
  } else if (process.env.RENDER && process.env.RENDER_PERSISTENT_DISK !== 'true') {
    console.warn(
      '⚠️ Render Free đang chạy ở chế độ ổ đĩa tạm thời. Hãy cấu hình UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (hoặc CLOUD_SYNC_GIST_ID + CLOUD_SYNC_GITHUB_TOKEN) để giữ tài khoản vĩnh viễn sau mỗi lần rebuild!'
    );
  }

  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Triết Học Master API đang chạy tại http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('❌ Lỗi khởi động máy chủ Triết Học Master:', err);
  process.exit(1);
});
