import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { getDb, runMigrations } from './db.js';
import { hydrateUsersFromVaultOnStartup, syncAllAccountsWithVault } from '../services/accountVault.js';
import { PHILOSOPHY_CURRICULUM, buildReferenceExplanation, computeQuestionHash } from '../services/classifier.js';
import { commitParsedDrafts, parseJsonBuffer } from '../services/questionImporter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SAMPLE_QUESTIONS = [
  {
    source_number: 'Mẫu 1',
    source_file: 'Ngân hàng câu hỏi mẫu (Dành cho kiểm thử hệ thống)',
    content: '[CÂU HỎI MẪU KIỂM THỬ] Phạm trù nào dùng để chỉ mối liên hệ bản chất, tất nhiên, phổ biến và lặp đi lặp lại giữa các sự vật, hiện tượng?',
    options: [
      { key: 'A', text: 'Hiện tượng' },
      { key: 'B', text: 'Quy luật' },
      { key: 'C', text: 'Ngẫu nhiên' },
      { key: 'D', text: 'Cái đơn nhất' },
    ],
    correct_answer: 'B',
    explanation: 'Quy luật là mối liên hệ bản chất, tất nhiên, phổ biến và lặp đi lặp lại giữa các mặt, các yếu tố, các thuộc tính bên trong mỗi sự vật hoặc giữa các sự vật, hiện tượng với nhau.',
    chapter: 'Chương 2',
    topic: 'Ba quy luật cơ bản của Phép biện chứng',
    difficulty: 'easy',
    is_verified: true,
    needs_verification: false,
  },
  {
    source_number: 'Mẫu 2',
    source_file: 'Ngân hàng câu hỏi mẫu (Dành cho kiểm thử hệ thống)',
    content: '[CÂU HỎI MẪU KIỂM THỬ] Theo phép biện chứng duy vật, quá trình tích lũy kiến thức hằng ngày cho đến kỳ thi tốt nghiệp đạt bằng cử nhân minh họa rõ nhất cho quy luật nào?',
    options: [
      { key: 'A', text: 'Quy luật chuyển hóa từ những thay đổi về lượng thành những thay đổi về chất và ngược lại' },
      { key: 'B', text: 'Quy luật phủ định của phủ định' },
      { key: 'C', text: 'Quy luật đấu tranh giai cấp' },
      { key: 'D', text: 'Quy luật cơ sở hạ tầng quyết định kiến trúc thượng tầng' },
    ],
    correct_answer: 'A',
    explanation: 'Tích lũy tri thức dần dần là thay đổi về lượng; vượt qua kỳ thi tốt nghiệp chuyển từ sinh viên thành cử nhân là bước nhảy thay đổi về chất.',
    chapter: 'Chương 2',
    topic: 'Ba quy luật cơ bản của Phép biện chứng',
    difficulty: 'easy',
    is_verified: true,
    needs_verification: false,
  },
  {
    source_number: 'Mẫu 3',
    source_file: 'Ngân hàng câu hỏi mẫu (Dành cho kiểm thử hệ thống)',
    content: '[CÂU HỎI MẪU KIỂM THỬ] Nguyên tắc phương pháp luận nào yêu cầu khi đánh giá sự vật phải đặt nó trong không gian, thời gian và điều kiện hoàn cảnh xác định?',
    options: [
      { key: 'A', text: 'Quan điểm siêu hình' },
      { key: 'B', text: 'Quan điểm lịch sử - cụ thể' },
      { key: 'C', text: 'Quan điểm chiết trung' },
      { key: 'D', text: 'Quan điểm duy tâm chủ quan' },
    ],
    correct_answer: 'B',
    explanation: 'Quan điểm lịch sử - cụ thể được rút ra từ nguyên lý về mối liên hệ phổ biến và sự phát triển, yêu cầu xem xét sự vật gắn với điều kiện không gian, thời gian cụ thể.',
    chapter: 'Chương 2',
    topic: 'Hai nguyên lý của Phép biện chứng duy vật',
    difficulty: 'medium',
    is_verified: true,
    needs_verification: false,
  },
  {
    source_number: 'Mẫu 4',
    source_file: 'Ngân hàng câu hỏi mẫu (Dành cho kiểm thử hệ thống)',
    content: '[CÂU HỎI MẪU KIỂM THỬ] Trong cấu trúc của lực lượng sản xuất, yếu tố nào được coi là năng động nhất, cách mạng nhất?',
    options: [
      { key: 'A', text: 'Đối tượng lao động tự nhiên' },
      { key: 'B', text: 'Công cụ lao động' },
      { key: 'C', text: 'Phương tiện bảo quản' },
      { key: 'D', text: 'Hệ thống pháp luật' },
    ],
    correct_answer: 'B',
    explanation: 'Công cụ lao động là yếu tố năng động nhất, cách mạng nhất trong lực lượng sản xuất, biểu thị trình độ chinh phục tự nhiên của con người.',
    chapter: 'Chương 3',
    topic: 'Hình thái kinh tế - xã hội & Sản xuất vật chất',
    difficulty: 'medium',
    is_verified: true,
    needs_verification: false,
  },
  {
    source_number: 'Mẫu 5',
    source_file: 'Ngân hàng câu hỏi mẫu (Dành cho kiểm thử hệ thống)',
    content: '[CÂU HỎI MẪU KIỂM THỬ] Theo C.Mác, luận điểm nào phản ánh đúng bản chất mối quan hệ giữa lý luận và thực tiễn?',
    options: [
      { key: 'A', text: 'Lý luận luôn quyết định thực tiễn' },
      { key: 'B', text: 'Thực tiễn là cơ sở, động lực, mục đích của nhận thức và là tiêu chuẩn kiểm tra chân lý' },
      { key: 'C', text: 'Thực tiễn và lý luận tồn tại hoàn toàn độc lập' },
      { key: 'D', text: 'Chỉ có cảm giác trực tiếp mới tạo ra chân lý tuyệt đối' },
    ],
    correct_answer: 'B',
    explanation: 'Lý luận nhận thức duy vật biện chứng khẳng định thực tiễn là cơ sở, động lực, mục đích của nhận thức và tiêu chuẩn khách quan của chân lý.',
    chapter: 'Chương 2',
    topic: 'Lý luận nhận thức & Thực tiễn',
    difficulty: 'easy',
    is_verified: true,
    needs_verification: false,
  },
  {
    source_number: 'Mẫu 6',
    source_file: 'Ngân hàng câu hỏi mẫu (Dành cho kiểm thử hệ thống)',
    content: '[CÂU HỎI MẪU KIỂM THỬ] Tác phẩm nào của Ph.Ăngghen đã trình bày rõ ràng mặt thứ nhất và mặt thứ hai của vấn đề cơ bản của triết học?',
    options: [
      { key: 'A', text: 'Lút-vích Phoi-ơ-bắc và sự cáo chung của triết học cổ điển Đức' },
      { key: 'B', text: 'Tư bản (Quyển I)' },
      { key: 'C', text: 'Bút ký triết học' },
      { key: 'D', text: 'Nhà nước và cách mạng' },
    ],
    correct_answer: 'A',
    explanation: 'Trong tác phẩm "Lút-vích Phoi-ơ-bắc và sự cáo chung của triết học cổ điển Đức" (1886), Ph.Ăngghen nêu rõ vấn đề cơ bản lớn của mọi triết học là mối quan hệ giữa tư duy và tồn tại.',
    chapter: 'Chương 1',
    topic: 'Khái luận & Vấn đề cơ bản của Triết học',
    difficulty: 'hard',
    is_verified: true,
    needs_verification: false,
  },
];

const CORE_CONCEPT_FLASHCARDS = [
  {
    chapterCode: 'CH1',
    front: 'Vấn đề cơ bản của Triết học (Ph.Ăngghen)',
    back: 'Là mối quan hệ giữa Tư duy và Tồn tại (Vật chất và Ý thức). Gồm 2 mặt:\n• Mặt thứ nhất (Bản thể luận): Giữa vật chất và ý thức, cái nào có trước, cái nào có sau, cái nào quyết định cái nào? (Phân chia Chủ nghĩa duy vật và Chủ nghĩa duy tâm).\n• Mặt thứ hai (Nhận thức luận): Con người có khả năng nhận thức được thế giới hay không? (Phân chia Thuyết khả tri và Thuyết bất khả tri).',
    hint: 'Gồm 2 mặt: Bản thể luận & Nhận thức luận',
    tags: 'vấn đề cơ bản,duy vật,duy tâm',
  },
  {
    chapterCode: 'CH1',
    front: 'Ba hình thức cơ bản của Chủ nghĩa duy vật trong lịch sử',
    back: '1. Chủ nghĩa duy vật chất phác (cổ đại): trực quan, mộc mạc, đồng nhất vật chất với dạng cụ thể (nước, lửa, nguyên tử).\n2. Chủ nghĩa duy vật siêu hình (thế kỷ XVII–XVIII): chịu ảnh hưởng cơ học cổ điển, máy móc, cô lập.\n3. Chủ nghĩa duy vật biện chứng (do C.Mác và Ph.Ăngghen sáng lập, V.I.Lênin phát triển): đỉnh cao, thống nhất thế giới quan duy vật và phương pháp biện chứng.',
    hint: 'Chất phác → Siêu hình → Biện chứng',
    tags: 'chủ nghĩa duy vật,lịch sử triết học',
  },
  {
    chapterCode: 'CH1',
    front: 'Ba nguồn gốc lý luận trực tiếp của Chủ nghĩa Mác',
    back: '1. Triết học cổ điển Đức (trực tiếp nhất: phép biện chứng của Hêghen và chủ nghĩa duy vật của Phoiơbắc).\n2. Kinh tế chính trị học cổ điển Anh (A.Smith, D.Ricardo).\n3. Chủ nghĩa xã hội không tưởng Pháp và Anh (Xanh Ximông, Phuriê, Ô-oen).',
    hint: 'Đức (Triết học) – Anh (Kinh tế chính trị) – Pháp/Anh (CNXH không tưởng)',
    tags: 'nguồn gốc lý luận,triết học Mác',
  },
  {
    chapterCode: 'CH1',
    front: 'Ba phát minh khoa học tự nhiên nửa đầu thế kỷ XIX (tiền đề Triết học Mác)',
    back: '1. Định luật bảo toàn và chuyển hóa năng lượng (chứng minh sự chuyển hóa của giới tự nhiên vô cơ).\n2. Học thuyết tế bào (chứng minh sự thống nhất giữa giới động vật và thực vật).\n3. Học thuyết tiến hóa của Đác-uyn (chứng minh nguồn gốc tự nhiên và phát triển của sinh giới).',
    hint: 'Năng lượng – Tế bào – Tiến hóa',
    tags: 'tiền đề khoa học tự nhiên',
  },
  {
    chapterCode: 'CH2',
    front: 'Định nghĩa Vật chất của V.I.Lênin',
    back: '“Vật chất là một phạm trù triết học dùng để chỉ thực tại khách quan được đem lại cho con người trong cảm giác, được cảm giác của chúng ta chép lại, chụp lại, phản ánh, và tồn tại không lệ thuộc vào cảm giác.”\n(Trong tác phẩm "Chủ nghĩa duy vật và chủ nghĩa kinh nghiệm phê phán", 1909).',
    hint: 'Thuộc tính cốt lõi: Thực tại khách quan, độc lập với ý thức',
    tags: 'vật chất,Lênin,thực tại khách quan',
  },
  {
    chapterCode: 'CH2',
    front: '5 hình thức vận động cơ bản của Vật chất (Ph.Ăngghen)',
    back: 'Từ thấp đến cao:\n1. Vận động cơ học (di chuyển vị trí trong không gian)\n2. Vận động vật lý (phân tử, nhiệt, điện, hạt cơ bản)\n3. Vận động hóa học (hóa hợp, phân giải các chất)\n4. Vận động sinh học (trao đổi chất của cơ thể sống)\n5. Vận động xã hội (cao nhất, phức tạp nhất — biến đổi các hình thái KT-XH).',
    hint: 'Cơ → Lý → Hóa → Sinh → Xã hội',
    tags: 'vận động,Ăngghen',
  },
  {
    chapterCode: 'CH2',
    front: 'Nguồn gốc và Bản chất của Ý thức',
    back: '• Nguồn gốc tự nhiên: Bộ óc con người + Thế giới khách quan tác động vào bộ óc (thuộc tính phản ánh).\n• Nguồn gốc xã hội (quyết định trực tiếp): Lao động + Ngôn ngữ.\n• Bản chất: Là hình ảnh chủ quan của thế giới khách quan; là sự phản ánh tích cực, tự giác, sáng tạo hiện thực khách quan vào bộ óc người thông qua thực tiễn.',
    hint: 'Tự nhiên (Bộ óc + TGKQ) & Xã hội (Lao động + Ngôn ngữ)',
    tags: 'ý thức,nguồn gốc ý thức',
  },
  {
    chapterCode: 'CH2',
    front: 'Hai nguyên lý cơ bản của Phép biện chứng duy vật',
    back: '1. Nguyên lý về mối liên hệ phổ biến (tính khách quan, phổ biến, đa dạng) → Rút ra Quan điểm Toàn diện và Quan điểm Lịch sử - cụ thể.\n2. Nguyên lý về sự phát triển (đi lên từ thấp đến cao theo đường xoáy ốc; tính khách quan, phổ biến, kế thừa, đa dạng) → Rút ra Quan điểm Phát triển.',
    hint: 'Mối liên hệ phổ biến & Sự phát triển',
    tags: 'nguyên lý,phép biện chứng',
  },
  {
    chapterCode: 'CH2',
    front: 'Ba quy luật cơ bản của Phép biện chứng duy vật và vị trí từng quy luật',
    back: '1. Quy luật Lượng – Chất: Chỉ ra CÁCH THỨC của sự vận động, phát triển (Độ, Điểm nút, Bước nhảy).\n2. Quy luật Mâu thuẫn (Thống nhất và đấu tranh của các mặt đối lập): HẠT NHÂN của phép biện chứng, chỉ ra NGUỒN GỐC, ĐỘNG LỰC của sự phát triển.\n3. Quy luật Phủ định của phủ định: Chỉ ra KHUYNH HƯỚNG phát triển (đường xoáy ốc đi lên, tính kế thừa).',
    hint: 'Cách thức (Lượng-Chất) – Nguồn gốc (Mâu thuẫn) – Khuynh hướng (Phủ định)',
    tags: 'ba quy luật,hạt nhân phép biện chứng',
  },
  {
    chapterCode: 'CH2',
    front: 'Con đường biện chứng của sự nhận thức chân lý (V.I.Lênin)',
    back: '“Từ trực quan sinh động đến tư duy trừu tượng, và từ tư duy trừu tượng đến thực tiễn — đó là con đường biện chứng của sự nhận thức chân lý, nhận thức thực tại khách quan.”\n• Nhận thức cảm tính: Cảm giác → Tri giác → Biểu tượng.\n• Nhận thức lý tính: Khái niệm → Phán đoán → Suy luận (Suy lý).\n• Thực tiễn: Cơ sở, động lực, mục đích của nhận thức và tiêu chuẩn kiểm tra chân lý.',
    hint: 'Trực quan sinh động → Tư duy trừu tượng → Thực tiễn',
    tags: 'nhận thức,thực tiễn,chân lý',
  },
  {
    chapterCode: 'CH3',
    front: 'Cấu trúc Hình thái kinh tế - xã hội & Quy luật cơ bản nhất',
    back: '• 3 yếu tố cấu thành: Lực lượng sản xuất (LLSX) + Quan hệ sản xuất (QHSX = Cơ sở hạ tầng) + Kiến trúc thượng tầng (KTTT).\n• Phương thức sản xuất = LLSX + QHSX.\n• Quy luật cơ bản, quyết định sự vận động xã hội: Quy luật QHSX phải phù hợp với trình độ phát triển của LLSX.',
    hint: 'LLSX + QHSX + KTTT',
    tags: 'hình thái KT-XH,LLSX,QHSX',
  },
  {
    chapterCode: 'CH3',
    front: 'Cơ sở hạ tầng (CSHT) và Kiến trúc thượng tầng (KTTT)',
    back: '• CSHT: Toàn bộ những quan hệ sản xuất hợp thành cơ cấu kinh tế của một xã hội (QHSX thống trị, tàn dư, mầm mống) — KHÔNG phải đường sá, cầu cống!\n• KTTT: Toàn bộ quan điểm tư tưởng (chính trị, pháp quyền, đạo đức, tôn giáo, nghệ thuật...) và các thiết chế tương ứng (Nhà nước, chính đảng, giáo hội...).\n• Thực chất: Quan hệ biện chứng giữa Kinh tế và Chính trị (CSHT quyết định KTTT; KTTT tác động trở lại CSHT, trong đó Nhà nước tác động trực tiếp và mạnh mẽ nhất).',
    hint: 'CSHT = tổng hợp các QHSX; KTTT = tư tưởng + thiết chế',
    tags: 'cơ sở hạ tầng,kiến trúc thượng tầng',
  },
  {
    chapterCode: 'CH3',
    front: 'Tồn tại xã hội và Tính độc lập tương đối của Ý thức xã hội',
    back: '• Tồn tại xã hội gồm 3 yếu tố: Phương thức sản xuất vật chất (quyết định nhất), Điều kiện tự nhiên - địa lý, Dân số & mật độ dân số.\n• 5 biểu hiện tính độc lập tương đối của Ý thức xã hội:\n1. Thường lạc hậu hơn tồn tại xã hội\n2. Có thể vượt trước tồn tại xã hội\n3. Có tính kế thừa trong phát triển\n4. Sự tác động qua lại giữa các hình thái ý thức xã hội\n5. Tác động trở lại tồn tại xã hội (quan trọng nhất).',
    hint: '5 biểu hiện độc lập tương đối của YTXH',
    tags: 'tồn tại xã hội,ý thức xã hội',
  },
  {
    chapterCode: 'CH3',
    front: 'Bản chất Con người & Vai trò Quần chúng nhân dân (C.Mác)',
    back: '• “Trong tính hiện thực của nó, bản chất con người là tổng hòa những mối quan hệ xã hội.” (Luận cương về Phoiơbắc).\n• Con người là thực thể thống nhất giữa mặt sinh vật và mặt xã hội; vừa là sản phẩm của lịch sử vừa là chủ thể sáng tạo lịch sử.\n• Quần chúng nhân dân là chủ thể sáng tạo chân chính, lực lượng quyết định sự phát triển lịch sử (hạt nhân là người lao động sản xuất ra của cải vật chất).',
    hint: 'Tổng hòa các mối quan hệ xã hội',
    tags: 'con người,quần chúng nhân dân',
  },
];

export function seedDatabase(): void {
  const db = getDb();
  runMigrations(db);

  // 0. Khôi phục toàn bộ tài khoản từ Bộ nhớ Máy chủ Chính (Master Vault) trước khi kiểm tra userCount
  hydrateUsersFromVaultOnStartup();

  // 1. Seed default Admin & Demo Student if users table is empty
  const userCount = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt;
  let adminId: number;

  if (userCount === 0) {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@triethocmaster.vn';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';
    const adminName = process.env.ADMIN_NAME || 'Quản Trị Viên';
    const adminHash = bcrypt.hashSync(adminPassword, 10);

    const resAdmin = db
      .prepare(
        `INSERT INTO users (email, password_hash, full_name, role, avatar_color, daily_goal)
         VALUES (?, ?, ?, 'admin', '#4f46e5', 30)`
      )
      .run(adminEmail, adminHash, adminName);
    adminId = Number(resAdmin.lastInsertRowid);

    const studentHash = bcrypt.hashSync('SinhVien@123', 10);
    db.prepare(
      `INSERT INTO users (email, password_hash, full_name, role, avatar_color, daily_goal)
       VALUES (?, ?, ?, 'student', '#0d9488', 20)`
    ).run('sinhvien@triethocmaster.vn', studentHash, 'Nguyễn Minh Anh (Sinh viên)');

    console.log(`✅ Đã tạo tài khoản mặc định: ${adminEmail} (Admin) và sinhvien@triethocmaster.vn (Student)`);
  } else {
    const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get() as
      | { id: number }
      | undefined;
    adminId = existingAdmin?.id ?? 1;
  }

  // 1b. Bảo đảm tài khoản Quản lý Người dùng riêng luôn tồn tại (mặc định: gianghaha123 / gianghaha123)
  const managerUsername = (process.env.MANAGER_USERNAME || 'gianghaha123').trim().toLowerCase();
  const managerPassword = process.env.MANAGER_PASSWORD || 'gianghaha123';
  const managerName = process.env.MANAGER_NAME || 'Quản lý Hệ thống (gianghaha123)';
  const managerExists = db.prepare('SELECT id FROM users WHERE email = ?').get(managerUsername);
  if (!managerExists) {
    const managerHash = bcrypt.hashSync(managerPassword, 10);
    db.prepare(
      `INSERT INTO users (email, password_hash, full_name, role, avatar_color, daily_goal)
       VALUES (?, ?, ?, 'admin', '#7c3aed', 30)`
    ).run(managerUsername, managerHash, managerName);
    console.log(`✅ Đã tạo tài khoản Quản lý người dùng: ${managerUsername} (Admin)`);
  }

  // Đồng bộ hai chiều danh sách tài khoản với file nhớ máy chủ chính
  syncAllAccountsWithVault();

  // 2. Seed Chapters & Topics
  const insertChapter = db.prepare(
    `INSERT OR IGNORE INTO chapters (code, title, description, sort_order) VALUES (?, ?, ?, ?)`
  );
  const getChapter = db.prepare('SELECT id FROM chapters WHERE code = ?');
  const insertTopic = db.prepare(
    `INSERT OR IGNORE INTO topics (chapter_id, name, description, sort_order) VALUES (?, ?, ?, ?)`
  );

  for (const ch of PHILOSOPHY_CURRICULUM) {
    insertChapter.run(ch.code, ch.title, ch.description, ch.sort_order);
    const chRow = getChapter.get(ch.code) as { id: number };
    ch.topics.forEach((t, idx) => {
      insertTopic.run(chRow.id, t.name, t.description, idx + 1);
    });
  }

  // 3. Seed Official Questions from user's uploaded PDFs (only if not yet imported)
  const officialCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM questions WHERE origin_type = 'official'").get() as { cnt: number }
  ).cnt;

  if (officialCount === 0) {
    const dataDir = path.resolve(__dirname, '../../data');
    const officialFiles: Array<{ file: string; label: string }> = [
      { file: 'official_scanned_part1.json', label: 'Bộ câu hỏi Triết học Mác - Lênin (Phần 1: Câu 1-100).pdf' },
      { file: 'official_scanned_part2.json', label: 'Bộ câu hỏi Triết học Mác - Lênin (Phần 1: Câu 101-174).pdf' },
      { file: 'official_scanned_part3.json', label: 'Bộ câu hỏi Triết học Mác - Lênin (Phần 2: Câu 175-302).pdf' },
      { file: 'official_pdf_141.json', label: 'Trắc nghiệm Triết học Mác - Lênin (141 câu có đáp án).pdf' },
      { file: 'official_pdf_868.json', label: '868 Câu hỏi Triết học Mác - Lênin (Bản gốc).pdf' },
    ];

    for (const item of officialFiles) {
      const fullPath = path.join(dataDir, item.file);
      if (fs.existsSync(fullPath)) {
        const buf = fs.readFileSync(fullPath);
        const drafts = parseJsonBuffer(buf, item.label);
        const summary = commitParsedDrafts(drafts, item.label, 'pdf', 'official', adminId);
        console.log(
          `📚 [${item.label}] Đã nhập: ${summary.imported_count} | Xác thực: ${summary.verified_count} | Trùng lặp: ${summary.duplicate_count} | Cần kiểm duyệt: ${summary.needs_verification_count}`
        );
      }
    }
  }

  // 4. Seed clearly separated Sample Question Bank (for testing)
  const sampleCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM questions WHERE origin_type = 'sample'").get() as { cnt: number }
  ).cnt;
  if (sampleCount === 0) {
    const buf = Buffer.from(JSON.stringify(SAMPLE_QUESTIONS), 'utf-8');
    const drafts = parseJsonBuffer(buf, 'Ngân hàng câu hỏi mẫu (Kiểm thử).json');
    const summary = commitParsedDrafts(drafts, 'Ngân hàng câu hỏi mẫu (Kiểm thử).json', 'json', 'sample', adminId);
    console.log(`🧪 [Ngân hàng mẫu tách biệt] Đã nhập ${summary.imported_count} câu hỏi mẫu.`);
  }

  // 5. Seed Core Concept Flashcards + Question-derived Flashcards
  const fcCount = (db.prepare('SELECT COUNT(*) as cnt FROM flashcards').get() as { cnt: number }).cnt;
  if (fcCount === 0) {
    const insertFc = db.prepare(
      `INSERT INTO flashcards (question_id, chapter_id, origin_type, front, back, hint, tags)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const chRows = db.prepare('SELECT id, code FROM chapters').all() as Array<{ id: number; code: string }>;
    const chMap = new Map(chRows.map((c) => [c.code, c.id]));

    for (const card of CORE_CONCEPT_FLASHCARDS) {
      insertFc.run(null, chMap.get(card.chapterCode) ?? null, 'concept', card.front, card.back, card.hint, card.tags);
    }

    // Also derive 60 high-value flashcards directly from verified official questions
    const verifiedQs = db
      .prepare(
        `SELECT id, chapter_id, content, options_json, correct_answer, source_number
         FROM questions
         WHERE origin_type = 'official' AND is_verified = 1 AND question_type = 'single_choice'
         ORDER BY id ASC LIMIT 60`
      )
      .all() as Array<{
      id: number;
      chapter_id: number | null;
      content: string;
      options_json: string;
      correct_answer: string;
      source_number: string;
    }>;

    for (const q of verifiedQs) {
      const opts = JSON.parse(q.options_json) as Array<{ key: string; text: string }>;
      const correctOpt = opts.find((o) => o.key === q.correct_answer);
      if (!correctOpt) continue;
      insertFc.run(
        q.id,
        q.chapter_id,
        'official',
        q.content,
        `Đáp án đúng (${correctOpt.key}): ${correctOpt.text}`,
        `Nguồn: ${q.source_number} — Ngân hàng câu hỏi chính thức`,
        'trắc nghiệm chính thức'
      );
    }
    console.log(`🃏 Đã khởi tạo ${CORE_CONCEPT_FLASHCARDS.length + verifiedQs.length} thẻ ghi nhớ (Flashcards).`);
  }

  // 6. Upgrade any old boilerplate or stale explanations in verified questions cleanly
  const staleRows = db
    .prepare(
      `SELECT q.id, q.content, q.options_json, q.correct_answer, q.source_file, q.explanation, t.name as topic_name
       FROM questions q LEFT JOIN topics t ON q.topic_id = t.id
       WHERE q.is_verified = 1 AND q.correct_answer IS NOT NULL
         AND (q.explanation = '' OR q.explanation LIKE 'Theo đáp án chuẩn%')`
    )
    .all() as Array<{
    id: number;
    content: string;
    options_json: string;
    correct_answer: string;
    source_file: string;
    explanation: string;
    topic_name: string | null;
  }>;

  if (staleRows.length > 0) {
    const updExp = db.prepare('UPDATE questions SET explanation = ?, options_json = ?, content = ?, content_hash = ? WHERE id = ?');
    for (const r of staleRows) {
      let opts = JSON.parse(r.options_json || '[]') as Array<{ key: string; text: string }>;
      let content = r.content;
      if (opts.length >= 2 && opts[0].key === 'A' && opts[1].key === 'A') {
        const tail = opts.shift()!.text;
        content = `${content} ${tail}`.replace(/\s+/g, ' ').trim();
      }
      const richExp = buildReferenceExplanation(
        content,
        opts,
        r.correct_answer,
        r.topic_name || 'Triết học Mác - Lênin',
        r.source_file
      );
      const hash = computeQuestionHash(content, opts);
      updExp.run(richExp, JSON.stringify(opts), content, hash, r.id);
    }
    console.log(`📝 Đã cập nhật giải thích chuẩn Giáo trình cho ${staleRows.length} câu hỏi đã xác minh.`);
  }
}

if (process.argv[1] && process.argv[1].includes('seed')) {
  seedDatabase();
}
