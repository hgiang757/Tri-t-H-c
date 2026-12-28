/**
 * Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, NXB Chính trị quốc gia Sự thật, 2021)
 * Complete Knowledge Base, Curated Per-Question Explanations & Option-by-Option Contrastive Engine.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface KnowledgeUnit {
  id: string;
  chapter: 'CH1' | 'CH2' | 'CH3';
  title: string;
  reference: string;
  keywords: string[];
  core_points: string[];
  exam_tip: string;
}

export interface OptionAnalysisItem {
  key: string;
  text: string;
  is_correct: boolean;
  is_selected: boolean;
  analysis: string;
}

export interface ExplanationDetail {
  verdict_summary: string;
  user_choice_analysis: string;
  option_analyses: OptionAnalysisItem[];
  concept_title: string;
  textbook_reference: string;
  textbook_points: string[];
  exam_tip: string;
  source_citation: string;
}

interface CuratedEntry {
  match: string;
  unit_id?: string;
  why_correct: string;
  option_keywords?: Record<string, string>;
  exam_tip?: string;
}

let cachedCuratedEntries: Array<CuratedEntry & { regex: RegExp }> | null = null;

function getCuratedEntries(): Array<CuratedEntry & { regex: RegExp }> {
  if (cachedCuratedEntries) return cachedCuratedEntries;
  const candidatePaths = [
    path.resolve(__dirname, '../../data/curated_explanations.json'),
    path.resolve(process.cwd(), 'data/curated_explanations.json'),
    path.resolve(process.cwd(), 'server/data/curated_explanations.json'),
  ];
  for (const p of candidatePaths) {
    if (fs.existsSync(p)) {
      try {
        const raw = JSON.parse(fs.readFileSync(p, 'utf-8')) as CuratedEntry[];
        cachedCuratedEntries = raw.map((item) => ({
          ...item,
          regex: new RegExp(item.match, 'i'),
        }));
        return cachedCuratedEntries;
      } catch {
        // ignore parse failure and continue searching
      }
    }
  }
  cachedCuratedEntries = [];
  return cachedCuratedEntries;
}

export const TEXTBOOK_KNOWLEDGE_UNITS: KnowledgeUnit[] = [
  // ======================== CHƯƠNG 1 ========================
  {
    id: 'ch1_nguon_goc_khai_niem',
    chapter: 'CH1',
    title: 'Nguồn gốc & Khái niệm Triết học',
    reference: 'Chương 1, Mục I.1.1 & I.1.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nguồn gốc của triết học', 'nguồn gốc của sự ra đời triết học', 'nguồn gốc nhận thức',
      'nguồn gốc xã hội của triết học', 'triết học ra đời', 'triết học là gì', 'philosophia',
      'yêu mến sự thông thái', 'thế kỷ viii', 'chiếm hữu nô lệ', 'lao động trí óc',
      'trừu tượng hóa', 'khái quát hóa', 'hệ thống tri thức lý luận chung nhất', 'quan niệm đầy đủ, đúng đắn về triết học',
    ],
    core_points: [
      'Triết học ra đời vào khoảng thế kỷ VIII – VI TCN ở cả phương Đông (Ấn Độ, Trung Quốc) và phương Tây (Hy Lạp cổ đại).',
      'Nguồn gốc nhận thức: Tư duy con người đạt đến trình độ trừu tượng hóa, khái quát hóa cao để hệ thống hóa tri thức rời rạc thành lý luận chung.',
      'Nguồn gốc xã hội: Chế độ chiếm hữu nô lệ ra đời, xã hội phân chia giai cấp và tách biệt giữa lao động trí óc với lao động chân tay.',
      'Triết học là hệ thống quan điểm lý luận chung nhất về thế giới và vị trí con người trong thế giới; đóng vai trò hạt nhân lý luận của thế giới quan.',
    ],
    exam_tip: 'Phân biệt rõ: Nguồn gốc nhận thức gắn với năng lực "tư duy trừu tượng, khái quát hóa"; Nguồn gốc xã hội gắn với "phân chia giai cấp và lao động trí óc tách khỏi lao động chân tay".',
  },
  {
    id: 'ch1_doi_tuong_the_gioi_quan',
    chapter: 'CH1',
    title: 'Đối tượng Triết học & Hạt nhân lý luận của Thế giới quan',
    reference: 'Chương 1, Mục I.1.3 & I.1.4 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'đối tượng của triết học', 'đối tượng nghiên cứu của triết học', 'khoa học của mọi khoa học',
      'thế giới quan', 'hạt nhân lý luận', 'thế giới quan huyền thoại', 'thế giới quan tôn giáo',
      'thế giới quan triết học', 'phương pháp luận', 'chức năng của triết học', 'hình thành thế giới quan',
    ],
    core_points: [
      'Triết học Mác - Lênin chấm dứt quan niệm coi triết học là "khoa học của mọi khoa học", xác định đối tượng là giải quyết mối quan hệ giữa vật chất - ý thức trên lập trường duy vật biện chứng và nghiên cứu những quy luật chung nhất của tự nhiên, xã hội và tư duy.',
      'Thế giới quan là toàn bộ quan niệm của con người về thế giới, bản thân, cuộc sống và vị trí con người; phát triển qua 3 hình thức: Huyền thoại (thần thoại) → Tôn giáo → Triết học.',
      'Tri thức là cơ sở trực tiếp hình thành thế giới quan (khi chuyển thành niềm tin và lý tưởng); Triết học là "hạt nhân lý luận của thế giới quan".',
      'Triết học Mác - Lênin là sự thống nhất hữu cơ giữa thế giới quan duy vật và phương pháp luận biện chứng.',
    ],
    exam_tip: 'Nhớ cụm từ kinh điển: Triết học Mác - Lênin nghiên cứu "những quy luật chung nhất" của tự nhiên, xã hội và tư duy; cơ sở trực tiếp của thế giới quan là Tri thức.',
  },
  {
    id: 'ch1_van_de_co_ban',
    chapter: 'CH1',
    title: 'Vấn đề cơ bản của Triết học (2 mặt)',
    reference: 'Chương 1, Mục I.2.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'vấn đề cơ bản của triết học', 'mặt thứ nhất', 'mặt thứ hai', 'bản thể luận', 'nhận thức luận',
      'tư duy và tồn tại', 'vật chất và ý thức, cái nào có trước', 'con người có khả năng nhận thức',
      'lút-vích phoi-ơ-bắc và sự cáo chung', 'tiêu chuẩn để xác định lập trường thế giới quan',
    ],
    core_points: [
      'Theo Ph. Ăngghen: "Vấn đề cơ bản lớn của mọi triết học, đặc biệt là của triết học hiện đại, là vấn đề quan hệ giữa tư duy với tồn tại" (tức giữa ý thức và vật chất).',
      'Mặt thứ nhất (Bản thể luận): Giữa ý thức và vật chất cái nào có trước, cái nào có sau, cái nào quyết định cái nào? → Chia các trường phái thành Chủ nghĩa duy vật và Chủ nghĩa duy tâm (tiêu chuẩn phân định lập trường triết học).',
      'Mặt thứ hai (Nhận thức luận): Con người có khả năng nhận thức được thế giới hay không? → Chia thành Thuyết khả tri (có thể biết) và Thuyết bất khả tri (không thể biết).',
    ],
    exam_tip: 'Mặt thứ nhất trả lời "cái nào có trước / quyết định" (Duy vật vs Duy tâm). Mặt thứ hai trả lời "có nhận thức được không" (Khả tri vs Bất khả tri).',
  },
  {
    id: 'ch1_cndv',
    chapter: 'CH1',
    title: 'Chủ nghĩa Duy vật và 3 hình thức lịch sử',
    reference: 'Chương 1, Mục I.2.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'hình thức cơ bản của chủ nghĩa duy vật', 'duy vật chất phác', 'duy vật mộc mạc',
      'duy vật siêu hình', 'duy vật cận đại', 'hạn chế lớn nhất của chủ nghĩa duy vật cận đại',
      'đồng nhất vật chất với một hoặc một số sự vật cụ thể', 'chủ nghĩa duy vật chất phác',
      'vật chất có trước, ý thức có sau, vật chất quyết định ý thức',
    ],
    core_points: [
      'Chủ nghĩa duy vật khẳng định vật chất (giới tự nhiên) có trước, ý thức có sau, vật chất quyết định ý thức.',
      'Có 3 hình thức cơ bản trong lịch sử: (1) Chủ nghĩa duy vật chất phác cổ đại (đúng về nguyên lý xuất phát từ thế giới tự nhiên nhưng trực quan, đồng nhất vật chất với nước, lửa, nguyên tử...); (2) Chủ nghĩa duy vật siêu hình thế kỷ XVII–XVIII (thúc đẩy bởi cơ học cổ điển nên nhìn thế giới như cỗ máy, cô lập, bất biến — hạn chế lớn nhất là tính chất siêu hình); (3) Chủ nghĩa duy vật biện chứng do C.Mác & Ph.Ăngghen sáng lập, V.I.Lênin phát triển.',
      'Chủ nghĩa duy vật biện chứng là hình thức phát triển cao nhất của chủ nghĩa duy vật.',
    ],
    exam_tip: '3 hình thức CNDV: Chất phác (Cổ đại) → Siêu hình (Cận đại TK XVII–XVIII) → Biện chứng (Mác - Lênin). Hạn chế lớn nhất của CNDV cận đại là tính siêu hình, máy móc.',
  },
  {
    id: 'ch1_cndt_nhi_nguyen',
    chapter: 'CH1',
    title: 'Chủ nghĩa Duy tâm (Chủ quan & Khách quan) và Nhị nguyên luận',
    reference: 'Chương 1, Mục I.2.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'chủ nghĩa duy tâm', 'duy tâm chủ quan', 'duy tâm khách quan', 'nhị nguyên', 'nhất nguyên',
      'ý niệm tuyệt đối', 'tinh thần thế giới', 'phức hợp những cảm giác', 'tồn tại là được tri giác',
      'tồn tại nghĩa là được cảm biết', 'ý thức có trước, vật chất có sau', 'vật chất và ý thức tồn tại độc lập',
      'nhận thức là sự tha hóa của ý niệm', 'sáng tạo thuần túy chủ quan',
    ],
    core_points: [
      'Chủ nghĩa duy tâm khẳng định ý thức/tinh thần có trước và quyết định vật chất. Gồm 2 hình thức cơ bản: Duy tâm chủ quan và Duy tâm khách quan.',
      'Duy tâm chủ quan (G. Béccơli, Đ. Hium): Thừa nhận tính thứ nhất của ý thức/cảm giác cá nhân con người ("tồn tại là được cảm biết", sự vật là "phức hợp những cảm giác").',
      'Duy tâm khách quan (Platôn, Hêghen): Thừa nhận tính thứ nhất của một thực thể tinh thần khách quan tồn tại độc lập bên ngoài con người ("Ý niệm tuyệt đối", "Thế giới ý niệm", "Đạo").',
      'Nhị nguyên luận (R. Đêcáctơ): Cho rằng vật chất và ý thức tồn tại song song độc lập, không nằm trong quan hệ sản sinh hay quyết định nhau (xét đến cùng thường trượt về duy tâm).',
    ],
    exam_tip: '"Cảm giác cá nhân / phức hợp cảm giác" → Duy tâm chủ quan. "Ý niệm tuyệt đối / tinh thần vũ trụ" → Duy tâm khách quan. "Song song độc lập" → Nhị nguyên.',
  },
  {
    id: 'ch1_kha_tri_bat_kha_tri',
    chapter: 'CH1',
    title: 'Thuyết Khả tri, Bất khả tri và Hoài nghi luận',
    reference: 'Chương 1, Mục I.2.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'khả tri', 'bất khả tri', 'hoài nghi luận', 'không thể nhận thức được bản chất',
      'vật tự nó', 'đ. hium', 'hium', 'có khả năng nhận thức được thế giới',
    ],
    core_points: [
      'Thuyết khả tri (Gnosticism): Khẳng định con người về nguyên tắc có thể nhận thức được bản chất của sự vật, hiện tượng (đa số các nhà duy vật và cả nhà duy tâm biện chứng như Hêghen).',
      'Thuyết bất khả tri (Agnosticism): Phủ nhận khả năng nhận thức bản chất thế giới của con người, cho rằng con người chỉ nhận biết hiện tượng bề ngoài chứ không thể hiểu bản chất ("vật tự nó" ở Cantơ hay thuyết hoài nghi cực đoan ở Đ. Hium).',
      'Triết học Mác - Lênin đứng trên lập trường khả tri luận duy vật biện chứng, lấy thực tiễn làm cơ sở bác bỏ thuyết bất khả tri.',
    ],
    exam_tip: 'Thuyết bất khả tri = Khẳng định con người KHÔNG thể nhận thức được bản chất thế giới (tiêu biểu: Đ. Hium và I. Cantơ).',
  },
  {
    id: 'ch1_bien_chung_sieu_hinh',
    chapter: 'CH1',
    title: 'Phương pháp Biện chứng vs Siêu hình & 3 hình thức Phép biện chứng',
    reference: 'Chương 1, Mục I.3.1 & I.3.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'phương pháp siêu hình', 'phương pháp biện chứng', 'hình thức cơ bản của phép biện chứng',
      'biện chứng tự phát', 'biện chứng duy tâm', 'biện chứng đã trải qua mấy hình thức',
      'hoặc là…hoặc là', 'vừa là.. vừa là', 'phép biện chứng đã thể hiện qua',
    ],
    core_points: [
      'Phương pháp siêu hình: Xem xét sự vật ở trạng thái cô lập, tách rời, tĩnh tại, cứng nhắc ("hoặc là… hoặc là…"); nếu có biến đổi chỉ là tăng giảm thuần túy về lượng do nguyên nhân bên ngoài.',
      'Phương pháp biện chứng: Xem xét sự vật trong các mối liên hệ ràng buộc qua lại, trong sự vận động phát sinh, phát triển và tiêu vong ("vừa là… vừa là…") do mâu thuẫn bên trong.',
      'Theo Ph.Ăngghen, phép biện chứng đã trải qua 3 hình thức cơ bản trong lịch sử: (1) Phép biện chứng tự phát thời cổ đại; (2) Phép biện chứng duy tâm cổ điển Đức (đỉnh cao Hêghen); (3) Phép biện chứng duy vật (Mác - Lênin).',
    ],
    exam_tip: 'Siêu hình = "cô lập, đứng im, chỉ thấy tồn tại không thấy sinh thành". Biện chứng = "liên hệ, vận động, vừa là nó vừa không phải là nó".',
  },
  {
    id: 'ch1_an_do_co_dai',
    chapter: 'CH1',
    title: 'Triết học Ấn Độ cổ đại (Vêđa, Phật giáo, Samkhya, Lokayata)',
    reference: 'Chương 1 — Khái lược lịch sử Triết học Phương Đông cổ đại',
    keywords: [
      'ấn độ', 'aán độ', 'vêđa', 'vêda', 'phật giáo', 'đạo phật', 'bể khổ', 'tứ đế',
      'bát chính đạo', 'khổ đế', 'tập đế', 'diệt đế', 'đạo đế', 'sàmkhya', 'samkhya',
      'vêdànta', 'vedanta', 'lokàyata', 'lokayata', 'jaina', 'brahman', 'atman', 'sattva', 'rajas', 'tamas',
    ],
    core_points: [
      'Triết học Ấn Độ cổ đại chia 2 hệ thống: Chính thống (thừa nhận kinh Vêđa gồm 6 phái: Sàmkhya, Vêdànta, Mimànsà, Yoga, Nyaya, Vai’sêsika) và Không chính thống (phủ nhận Vêđa gồm 3 phái: Lokàyata, Đạo Jaina, Đạo Phật).',
      'Lokayata (Charvaka) là trường phái duy vật vô thần triệt để nhất, coi thế giới tạo từ 4 yếu tố vật chất (đất, nước, lửa, khí). Sàmkhya giải thích vật chất thống nhất của 3 đức tính: Sattva, Rajas, Tamas. Vêdànta theo duy tâm khách quan đồng nhất Brahman với Atman.',
      'Phật giáo coi cuộc đời là "bể khổ" với nhân sinh quan cốt lõi là Tứ diệu đế (Khổ – Tập – Diệt – Đạo) và con đường tu tập Bát chính đạo (Chính kiến… đến Chính định).',
    ],
    exam_tip: 'Ấn Độ cổ đại: Không chính thống (3 phái: Phật, Jaina, Lokayata); Chính thống (6 phái); Sattva-Rajas-Tamas = Sàmkhya; Brahman-Atman = Vêdànta.',
  },
  {
    id: 'ch1_trung_hoa_co_dai',
    chapter: 'CH1',
    title: 'Triết học Trung Hoa cổ đại (Nho, Đạo, Mặc, Pháp gia)',
    reference: 'Chương 1 — Khái lược lịch sử Triết học Phương Đông cổ đại',
    keywords: [
      'trung quốc cổ đại', 'trung hoa', 'khổng tử', 'mạnh tử', 'tuân tử', 'cao tử', 'dương hùng',
      'lão tử', 'hàn phi tử', 'mặc tử', 'tính bản thiện', 'bản tính con người là thiện',
      'bản tính con người là ác', 'không thiện cũng không ác', 'thiện, ác lẫn lộn', 'dân vi quý',
      'dĩ dân vi bản', 'lưới trời', 'kiêm ái', 'dân số và của cải', 'không có ý chí tối cao',
    ],
    core_points: [
      'Thuyết Tính người thời Tiên Tần – Hán: Mạnh Tử ("bản tính vốn thiện", tư tưởng trọng dân "dân vi quý / dĩ dân vi bản"); Tuân Tử ("bản tính vốn ác", cần lễ pháp giáo dục); Cao Tử ("vốn không thiện cũng không ác"); Dương Hùng ("thiện ác lẫn lộn").',
      'Đạo gia (Lão Tử): Đề xướng phạm trù "Đạo", tư tưởng biện chứng tự phát ("lưới trời lồng lộng, thưa mà khó lọt", "vô vi" thuận quy luật tự nhiên).',
      'Mặc gia (Mặc Tử): Chủ trương "Kiêm ái" (yêu thương không phân biệt thân sơ), bác bỏ thiên mệnh vì giàu nghèo/thành bại là do hành vi con người.',
      'Pháp gia (Hàn Phi Tử): Chủ trương Pháp trị (Pháp - Thế - Thuật), phủ nhận ý chí tối cao, cho rằng dân số và của cải quyết định sự biến đổi lịch sử.',
    ],
    exam_tip: 'Thiện = Mạnh Tử; Ác = Tuân Tử; Không thiện không ác = Cao Tử; Lẫn lộn = Dương Hùng; Kiêm ái = Mặc Tử; Pháp-Thế-Thuật & dân số/của cải = Hàn Phi Tử.',
  },
  {
    id: 'ch1_hy_lap_co_dai',
    chapter: 'CH1',
    title: 'Triết học Hy Lạp cổ đại (Talét, Hêraclít, Đêmôcrít, Platôn, Arixtốt)',
    reference: 'Chương 1 — Khái lược lịch sử Triết học Phương Tây cổ đại',
    keywords: [
      'hy lạp', 'talét', 'hêraclít', 'hêracơlít', 'đêmôcrít', 'platôn', 'arixtốt',
      'tắm hai lần trên cùng một dòng sông', 'ngọn lửa vĩnh viễn', 'thủy tổ của phép biện chứng',
      'thuyết nguyên tử', 'thế giới ý niệm', 'cư trú của linh hồn là trái tim',
    ],
    core_points: [
      'Chủ nghĩa duy vật chất phác Hy Lạp: Talét lấy Nước làm bản nguyên; Anaximen lấy Không khí; Hêraclít (Hêracơlít) lấy Lửa ("ngọn lửa vĩnh viễn") và là thủy tổ phép biện chứng ("Không thể tắm hai lần trên cùng một dòng sông").',
      'Đêmôcrít sáng lập Thuyết Nguyên tử — thành tựu lớn nhất về vật chất thời cổ đại, giải thích cả linh hồn bằng các nguyên tử vận động sinh nhiệt cư trú ở trái tim.',
      'Platôn đại diện cho đường lối duy tâm khách quan ("Thế giới ý niệm" có trước và sinh ra thế giới sự vật cảm biết).',
    ],
    exam_tip: 'Hy Lạp cổ đại: Hêraclít = Lửa & dòng sông (Biện chứng); Đêmôcrít = Nguyên tử (Duy vật); Platôn = Thế giới ý niệm (Duy tâm khách quan).',
  },
  {
    id: 'ch1_trung_co_can_dai',
    chapter: 'CH1',
    title: 'Triết học Phục hưng & Tây Âu Cận đại (TK XVI–XVIII)',
    reference: 'Chương 1 — Khái lược lịch sử Triết học Phục hưng & Cận đại Tây Âu',
    keywords: [
      'côpécních', 'mặt trời là trung tâm', 'ptôlêmê', 'bêcơn', 'quy nạp khoa học',
      'đêcáctơ', 'tôi tư duy, vậy tôi tồn tại', 'gió xoáy', 'bécơli', 'béccơli',
      'điđrô', 'bách khoa toàn thư pháp', 'lốccơ', 'hốpxơ', 'xpinôda',
    ],
    core_points: [
      'Thời Phục hưng: N. Côpécních đề xướng thuyết Nhật tâm (Mặt Trời là trung tâm) lật đổ thuyết Địa tâm của Ptôlêmê, giải phóng khoa học tự nhiên khỏi thần học.',
      'Thế kỷ XVII: Phranxi Bêcơn (Anh) đề xuất phương pháp quy nạp khoa học thực nghiệm; Rơnê Đêcáctơ (Pháp) theo nhị nguyên luận với câu nói "Tôi tư duy, vậy tôi tồn tại" và thuyết vũ trụ "Gió xoáy".',
      'Thế kỷ XVIII: G. Bécơli đại diện duy tâm chủ quan ("Tồn tại nghĩa là được cảm biết"); Đ. Điđrô tổng biên tập bộ "Bách khoa toàn thư Pháp thế kỷ XVIII" thuộc phái Khai sáng duy vật.',
    ],
    exam_tip: 'Côpécních = Nhật tâm; Bêcơn = Quy nạp khoa học; Đêcáctơ = "Tôi tư duy vậy tôi tồn tại" & Gió xoáy; Bécơli = "Tồn tại là được cảm biết"; Điđrô = Bách khoa toàn thư Pháp.',
  },
  {
    id: 'ch1_co_dien_duc',
    chapter: 'CH1',
    title: 'Triết học Cổ điển Đức (Cantơ, Hêghen, Phoiơbắc)',
    reference: 'Chương 1, Mục II.1.1 — Nguồn gốc lý luận trực tiếp của Triết học Mác',
    keywords: [
      'cổ điển đức', 'cantơ', 'hãy cho tôi vật chất', 'hêghen', 'hê-ghen', 'phoiơbắc',
      'phơ-bách', 'bản tính con người là tình yêu', 'không biết yêu', 'kết quả kế thừa trực tiếp',
      'thế giới quan duy vật của phoiơbắc', 'phép biện chứng của hêghen',
    ],
    core_points: [
      'I. Cantơ (người mở đầu): Thời tiền phê phán nổi tiếng với giả thuyết tinh vân về nguồn gốc tự nhiên của vũ trụ ("Hãy cho tôi vật chất..."), về sau rơi vào nhị nguyên và bất khả tri ("vật tự nó").',
      'G.W.Ph. Hêghen (đỉnh cao duy tâm): Xây dựng hệ thống phép biện chứng đồ sộ nhất trước Mác nhưng đặt trên nền duy tâm khách quan ("Ý niệm tuyệt đối").',
      'L. Phoiơbắc: Phục hồi chủ nghĩa duy vật, phê phán tôn giáo nhưng mang tính duy vật nhân bản, siêu hình, giải thích xã hội bằng "tình yêu".',
      'C.Mác và Ph.Ăngghen kế thừa trực tiếp: Thế giới quan duy vật của Phoiơbắc + Phép biện chứng của Hêghen.',
    ],
    exam_tip: 'Kế thừa trực tiếp từ Triết học cổ điển Đức = Duy vật của Phoiơbắc (bỏ siêu hình) + Phép biện chứng của Hêghen (bỏ vỏ duy tâm).',
  },
  {
    id: 'ch1_ra_doi_mac_lenin',
    chapter: 'CH1',
    title: 'Điều kiện ra đời, Bước ngoặt cách mạng & 3 Bộ phận Chủ nghĩa Mác - Lênin',
    reference: 'Chương 1, Mục II.1.1 – II.1.4 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'triết học mác ra đời', 'chủ nghĩa mác ra đời', 'tất yếu khách quan', 'tiền đề',
      'ba phát minh', 'học thuyết tế bào', 'bước ngoặt cách mạng', 'biểu hiện vĩ đại nhất',
      '3 bộ phận cấu thành', 'những năm 40', 'giữa thế kỷ xix', 'duy vật lịch sử làm thay đổi',
      'bộ phận cấu thành',
    ],
    core_points: [
      'Chủ nghĩa Mác nói chung và Triết học Mác ra đời vào những năm 40 (giữa) thế kỷ XIX như một tất yếu khách quan do hội tụ đủ 3 nhóm tiền đề: Điều kiện KT-XH (CNTB và giai cấp công nhân trưởng thành), Tiền đề KHTN (3 phát minh: Tế bào chứng minh thống nhất động-thực vật, Bảo toàn năng lượng, Tiến hóa Đácuyn), Tiền đề lý luận (Triết học cổ điển Đức, KTCT Anh, CNXH không tưởng Pháp).',
      'Bước ngoặt cách mạng vĩ đại nhất: Sáng tạo ra Chủ nghĩa duy vật lịch sử — lần đầu tiên giải thích lịch sử xã hội một cách khoa học, duy vật triệt để.',
      'Chủ nghĩa Mác - Lênin gồm 3 bộ phận cấu thành hữu cơ: Triết học Mác - Lênin, Kinh tế chính trị Mác - Lênin, và Chủ nghĩa xã hội khoa học.',
    ],
    exam_tip: 'Mốc ra đời = Giữa TK XIX (những năm 40). 3 tiền đề + 3 bộ phận cấu thành. Biểu hiện vĩ đại nhất của bước ngoặt cách mạng = Sáng tạo ra Chủ nghĩa duy vật lịch sử.',
  },

  // ======================== CHƯƠNG 2 ========================
  {
    id: 'ch2_dinh_nghia_vat_chat',
    chapter: 'CH2',
    title: 'Định nghĩa Vật chất của V.I. Lênin & Khủng hoảng Vật lý',
    reference: 'Chương 2, Mục I.1.2 & I.1.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'định nghĩa vật chất', 'định nghĩa về vật chất', 'thực tại khách quan', 'khủng hoảng trong vật lý học',
      'nguyên tử', 'đồng nhất vật chất với những dạng tồn tại cụ thể', 'tồn tại khách quan',
      'đối lập vật chất với ý thức', 'cái bàn vật chất', 'tồn tại cảm tính và tồn tại không cảm tính',
      'sai lầm chung của các nhà triết học duy vật trước c.mác', 'thuộc tính cơ bản, phổ biến nhất của mọi dạng vật chất',
    ],
    core_points: [
      'Khủng hoảng vật lý cuối XIX – đầu XX (tia X, phóng xạ, điện tử) thực chất là mâu thuẫn giữa quan niệm siêu hình đồng nhất vật chất với nguyên tử/vật thể cụ thể với các thành tựu KHTN mới.',
      'Định nghĩa của V.I. Lênin (1909): Vật chất là phạm trù triết học dùng để chỉ **thực tại khách quan** được đem lại cho con người trong cảm giác, được cảm giác chép lại, chụp lại, phản ánh và tồn tại không lệ thuộc vào cảm giác.',
      'Phương pháp định nghĩa: Đối lập vật chất với ý thức (không quy về một dạng vật thể cụ thể). Vì vậy nói "cái bàn vật chất" là sai; vật chất bao gồm cả tồn tại cảm tính (nhìn/sờ được) lẫn tồn tại không cảm tính (trường, bức xạ...).',
      'Thuộc tính cơ bản nhất, phổ biến nhất để nhận diện mọi dạng vật chất là **tồn tại khách quan** (độc lập với ý thức con người).',
    ],
    exam_tip: 'Lênin định nghĩa vật chất bằng cách ĐỐI LẬP với ý thức; thuộc tính chung nhất là THỰC TẠI KHÁCH QUAN (tồn tại khách quan).',
  },
  {
    id: 'ch2_van_dong_khong_gian_thoi_gian',
    chapter: 'CH2',
    title: 'Vận động (5 hình thức), Đứng im, Không gian & Thời gian',
    reference: 'Chương 2, Mục I.1.4 & I.1.5 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'vận động là', 'hình thức vận động', '5 hình thức', 'phân tử, điện tử', 'đứng im', 'đứng yên',
      'không gian', 'thời gian', 'quảng tính', 'độ dài diễn biến', 'thế giới thống nhất ở',
      'tính thống nhất vật chất của thế giới', 'phương thức tồn tại của vật chất',
      'mọi sự biến đổi nói chung', 'mọi sự thay đổi nói chung',
    ],
    core_points: [
      'Vận động là **phương thức tồn tại** và thuộc tính cố hữu của vật chất, bao gồm **mọi sự biến đổi / thay đổi nói chung** (không chỉ di chuyển vị trí cơ học).',
      'Ph.Ăngghen chia 5 hình thức vận động từ thấp đến cao: Cơ học → Vật lý (phân tử, điện tử, hạt cơ bản...) → Hóa học → Sinh học → Xã hội (hình thức cao nhất, bao hàm cả 4 hình thức thấp hơn).',
      'Đứng im là trường hợp đặc biệt của vận động (vận động trong trạng thái cân bằng, tương đối, tạm thời — KHÔNG phải tách khỏi mọi mối quan hệ hay ngừng vận động tuyệt đối).',
      'Không gian (xét về mặt quảng tính, 3 chiều) và Thời gian (xét về độ dài diễn biến, kế tiếp, 1 chiều) là **hình thức tồn tại** khách quan của vật chất vận động. Thế giới thống nhất ở **tính vật chất** của nó.',
    ],
    exam_tip: 'Vận động = Mọi sự biến đổi nói chung (Tuyệt đối); Đứng im = Cân bằng tạm thời (Tương đối); Điện tử/hạt = Vật lý; Xã hội bao hàm cả 4 hình thức thấp.',
  },
  {
    id: 'ch2_y_thuc_nguon_goc_ban_chat',
    chapter: 'CH2',
    title: 'Nguồn gốc, Bản chất & Kết cấu của Ý thức',
    reference: 'Chương 2, Mục I.2.1 – I.2.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nguồn gốc tự nhiên của ý thức', 'nguồn gốc xã hội của ý thức', 'nguồn gốc của ý thức',
      'bản chất của ý thức', 'hình ảnh chủ quan', 'kết cấu của ý thức', 'hạt nhân và là phương thức tồn tại của ý thức',
      'yếu tố cơ bản nhất, quan trọng nhất của ý thức', 'chi phối các yếu tố khác', 'khi ta chết',
      'vật chất hoá', 'bộ não người và thế giới khách quan', 'lao động và ngôn ngữ',
    ],
    core_points: [
      'Nguồn gốc tự nhiên (điều kiện cần): Bộ óc người (tổ chức vật chất tinh vi nhất) + Thế giới khách quan tác động lên bộ óc tạo ra sự phản ánh.',
      'Nguồn gốc xã hội (điều kiện đủ, quyết định trực tiếp): **Lao động** (quyết định sự hình thành bộ óc và ý thức) + **Ngôn ngữ** ("vỏ vật chất của tư duy"). Thần linh không phải nguồn gốc ý thức.',
      'Bản chất của ý thức: Là **hình ảnh chủ quan của thế giới khách quan**, là sự phản ánh **tự giác, năng động, sáng tạo** thế giới khách quan vào bộ não người.',
      'Trong kết cấu ý thức (tri thức, tình cảm, niềm tin, ý chí...), **Tri thức** là yếu tố cơ bản, cốt lõi, giữ vai trò hạt nhân chi phối các yếu tố khác. Khi con người chết, ý thức cá nhân mất đi nhưng một phần được "vật chất hóa" qua ngôn ngữ, văn bản, tác phẩm.',
    ],
    exam_tip: 'Tự nhiên = Bộ não + Thế giới khách quan. Xã hội = Lao động + Ngôn ngữ. Yếu tố hạt nhân/quan trọng nhất của ý thức = TRI THỨC.',
  },
  {
    id: 'ch2_quan_he_vc_yt',
    chapter: 'CH2',
    title: 'Mối quan hệ biện chứng Vật chất – Ý thức & Nguyên tắc Khách quan',
    reference: 'Chương 2, Mục I.3.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'mối quan hệ giữa vật chất và ý thức', 'mối quan hệ biện chứng giữa vật chất và ý thức',
      'tác động trở lại của ý thức đối với vật chất', 'phát huy tính năng động sáng tạo của ý thức',
      'phát huy tính năng động chủ quan', 'bệnh chủ quan duy ý chí', 'đối lập giữa vật chất và ý thức',
      'quán triệt nguyên tắc khách quan',
    ],
    core_points: [
      'Vật chất có trước, quyết định nguồn gốc, nội dung, bản chất và sự biến đổi của ý thức.',
      'Ý thức có tính độc lập tương đối và **tác động trở lại vật chất thông qua hoạt động thực tiễn của con người** (theo hướng tích cực nếu phản ánh đúng, tiêu cực nếu phản ánh sai).',
      'Sự đối lập tuyệt đối giữa vật chất và ý thức chỉ đặt ra trong giới hạn vấn đề cơ bản (bản thể luận: cái nào có trước), ngoài giới hạn đó sự đối lập chỉ là tương đối vì ý thức là sản phẩm của vật chất phát triển cao và có thể vật chất hóa qua thực tiễn.',
      'Nguyên tắc phương pháp luận: Tôn trọng tính khách quan kết hợp phát huy tính năng động chủ quan; tránh **bệnh chủ quan duy ý chí** (tuyệt đối hóa ý thức, bất chấp quy luật khách quan) và bệnh bảo thủ thụ động.',
    ],
    exam_tip: 'Chú ý hai vế: (1) Ý thức tác động vật chất PHẢI thông qua hoạt động thực tiễn; (2) Tuyệt đối hóa ý thức → Bệnh chủ quan duy ý chí.',
  },
  {
    id: 'ch2_nguyen_ly_mlhpb',
    chapter: 'CH2',
    title: 'Nguyên lý về Mối liên hệ phổ biến & Quan điểm Toàn diện',
    reference: 'Chương 2, Mục II.2.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'mối liên hệ phổ biến', 'mối liên hệ', 'cơ sở của mối liên hệ phổ biến', 'quan điểm toàn diện',
      'lịch sử - cụ thể', 'lịch sử cụ thể', 'rút dây động rừng', 'thuật ngụy biện',
      'chiết trung', 'tồn tại biệt lập', 'tính đa dạng, phong phú', 'nguyên lý cơ bản của phép biện chứng',
      'biện chứng gọi là',
    ],
    core_points: [
      'Mối liên hệ là phạm trù chỉ sự quy định, ràng buộc, tác động qua lại và chuyển hóa lẫn nhau giữa các sự vật, hiện tượng hoặc giữa các mặt bên trong một sự vật.',
      'Cơ sở sâu xa của mối liên hệ phổ biến là **tính thống nhất vật chất của thế giới**. Mối liên hệ có 3 tính chất: Khách quan, Phổ biến và Đa dạng, phong phú (vai trò/vị trí từng mối liên hệ thay đổi theo điều kiện cụ thể chứ không bất biến).',
      'Ý nghĩa phương pháp luận: Rút ra **Quan điểm toàn diện** (xem xét nhiều mặt có trọng tâm, chống phiến diện, **chiết trung** và **ngụy biện** — đưa cái không bản chất thành bản chất) và **Quan điểm lịch sử - cụ thể** (đặt sự vật trong không gian, thời gian xác định).',
    ],
    exam_tip: 'Cơ sở của mối liên hệ phổ biến = Tính thống nhất vật chất của thế giới. Nguyên lý MLHPB rút ra: Quan điểm TOÀN DIỆN & LỊCH SỬ - CỤ THỂ.',
  },
  {
    id: 'ch2_nguyen_ly_phat_trien',
    chapter: 'CH2',
    title: 'Nguyên lý về Sự phát triển & Quan điểm Phát triển',
    reference: 'Chương 2, Mục II.2.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nguyên lý về sự phát triển', 'quan điểm phát triển', 'nguồn gốc của sự phát triển',
      'tính chất cơ bản nào.*phát triển', 'từ thấp đến cao', 'đường xoáy ốc', 'cái mới là cái',
      'quan điểm siêu hình về sự phát triển', 'xu hướng biến đổi', 'do mâu thuẫn bên trong',
    ],
    core_points: [
      'Phát triển là quá trình vận động tiến lên từ thấp đến cao, từ đơn giản đến phức tạp, từ kém hoàn thiện đến hoàn thiện hơn (khác với quan điểm siêu hình phủ nhận bước nhảy và tính kế thừa, coi nguyên nhân ở bên ngoài).',
      '4 tính chất của sự phát triển: Tính khách quan (nguồn gốc nằm ngay bên trong sự vật do giải quyết mâu thuẫn nội tại), Tính phổ biến, Tính kế thừa và Tính đa dạng, phong phú.',
      'Ý nghĩa phương pháp luận: Rút ra **Quan điểm phát triển** — xem xét sự vật không chỉ ở hiện tại mà phải phát hiện xu hướng biến đổi tương lai, phát hiện và ủng hộ cái mới hợp quy luật.',
    ],
    exam_tip: 'Nguồn gốc sự phát triển = Mâu thuẫn BÊN TRONG bản thân sự vật (chứ không phải yếu tố bên ngoài).',
  },
  {
    id: 'ch2_cai_rieng_cai_chung',
    chapter: 'CH2',
    title: 'Cặp phạm trù Cái riêng – Cái chung – Cái đơn nhất',
    reference: 'Chương 2, Mục II.3.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'cái riêng', 'cái chung', 'cái đơn nhất', 'chỉ tồn tại trong cái', 'ivan',
      'giutsoca', 'sinh viên a với lớp học', 'bộ phận và cái toàn thể', 'cái mới xuất hiện dưới dạng',
      'áp dụng cái chung phải tùy theo từng cái riêng',
    ],
    core_points: [
      '**Cái riêng** chỉ một sự vật, hiện tượng, quá trình riêng lẻ nhất định (ví dụ: sinh viên An). **Cái chung** chỉ những mặt, thuộc tính lặp lại ở nhiều cái riêng. **Cái đơn nhất** chỉ thuộc tính chỉ có ở một kết cấu vật chất nhất định không lặp lại ở cái khác.',
      'Mối quan hệ biện chứng: Cái chung chỉ tồn tại TRONG cái riêng, thông qua cái riêng mà biểu hiện; không có cái riêng nào tồn tại độc lập tuyệt đối tách rời cái chung. Cái riêng phong phú hơn cái chung; cái chung sâu sắc, bản chất hơn cái riêng.',
      'Cái đơn nhất và Cái chung có thể **chuyển hóa lẫn nhau**: cái mới hợp quy luật xuất hiện ban đầu dưới dạng **cái đơn nhất**, sau phổ biến thành cái chung.',
      'Lưu ý phân biệt với **Bộ phận – Toàn thể**: Sinh viên A với Lớp học là quan hệ Bộ phận – Toàn thể (cấu thành tập hợp), còn Sinh viên A với Sinh viên nói chung mới là Cái riêng – Cái chung.',
    ],
    exam_tip: 'Cái đơn nhất ↔ Cái chung chuyển hóa cho nhau; áp dụng cái chung phải xuất phát từ đặc thù từng cái riêng.',
  },
  {
    id: 'ch2_nguyen_nhan_ket_qua',
    chapter: 'CH2',
    title: 'Cặp phạm trù Nguyên nhân – Kết quả',
    reference: 'Chương 2, Mục II.3.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nguyên nhân và kết quả', 'mối liên hệ nhân – quả', 'nguyên nhân thứ yếu', 'nguyên nhân sinh ra kết quả',
      'thanh sắt đã nung đỏ', 'một nguyên nhân có thể sinh ra', 'gây ra một biến đổi nhất định',
    ],
    core_points: [
      '**Nguyên nhân** là sự tác động lẫn nhau giữa các mặt trong một sự vật hoặc giữa các sự vật với nhau gây ra một biến đổi nhất định (**kết quả**).',
      'Mối liên hệ nhân quả mang tính **khách quan, phổ biến và tất yếu** (mọi hiện tượng đều có nguyên nhân, không có hiện tượng tự nhiên nào không nguyên nhân).',
      'Một nguyên nhân tùy điều kiện có thể sinh ra nhiều kết quả (và một kết quả do nhiều nguyên nhân tạo nên: nguyên nhân chủ yếu, thứ yếu, bên trong, bên ngoài...).',
      'Nguyên nhân có trước kết quả về thời gian, nhưng sau khi xuất hiện, **kết quả có thể tác động ảnh hưởng trở lại đối với nguyên nhân** (ví dụ thanh sắt nung nóng làm nước ấm lên, nước ấm lại hãm tốc độ nguội của sắt).',
    ],
    exam_tip: 'Phân biệt Nguyên nhân (tác động sản sinh kết quả) vs Nguyên cớ (cái bề ngoài); Kết quả sau khi ra đời tác động trở lại nguyên nhân.',
  },
  {
    id: 'ch2_tat_nhien_ngau_nhien',
    chapter: 'CH2',
    title: 'Cặp phạm trù Tất nhiên – Ngẫu nhiên',
    reference: 'Chương 2, Mục II.3.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'tất nhiên', 'ngẫu nhiên', 'ngẫu hợp của nhiều hoàn cảnh bên ngoài',
      'vạch đường đi cho mình', 'napôlêông', 'phạm trù cái chung rộng hơn phạm trù tất nhiên',
      'đạt tới điều gì.*tự do',
    ],
    core_points: [
      '**Tất nhiên** là cái do nguyên nhân cơ bản bên trong kết cấu vật chất quyết định và trong điều kiện nhất định phải xảy ra đúng như thế (quyết định xu hướng phát triển sự vật).',
      '**Ngẫu nhiên** là cái do nguyên nhân bên ngoài, sự ngẫu hợp của nhiều hoàn cảnh quy định (có thể xảy ra hoặc không, xảy ra thế này hoặc thế khác).',
      'Cả tất nhiên và ngẫu nhiên đều tồn tại **khách quan** và đều có tính quy luật: tất nhiên bao giờ cũng vạch đường đi thông qua vô số cái ngẫu nhiên, còn ngẫu nhiên là hình thức biểu hiện của tất nhiên. Phạm trù Cái chung rộng hơn Cái tất nhiên.',
      'Trong hoạt động thực tiễn và nhận thức, khi nhận thức và hành động phù hợp với cái tất yếu (quy luật khách quan), con người đạt tới **tự do**.',
    ],
    exam_tip: 'Tất nhiên = Nguyên nhân BÊN TRONG, quyết định sự phát triển. Ngẫu nhiên = Ngẫu hợp BÊN NGOÀI. Cả hai đều KHÁCH QUAN.',
  },
  {
    id: 'ch2_noi_dung_hinh_thuc',
    chapter: 'CH2',
    title: 'Cặp phạm trù Nội dung – Hình thức',
    reference: 'Chương 2, Mục II.3.4 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nội dung.*hình thức', 'hình thức.*nội dung', 'tổng hợp tất cả những mặt, những yếu tố',
      'truyện kiều', 'bìa của một cuốn sách', 'quan hệ xác định',
    ],
    core_points: [
      '**Nội dung** là tổng hợp tất cả những mặt, những yếu tố, những quá trình tạo nên sự vật. **Hình thức** là phương thức tồn tại và phát triển của sự vật, là hệ thống mối liên hệ tương đối bền vững giữa các yếu tố của nội dung (và cả hình thức biểu đạt bên ngoài như thể thơ lục bát của Truyện Kiều).',
      'Nội dung và hình thức gắn bó thống nhất và mang tính tương đối tùy quan hệ xác định (bìa sách là hình thức của sách nhưng là nội dung của việc thiết kế mỹ thuật bìa).',
      'Nội dung giữ vai trò quyết định hình thức, còn hình thức tác động trở lại thúc đẩy hoặc kìm hãm nội dung.',
    ],
    exam_tip: 'Nội dung = "Tổng hợp tất cả các mặt/yếu tố". Cùng một đối tượng có thể là Nội dung hay Hình thức tùy quan hệ xác định.',
  },
  {
    id: 'ch2_ban_chat_hien_tuong',
    chapter: 'CH2',
    title: 'Cặp phạm trù Bản chất – Hiện tượng',
    reference: 'Chương 2, Mục II.3.5 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'bản chất', 'hiện tượng', 'giả tượng', 'thước vào chậu nước', 'bóc lột giá trị thặng dư',
      'chuyển hoá lẫn nhau.*bản chất', 'tương đối ổn định, biến đổi chậm', 'bộ máy trấn áp',
      'biểu hiện bên ngoài của bản chất', 'bản chất và quy luật',
    ],
    core_points: [
      '**Bản chất** là tổng hợp tất cả những mặt, những mối liên hệ tất nhiên tương đối ổn định bên trong sự vật, quy định sự vận động phát triển của sự vật. **Hiện tượng** là biểu hiện ra bên ngoài của bản chất.',
      'Bản chất tương đối ổn định, sâu sắc, gắn bó gần gũi với quy luật (nhưng cùng bậc, không hoàn toàn đồng nhất với quy luật); Hiện tượng phong phú hơn và biến đổi nhanh hơn.',
      'Hiện tượng đôi khi phản ánh sai lệch bản chất (gọi là **giả tượng**, ví dụ nhìn thước thẳng trong nước bị gãy khúc).',
      'Đặc biệt: Bản chất và Hiện tượng **KHÔNG thể chuyển hóa lẫn nhau** (khác với Cái đơn nhất – Cái chung hay Nguyên nhân – Kết quả).',
    ],
    exam_tip: 'Bản chất = Ổn định, sâu sắc, bên trong. Hiện tượng = Phong phú, biến đổi nhanh, bên ngoài (có khi là giả tượng). Hai phạm trù này KHÔNG hoán đổi cho nhau.',
  },
  {
    id: 'ch2_kha_nang_hien_thuc',
    chapter: 'CH2',
    title: 'Cặp phạm trù Khả năng – Hiện thực',
    reference: 'Chương 2, Mục II.3.6 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'khả năng', 'hiện thực', 'hiện chưa có', 'căn cứ trước hết vào hiện thực',
      'sự thật được chứng minh rõ rệt', 'đồng tiền kim loại', 'khả năng tất nhiên',
    ],
    core_points: [
      '**Hiện thực** bao gồm cả hiện thực khách quan (sự vật đang tồn tại thực tế) lẫn hiện thực chủ quan (ý nghĩ đang tồn tại trong ý thức). **Khả năng** là cái "hiện chưa có" nhưng bản thân mầm mống để nó xuất hiện đang tồn tại trong hiện thực và sẽ thành hiện thực khi đủ điều kiện.',
      'Khả năng được hình thành do sự kết hợp của các nhân tố tất nhiên (khả năng tất nhiên, ví dụ tung đồng xu đối xứng ra sấp/ngửa) hoặc ngẫu nhiên.',
      'Ý nghĩa phương pháp luận: Trong thực tiễn và hoạch định chính sách, trước hết phải căn cứ vào **hiện thực** (sự thật chắc chắn), đồng thời tính toán các khả năng để chuẩn bị điều kiện thúc đẩy khả năng tích cực thành hiện thực.',
    ],
    exam_tip: 'Chính sách & hành động phải lấy HIỆN THỰC làm căn cứ trước hết (không lấy khả năng thay cho hiện thực).',
  },
  {
    id: 'ch2_ql_luong_chat',
    chapter: 'CH2',
    title: 'Quy luật Lượng – Chất (Cách thức của sự phát triển)',
    reference: 'Chương 2, Mục II.4.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'lượng', 'chất', 'độ', 'điểm nút', 'bước nhảy', 'cách thức của sự phát triển',
      'cách thức của sự vận động', 'thuộc tính', 'mỗi sự vật có bao nhiêu chất',
      'tính tiệm tiến', 'tư tưởng nôn nóng', 'đốt cháy giai đoạn', 'quá mù ra mưa',
      'ví dụ nào dưới đây về chất', 'quy luật chuyển hóa từ những sự thay đổi về lượng',
    ],
    core_points: [
      'Vị trí: Quy luật Lượng – Chất chỉ ra **CÁCH THỨC** chung nhất của sự vận động, phát triển.',
      '**Chất** là sự thống nhất hữu cơ các thuộc tính vốn có làm sự vật là nó (mỗi sự vật có **vô vàn chất** tùy vào mối quan hệ với các vật khác). **Lượng** biểu thị quy mô, số lượng, trình độ, tốc độ.',
      '**Độ** là khoảng giới hạn thống nhất giữa chất và lượng mà lượng đổi chưa làm chất đổi căn bản. **Điểm nút** là giới hạn mà tại đó lượng đổi dẫn tới bước nhảy về chất. **Bước nhảy** là sự chuyển hóa căn bản về chất (nhà siêu hình chỉ thấy tăng giảm tiệm tiến mà phủ nhận bước nhảy).',
      'Ý nghĩa: Chống bệnh chủ quan, **nôn nóng đốt cháy giai đoạn** (muốn thực hiện bước nhảy khi chưa tích lũy đủ lượng) và chống bảo thủ trì trệ khi đã tích lũy đủ lượng.',
    ],
    exam_tip: 'Lượng – Chất = CÁCH THỨC phát triển. Mỗi sự vật có VÔ VÀN chất. Nôn nóng đốt cháy giai đoạn = Vi phạm quy luật Lượng – Chất.',
  },
  {
    id: 'ch2_ql_mau_thuan',
    chapter: 'CH2',
    title: 'Quy luật Mâu thuẫn (Hạt nhân Phép biện chứng — Nguồn gốc, Động lực)',
    reference: 'Chương 2, Mục II.4.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'mâu thuẫn', 'thống nhất và đấu tranh', 'mặt đối lập', 'hạt nhân', 'cốt lõi',
      'nguồn gốc, động lực', 'đấu tranh giữa các mặt đối lập', 'thống nhất của các mặt đối lập',
      'mâu thuẫn cơ bản', 'mâu thuẫn chủ yếu', 'mâu thuẫn đối kháng', 'đặc thù chỉ có trong lĩnh vực xã hội',
      'lợi ích căn bản đối lập nhau', 'cuộc đấu tranh',
    ],
    core_points: [
      'Vị trí: Quy luật thống nhất và đấu tranh của các mặt đối lập là **HẠT NHÂN** của phép biện chứng duy vật, chỉ ra **NGUỒN GỐC, ĐỘNG LỰC** bên trong của sự vận động, phát triển.',
      '**Mặt đối lập** có khuynh hướng biến đổi trái ngược nhau nhưng nương tựa, ràng buộc tạo nên chỉnh thể thống nhất. **Thống nhất** mang tính tạm thời, tương đối; **Đấu tranh** mang tính **tuyệt đối**, thúc đẩy chuyển hóa.',
      'Phân loại hay thi: **Mâu thuẫn cơ bản** quy định bản chất, tồn tại suốt từ đầu đến cuối quá trình tồn tại sự vật; **Mâu thuẫn chủ yếu** nổi lên hàng đầu ở một giai đoạn nhất định, chi phối các mâu thuẫn khác.',
      '**Mâu thuẫn đối kháng và không đối kháng** là loại mâu thuẫn đặc thù **chỉ có trong lĩnh vực xã hội**, bắt nguồn từ **lợi ích căn bản đối lập nhau** giữa các giai cấp.',
    ],
    exam_tip: 'Hạt nhân / Nguồn gốc, Động lực = Quy luật Mâu thuẫn. Đấu tranh = Tuyệt đối. Mâu thuẫn chỉ có ở xã hội = Đối kháng & Không đối kháng.',
  },
  {
    id: 'ch2_ql_phu_dinh',
    chapter: 'CH2',
    title: 'Quy luật Phủ định của phủ định (Khuynh hướng phát triển)',
    reference: 'Chương 2, Mục II.4.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'phủ định', 'phủ định biện chứng', 'phủ định của phủ định', 'khuynh hướng của sự phát triển',
      'tính kế thừa', 'ủng hộ cái mới', 'chống lại cái cũ', 'lần phủ định thứ nhất',
      'tùy thuộc mong muốn của con người', 'điểm giống nhau căn bản giữa phủ định',
    ],
    core_points: [
      'Vị trí: Quy luật phủ định của phủ định chỉ ra **KHUYNH HƯỚNG** đi lên (hình thức đường xoáy ốc) của sự phát triển.',
      'Phủ định nói chung và phủ định biện chứng đều thay thế sự vật cũ bằng sự vật mới. Riêng **phủ định biện chứng** mang 2 đặc trưng: **Tính khách quan** (tự thân phủ định do mâu thuẫn bên trong, không tùy thuộc ý muốn chủ quan) và **Tính kế thừa** (lọc bỏ yếu tố tiêu cực, tiếp thu cải tạo yếu tố tích cực của cái cũ).',
      'Qua ít nhất 2 lần phủ định, sự vật tạo nên sự phát triển dường như lặp lại một số đặc trưng ban đầu nhưng trên cơ sở **cao hơn**.',
      'Ý nghĩa: Ủng hộ cái mới hợp quy luật, chống bảo thủ trì trệ trước cái cũ lỗi thời.',
    ],
    exam_tip: 'Khuynh hướng phát triển & ủng hộ cái mới = Phủ định của phủ định. Đặc trưng = Khách quan + Kế thừa.',
  },
  {
    id: 'ch2_ly_luan_nhan_thuc',
    chapter: 'CH2',
    title: 'Lý luận Nhận thức: Thực tiễn, Nhận thức Cảm tính/Lý tính & Chân lý',
    reference: 'Chương 2, Mục III.1 – III.4 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'thực tiễn', 'chân lý', 'nhận thức cảm tính', 'nhận thức lý tính', 'cảm giác, tri giác, biểu tượng',
      'khái niệm, phán đoán, suy luận', 'suy lý', 'trực quan sinh động', 'tư duy trừu tượng',
      'bệnh kinh nghiệm', 'bệnh giáo điều', 'chủ nghĩa kinh nghiệm', 'sao chép lại nguyên xi',
      'tiêu chuẩn của chân lý', 'biểu tượng', 'vai trò của lý luận', 'thâm nhập vào quần chúng',
      'hạn chế lớn nhất của chủ nghĩa duy vật trước c.mác', 'không phải là hình thức cơ bản của thực tiễn',
      'năng động, sáng tạo', 'nêu rõ.*thực tiễn', 'học thuyết về nhận thức', 'mục đích của nhận thức',
    ],
    core_points: [
      '**Thực tiễn** là toàn bộ hoạt động vật chất có mục đích, mang tính lịch sử - xã hội nhằm cải tạo tự nhiên và xã hội (KHÔNG bao gồm hoạt động tinh thần thuần túy). Gồm 3 hình thức: Hoạt động **sản xuất vật chất** (cơ bản, quyết định nhất), Chính trị - xã hội, Thực nghiệm khoa học.',
      'Thực tiễn tạo bước ngoặt trong nhận thức luận mácxít: là **cơ sở, động lực, mục đích** (cải tạo thực tiễn) và **tiêu chuẩn kiểm tra chân lý**. Ngược lại, **lý luận** có chức năng quan trọng nhất là định hướng, chỉ đạo thực tiễn; khi thâm nhập vào quần chúng lý luận biến thành **sức mạnh vật chất**.',
      'Con đường nhận thức (Lênin): Từ **trực quan sinh động** (Nhận thức cảm tính: *Cảm giác → Tri giác → Biểu tượng*) đến **tư duy trừu tượng** (Nhận thức lý tính: *Khái niệm → Phán đoán → Suy lý*) rồi quay lại thực tiễn.',
      'Nhận thức là phản ánh năng động, sáng tạo chứ KHÔNG phải sao chép cơ giới thụ động như duy vật siêu hình. Vi phạm thống nhất lý luận – thực tiễn gây **Bệnh kinh nghiệm** (xem nhẹ lý luận) hoặc **Bệnh giáo điều** (tuyệt đối hóa lý luận). Chân lý mang tính khách quan, tương đối/tuyệt đối và cụ thể.',
    ],
    exam_tip: 'Cảm tính = Cảm giác, Tri giác, Biểu tượng. Lý tính = Khái niệm, Phán đoán, Suy lý. Lý luận + quần chúng = Sức mạnh vật chất.',
  },

  // ======================== CHƯƠNG 3 ========================
  {
    id: 'ch3_san_xuat_vat_chat',
    chapter: 'CH3',
    title: 'Sản xuất vật chất & Phương thức sản xuất',
    reference: 'Chương 3, Mục I.1 & I.2.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'sản xuất vật chất', 'cơ sở của sự tiến bộ xã hội', 'cơ sở của mọi sự vận động và phát triển xã hội',
      'phương thức sản xuất', 'điểm khác biệt căn bản giữa xã hội loài người và loài vật',
      'các thời đại được phân biệt', 'loại hình sản xuất cơ bản', 'xuất phát điểm để giải thích các hiện tượng xã hội',
      'đánh giá tiến bộ xã hội',
    ],
    core_points: [
      'Điểm khác biệt căn bản giữa con người và loài vật: loài vật chỉ hái lượm thích nghi, còn con người biết **lao động sản xuất** tạo ra tư liệu sinh hoạt bằng công cụ lao động.',
      'Xã hội có 3 loại hình sản xuất: sản xuất vật chất, sản xuất tinh thần và sản xuất ra bản thân con người; trong đó **Sản xuất vật chất** là cơ sở, nền tảng của sự tồn tại, vận động và tiến bộ xã hội.',
      '**Phương thức sản xuất** là cách thức con người tiến hành sản xuất vật chất ở một giai đoạn lịch sử nhất định, gồm hai mặt thống nhất: **Lực lượng sản xuất** và **Quan hệ sản xuất** (làm căn cứ phân biệt các thời đại kinh tế).',
    ],
    exam_tip: 'Nền tảng xã hội = Sản xuất vật chất. Phương thức sản xuất = Lực lượng sản xuất + Quan hệ sản xuất.',
  },
  {
    id: 'ch3_llsx_qhsx',
    chapter: 'CH3',
    title: 'Lực lượng sản xuất, Quan hệ sản xuất & Quy luật QHSX phù hợp LLSX',
    reference: 'Chương 3, Mục I.2.1 & I.2.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'lực lượng sản xuất', 'quan hệ sản xuất', 'tư liệu sản xuất', 'người lao động', 'công cụ lao động',
      'sở hữu tư liệu sản xuất', 'sở hữu đối với tư liệu sản xuất', 'sự phù hợp của quan hệ sản xuất',
      'nền kinh tế nhiều thành phần', 'công nghiệp hóa', 'kinh tế thị trường định hướng',
      'năng suất lao động', 'quan hệ kinh tế', 'quy luật nào giữ vai trò quyết định đối với sự vận động',
      'biến đổi của sản xuất vật chất', 'hình thức phát triển',
    ],
    core_points: [
      '**Lực lượng sản xuất (LLSX)** biểu thị mối quan hệ giữa **con người với tự nhiên** trong sản xuất vật chất; gồm **Người lao động** (yếu tố giữ vai trò quyết định nhất) và **Tư liệu sản xuất** (Đối tượng lao động + Tư liệu lao động, trong đó **Công cụ lao động** là yếu tố năng động, cách mạng nhất). Công nghiệp hóa, hiện đại hóa và hạ tầng kỹ thuật vật chất phục vụ trực tiếp cho LLSX.',
      '**Quan hệ sản xuất (QHSX)** là quan hệ khách quan giữa **con người với con người** trong quá trình sản xuất (quan hệ kinh tế cơ bản nhất quyết định các quan hệ xã hội khác), gồm 3 mặt: **Sở hữu TLSX** (quyết định nhất), Tổ chức quản lý, và Phân phối sản phẩm.',
      'Quy luật quyết định sự vận động xã hội: **QHSX phải phù hợp với trình độ phát triển của LLSX** (Lịch sử biến đổi bắt đầu từ LLSX; nếu mâu thuẫn gay gắt ở xã hội có giai cấp sẽ dẫn tới cách mạng xã hội; ở Việt Nam vận dụng quy luật này để xây dựng kinh tế nhiều thành phần). V.I.Lênin nhấn mạnh xét đến cùng **Năng suất lao động** quyết định thắng lợi trật tự xã hội mới.',
    ],
    exam_tip: 'Trong LLSX: Người lao động = Quyết định nhất; Công cụ lao động = Năng động/Cách mạng nhất. Trong QHSX: Sở hữu TLSX = Quyết định nhất.',
  },
  {
    id: 'ch3_csht_kttt',
    chapter: 'CH3',
    title: 'Cơ sở hạ tầng & Kiến trúc thượng tầng',
    reference: 'Chương 3, Mục I.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'cơ sở hạ tầng', 'kiến trúc thượng tầng', 'điện, đường, trường, trạm', 'đường sá, cầu cống',
      'quan hệ giữa kinh tế và chính trị', 'giai cấp nào chiếm địa vị thống trị về kinh tế',
      'tác động trực tiếp và mạnh mẽ nhất tới cơ sở hạ tầng', 'xây dựng kiến trúc thượng tầng',
      'những quy luật kinh tế khách quan', 'không cấu thành kiến trúc thượng tầng',
    ],
    core_points: [
      '**Cơ sở hạ tầng (CSHT)** là toàn bộ các **quan hệ sản xuất** hợp thành cơ cấu kinh tế của xã hội (gồm QHSX thống trị, tàn dư, mầm mống) — KHÔNG phải "điện, đường, trường, trạm" hay cầu cống (chúng thuộc hạ tầng kỹ thuật / LLSX).',
      '**Kiến trúc thượng tầng (KTTT)** là toàn bộ quan điểm tư tưởng (chính trị, pháp quyền, đạo đức, triết học, tôn giáo...) và thiết chế tương ứng (Nhà nước, đảng phái, giáo hội...) hình thành trên CSHT. Trong đó **Nhà nước** là yếu tố cơ bản, tác động trực tiếp và mạnh mẽ nhất tới CSHT.',
      'Thực chất quan hệ CSHT – KTTT là quan hệ **giữa Kinh tế và Chính trị**: CSHT quyết định KTTT (giai cấp thống trị kinh tế cũng thống trị tinh thần); KTTT tác động tích cực khi tác động cùng chiều với các quy luật kinh tế khách quan.',
    ],
    exam_tip: 'CSHT triết học = Tổng hợp Quan hệ sản xuất (kinh tế). KTTT = Tư tưởng + Thiết chế (chính trị, mạnh nhất là Nhà nước).',
  },
  {
    id: 'ch3_htktxh',
    chapter: 'CH3',
    title: 'Học thuyết Hình thái Kinh tế - Xã hội & Quá trình Lịch sử - Tự nhiên',
    reference: 'Chương 3, Mục I.4 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'hình thái kinh tế - xã hội', 'hình thái kinh tế xã hội', 'lịch sử - tự nhiên',
      'lịch sử tự nhiên', 'bỏ qua', 'cấu trúc của một hình thái', 'nền tảng vật chất – kỹ thuật của mỗi hình thái',
      'nhân loại tiến lên chủ nghĩa cộng sản', 'cách viết nào sau đây là đúng',
    ],
    core_points: [
      'Cấu trúc cơ bản của một **Hình thái kinh tế - xã hội** gồm 3 yếu tố: Lực lượng sản xuất (nền tảng vật chất - kỹ thuật), Quan hệ sản xuất (CSHT - bộ khung kinh tế) và Kiến trúc thượng tầng.',
      'Sự phát triển của các hình thái KT-XH là một **quá trình lịch sử - tự nhiên** vì vận động tuân theo các quy luật khách quan của xã hội (tổng hợp tự nhiên và xã hội), không phụ thuộc ý muốn chủ quan.',
      'Ở Việt Nam, phát triển rút ngắn "bỏ qua" chế độ TBCN được hiểu là bỏ qua việc xác lập địa vị thống trị của QHSX và KTTT tư bản chủ nghĩa, nhưng vẫn tiếp thu thành tựu KHTN, công nghệ và kinh tế nhân loại.',
    ],
    exam_tip: 'Cấu trúc Hình thái KT-XH = LLSX + QHSX + KTTT. Quá trình lịch sử - tự nhiên = Tuân theo quy luật khách quan.',
  },
  {
    id: 'ch3_giai_cap_dau_tranh',
    chapter: 'CH3',
    title: 'Giai cấp và Đấu tranh Giai cấp',
    reference: 'Chương 3, Mục II.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'giai cấp', 'nguồn gốc sâu xa của sự ra đời giai cấp', 'nguyên nhân trực tiếp của sự ra đời giai cấp',
      'chiếm hữu nô lệ', 'đặc trưng.*giai cấp', 'đấu tranh giai cấp', 'động lực trực tiếp',
      'nông dân nổi dậy', 'trật tự.*giai cấp', 'áp bức giai cấp', 'tư hữu',
    ],
    core_points: [
      'Nguồn gốc giai cấp: Xã hội phân chia giai cấp bắt đầu từ hình thái **Chiếm hữu nô lệ**. Nguồn gốc sâu xa (kinh tế): sự phát triển của **Lực lượng sản xuất** tạo của cải dư thừa; Nguyên nhân trực tiếp: sự xuất hiện **chế độ tư hữu (chiếm hữu tư nhân) về tư liệu sản xuất**.',
      'Trong 4 đặc trưng định nghĩa giai cấp của V.I.Lênin, đặc trưng bao trùm, cơ bản quyết định nhất là **khác nhau về quan hệ sở hữu đối với tư liệu sản xuất** (địa vị kinh tế trong hệ thống sản xuất xã hội).',
      'Đấu tranh giai cấp là cuộc đấu tranh trên quy mô toàn xã hội (bắt nguồn từ mâu thuẫn giữa LLSX với QHSX) và giữ vai trò là **động lực trực tiếp** thúc đẩy phát triển xã hội có giai cấp đối kháng.',
    ],
    exam_tip: 'Nguồn gốc sâu xa = LLSX phát triển. Trực tiếp = Tư hữu TLSX. Đặc trưng bao trùm = Khác nhau về sở hữu TLSX (địa vị kinh tế).',
  },
  {
    id: 'ch3_dan_toc',
    chapter: 'CH3',
    title: 'Dân tộc & Các hình thức Cộng đồng người trong lịch sử',
    reference: 'Chương 3, Mục II.2 & II.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'dân tộc', 'thị tộc', 'bộ lạc', 'bộ tộc', 'cộng đồng dân tộc', 'cộng đồng trong lịch sử',
      'phong trào dân tộc', 'giai cấp xuất hiện trước dân tộc', 'áp bức dân tộc',
      'quan hệ giữa các dân tộc', 'cộng đồng thân tộc',
    ],
    core_points: [
      'Trình tự phát triển 4 hình thức cộng đồng người trong lịch sử: **Thị tộc → Bộ lạc → Bộ tộc → Dân tộc**.',
      'Dân tộc là cộng đồng người ổn định dựa trên 5 đặc trưng (chung lãnh thổ, kinh tế, ngôn ngữ, văn hóa - tâm lý và nhà nước thống nhất) — KHÔNG phải cộng đồng thân tộc - huyết tộc hẹp.',
      'Trong lịch sử nhân loại, **giai cấp xuất hiện trước dân tộc**; bản chất quan hệ giai cấp quy định tính chất quan hệ giữa các dân tộc, và áp bức giai cấp là nguyên nhân sâu xa của áp bức dân tộc.',
      'Sự phát triển của phong trào dân tộc trên thế giới thường phân chia thành 3 thời kỳ lịch sử lớn.',
    ],
    exam_tip: 'Nhớ đúng thứ tự 4 cộng đồng: Thị tộc → Bộ lạc → Bộ tộc → Dân tộc. Giai cấp có trước Dân tộc.',
  },
  {
    id: 'ch3_nha_nuoc_cach_mang',
    chapter: 'CH3',
    title: 'Nhà nước và Cách mạng Xã hội',
    reference: 'Chương 3, Mục III.1 & III.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nhà nước', 'đặc trưng của nhà nước', '3 đặc trưng', 'chức năng.*nhà nước', 'kiểu nhà nước',
      'hình thức nhà nước', 'quân chủ phân quyền', 'nhà nước vô sản', 'không nguyên nghĩa',
      'cách mạng xã hội', 'tình thế cách mạng', 'cách mạng bạo lực', 'chính quyền nhà nước',
      'mâu thuẫn giai cấp không thể điều hòa', 'những cuộc cách mạng xã hội', 'nguồn gốc sâu xa của cách mạng',
    ],
    core_points: [
      'Nhà nước ra đời một cách khách quan khi mâu thuẫn giai cấp phát triển tới mức **không thể điều hòa được**. Bản chất là công cụ chuyên chính của giai cấp thống trị về kinh tế.',
      '3 đặc trưng của nhà nước: (1) Quản lý cư dân theo lãnh thổ, (2) Bộ máy quyền lực công cộng chuyên nghiệp (cưỡng chế), (3) Hệ thống thuế khóa. Chức năng cơ bản nhất là **thống trị chính trị giai cấp**.',
      '4 **kiểu nhà nước** theo lịch sử: Chiếm hữu nô lệ → Phong kiến (gồm Quân chủ phân quyền và Quân chủ tập quyền) → Tư sản → Vô sản (Lênin gọi là **"nhà nước không nguyên nghĩa"**). Cộng hòa / Quân chủ là **hình thức nhà nước**.',
      '**Cách mạng xã hội** là bước nhảy vọt thay thế hình thái KT-XH cũ bằng hình thái mới tiến bộ hơn; đặc trưng chủ yếu là **chuyển giao chính quyền nhà nước** về tay giai cấp cách mạng trên cơ sở **tình thế cách mạng** khách quan và mâu thuẫn kinh tế LLSX – QHSX.',
    ],
    exam_tip: 'Vấn đề cơ bản của mọi cuộc cách mạng = Giành chính quyền nhà nước. Nhà nước vô sản = Nhà nước không nguyên nghĩa (Lênin).',
  },
  {
    id: 'ch3_ttxh_ytxh',
    chapter: 'CH3',
    title: 'Tồn tại Xã hội, Ý thức Xã hội & Tính Độc lập Tương đối',
    reference: 'Chương 3, Mục IV.1 – IV.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'tồn tại xã hội', 'ý thức xã hội', 'độc lập tương đối', 'lạc hậu hơn', 'vượt trước',
      'ý thức chính trị', 'ý thức đạo đức', 'ý thức thẩm mỹ', 'tâm lý tôn giáo',
      'ý thức xã hội thông thường', 'ý thức lý luận', 'tâm lý xã hội và hệ tư tưởng',
      'những tư tưởng thống trị xã hội', 'nguyên nhân gây nên sự lạc hậu',
    ],
    core_points: [
      '**Tồn tại xã hội** gồm 3 yếu tố: Phương thức sản xuất vật chất (quyết định nhất), Hoàn cảnh địa lý tự nhiên và Dân số.',
      '**Ý thức xã hội** là mặt tinh thần phản ánh tồn tại xã hội. Theo trình độ phản ánh gồm Ý thức xã hội thông thường (kinh nghiệm hằng ngày) và Ý thức lý luận; tính giai cấp biểu hiện ở cả Tâm lý xã hội lẫn Hệ tư tưởng.',
      '5 biểu hiện **tính độc lập tương đối** của Ý thức xã hội: (1) Thường lạc hậu hơn TTXH (do thói quen, lợi ích giai cấp, biến đổi TTXH quá nhanh — KHÔNG phải do vượt trước), (2) Có thể vượt trước TTXH, (3) Có tính kế thừa, (4) Các hình thái tác động qua lại (hiện nay **Chính trị và Pháp quyền** mạnh nhất), (5) **Tác động trở lại TTXH** (biểu hiện quan trọng nhất).',
      'Các hình thái YTXH: Chính trị (trực tiếp, tập trung nhất lợi ích giai cấp), Pháp quyền, Đạo đức (điều chỉnh bằng dư luận xã hội), Thẩm mỹ (ra đời từ khi chưa có giai cấp), Tôn giáo (tâm lý tôn giáo & hệ tư tưởng tôn giáo).',
    ],
    exam_tip: 'Trong tính độc lập tương đối: Quan trọng nhất = Tác động trở lại TTXH. Hình thái YTXH tác động mạnh nhất hiện nay = Chính trị & Pháp quyền.',
  },
  {
    id: 'ch3_con_nguoi_qcnd',
    chapter: 'CH3',
    title: 'Triết học về Con người, Tha hóa & Quần chúng Nhân dân',
    reference: 'Chương 3, Mục V.1 – V.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'bản chất con người', 'tổng hòa những quan hệ xã hội', 'tổng hòa các mối quan hệ xã hội',
      'thực thể thống nhất giữa tính sinh vật và tính xã hội', 'con người bị chi phối',
      'chế tạo và sử dụng công cụ lao động', 'quần chúng nhân dân', 'chủ thể sáng tạo chân chính',
      'bệnh sùng bái cá nhân', 'lãnh tụ', 'cá nhân và xã hội', 'quan hệ lợi ích',
      'lịch sử sáng tạo ra con người', 'hạt nhân cơ bản của quần chúng',
    ],
    core_points: [
      'Con người là **thực thể thống nhất giữa tính sinh vật và tính xã hội**, bị chi phối bởi cả quy luật tự nhiên - sinh học, tâm lý lẫn xã hội; tách khỏi loài vật nhờ **lao động chế tạo và sử dụng công cụ lao động**.',
      'C.Mác định nghĩa: "Bản chất con người không phải một cái trừu tượng cố hữu của cá nhân riêng biệt. Trong tính hiện thực của nó, **bản chất con người là tổng hòa những quan hệ xã hội**" → muốn nhận thức con người phải thông qua các quan hệ xã hội hiện thực.',
      'Nền tảng quan hệ giữa cá nhân và xã hội là **quan hệ lợi ích**. Con người vừa là sản phẩm của lịch sử vừa sáng tạo lịch sử trong phạm vi điều kiện khách quan.',
      '**Quần chúng nhân dân** (với hạt nhân là những người lao động sản xuất vật chất) là chủ thể sáng tạo chân chính ra lịch sử; tuyệt đối hóa cá nhân lãnh tụ dẫn tới **Bệnh sùng bái cá nhân**.',
    ],
    exam_tip: 'Bản chất con người = TỔNG HÒA các quan hệ xã hội. Nền tảng quan hệ cá nhân – xã hội = Lợi ích. Chủ thể lịch sử = Quần chúng nhân dân.',
  },
];

// Concise textbook definitions for contrastive option-by-option explanations
const OPTION_GLOSSARY: Array<{ pattern: RegExp; concept: string; summary: string }> = [
  { pattern: /duy tâm chủ quan/i, concept: 'Chủ nghĩa duy tâm chủ quan', summary: 'coi cảm giác, ý thức cá nhân con người là cái có trước, quyết định sự tồn tại của sự vật.' },
  { pattern: /duy tâm khách quan/i, concept: 'Chủ nghĩa duy tâm khách quan', summary: 'coi một thực thể tinh thần khách quan siêu nhiên ("Ý niệm tuyệt đối", Thượng đế) có trước và sinh ra vật chất.' },
  { pattern: /duy vật chất phác|duy vật mộc mạc/i, concept: 'Chủ nghĩa duy vật chất phác', summary: 'công nhận giới tự nhiên có trước nhưng đồng nhất vật chất với một số vật thể cụ thể (nước, lửa, nguyên tử...).' },
  { pattern: /duy vật siêu hình|duy vật cận đại|tính chất siêu hình/i, concept: 'Chủ nghĩa duy vật siêu hình', summary: 'công nhận vật chất là thực tại nhưng nhìn thế giới như cỗ máy cô lập, tĩnh tại, không tự vận động phát triển.' },
  { pattern: /duy vật biện chứng/i, concept: 'Chủ nghĩa duy vật biện chứng', summary: 'hình thức phát triển cao nhất kết hợp thế giới quan duy vật triệt để và phép biện chứng khoa học (Mác - Ăngghen - Lênin).' },
  { pattern: /duy vật lịch sử/i, concept: 'Chủ nghĩa duy vật lịch sử', summary: 'sự vận dụng CNDVBC vào nghiên cứu đời sống xã hội và lịch sử loài người (tồn tại xã hội quyết định ý thức xã hội).' },
  { pattern: /nhị nguyên/i, concept: 'Nhị nguyên luận', summary: 'coi vật chất và ý thức là hai bản nguyên tồn tại song song, độc lập nhau.' },
  { pattern: /bất khả tri/i, concept: 'Thuyết Bất khả tri', summary: 'phủ nhận khả năng con người nhận thức được bản chất của sự vật, thế giới.' },
  { pattern: /khả tri/i, concept: 'Thuyết Khả tri', summary: 'khẳng định con người có khả năng nhận thức được bản chất thế giới.' },
  { pattern: /huyền thoại|thần thoại/i, concept: 'Thế giới quan huyền thoại', summary: 'hình thức thế giới quan sơ khai dùng trí tưởng tượng nhân cách hóa các lực lượng tự nhiên.' },
  { pattern: /thế giới quan tôn giáo/i, concept: 'Thế giới quan tôn giáo', summary: 'hình thức thế giới quan dựa trên niềm tin vào lực lượng siêu nhiên, thần linh chi phối.' },
  { pattern: /thực tại khách quan|tồn tại khách quan/i, concept: 'Thực tại khách quan', summary: 'thuộc tính chung nhất của vật chất — tồn tại bên ngoài, độc lập và không lệ thuộc vào ý thức con người.' },
  { pattern: /hệ thống quy luật chung nhất|quy luật chung nhất/i, concept: 'Quy luật chung nhất', summary: 'đối tượng nghiên cứu đặc thù của Triết học Mác - Lênin trên cả tự nhiên, xã hội và tư duy.' },
  { pattern: /hêraclít|hêracơlít|hê-ra-clít/i, concept: 'Hêraclít (Hy Lạp cổ đại)', summary: 'triết gia duy vật biện chứng tự phát coi bản nguyên thế giới là Lửa ("Không ai tắm hai lần trên một dòng sông").' },
  { pattern: /đêmôcrít|đê-mô-crít/i, concept: 'Đêmôcrít (Hy Lạp cổ đại)', summary: 'người sáng lập Thuyết Nguyên tử thời cổ đại.' },
  { pattern: /platôn|pla-tôn/i, concept: 'Platôn (Hy Lạp cổ đại)', summary: 'triết gia duy tâm khách quan đề ra "Thế giới ý niệm".' },
  { pattern: /talét|ta lét/i, concept: 'Talét (Hy Lạp cổ đại)', summary: 'nhà triết học đầu tiên của Hy Lạp cổ đại coi bản nguyên là Nước.' },
  { pattern: /bécơli|béccơli/i, concept: 'G. Béccơli', summary: 'đại biểu Chủ nghĩa duy tâm chủ quan ("Tồn tại là được cảm biết").' },
  { pattern: /đêcáctơ|đề-các-tơ/i, concept: 'R. Đêcáctơ', summary: 'nhà duy lý theo nhị nguyên luận với câu nói "Tôi tư duy, vậy tôi tồn tại" và thuyết Gió xoáy.' },
  { pattern: /bêcơn/i, concept: 'Ph. Bêcơn', summary: 'triết gia duy vật Anh thế kỷ XVII khởi xướng phương pháp quy nạp thực nghiệm.' },
  { pattern: /hêghen|hê-ghen/i, concept: 'G.W.Ph. Hêghen', summary: 'triết gia cổ điển Đức hoàn thiện phép biện chứng trên lập trường duy tâm khách quan.' },
  { pattern: /phoiơbắc|phoi-ơ-bắc|phơ-bách/i, concept: 'L. Phoiơbắc', summary: 'triết gia cổ điển Đức theo chủ nghĩa duy vật nhân bản siêu hình (đề cao tình yêu con người).' },
  { pattern: /cantơ|kant/i, concept: 'I. Cantơ', summary: 'người mở đầu Triết học cổ điển Đức (giả thuyết tinh vân & bất khả tri "vật tự nó").' },
  { pattern: /arixtốt|a-ri-xtốt/i, concept: 'Arixtốt (Hy Lạp cổ đại)', summary: '"bộ óc bách khoa" thời cổ đại, đặt nền móng logic học hình thức, dao động giữa duy vật và duy tâm.' },
  { pattern: /côpécních/i, concept: 'N. Côpécních', summary: 'nhà thiên văn học Ba Lan đề xuất thuyết Nhật tâm (Mặt Trời làm trung tâm).' },
  { pattern: /điđrô/i, concept: 'Đ. Điđrô', summary: 'nhà duy vật Khai sáng Pháp thế kỷ XVIII, tổng biên tập Bách khoa toàn thư Pháp.' },
  { pattern: /lốccơ/i, concept: 'G. Lốccơ', summary: 'nhà triết học duy nghiệm Anh thế kỷ XVII nổi tiếng với thuyết "Tấm bảng sạch" (Tabula rasa).' },
  { pattern: /hium/i, concept: 'Đ. Hium', summary: 'triết gia tiêu biểu của Hoài nghi luận và Thuyết bất khả tri.' },
  { pattern: /xôcrát/i, concept: 'Xôcrát', summary: 'triết gia Hy Lạp cổ đại nổi tiếng với phương pháp đối thoại truy vấn đạo đức.' },
  { pattern: /khổng tử/i, concept: 'Khổng Tử', summary: 'người sáng lập Nho gia, đề cao Nhân - Lễ - Chính danh và Đức trị.' },
  { pattern: /mạnh tử/i, concept: 'Mạnh Tử', summary: 'đại biểu Nho gia chủ trương "Nhân chi sơ tính bản thiện" và "Dân vi quý".' },
  { pattern: /tuân tử/i, concept: 'Tuân Tử', summary: 'đại biểu Nho gia khuynh hướng duy vật cho rằng "Nhân chi sơ tính bản ác".' },
  { pattern: /cao tử/i, concept: 'Cao Tử', summary: 'nhà tư tưởng thời Chiến Quốc cho rằng bản tính con người vốn không thiện cũng không ác.' },
  { pattern: /dương hùng/i, concept: 'Dương Hùng', summary: 'nhà tư tưởng thời Tây Hán quan niệm bản tính con người vốn thiện - ác lẫn lộn.' },
  { pattern: /lão tử/i, concept: 'Lão Tử', summary: 'người sáng lập Đạo gia ("Đạo Đức Kinh", tư tưởng vô vi và biện chứng tự phát).' },
  { pattern: /hàn phi tử/i, concept: 'Hàn Phi Tử', summary: 'đại biểu Pháp gia (Pháp - Thế - Thuật) nhấn mạnh dân số và của cải quyết định lịch sử.' },
  { pattern: /mặc tử/i, concept: 'Mặc Tử', summary: 'người sáng lập Mặc gia chủ trương "Kiêm ái" (yêu thương bình đẳng) và trọng thực hành.' },
  { pattern: /vêdànta|vedanta/i, concept: 'Trường phái Vêdànta (Ấn Độ)', summary: 'hệ thống chính thống theo duy tâm khách quan đồng nhất Brahman với Atman.' },
  { pattern: /sàmkhya|samkhya/i, concept: 'Trường phái Sàmkhya (Ấn Độ)', summary: 'hệ thống chính thống phân tích thế giới từ 3 yếu tố Sattva, Rajas và Tamas.' },
  { pattern: /lokàyata|lokayata/i, concept: 'Trường phái Lokàyata (Ấn Độ)', summary: 'trường phái duy vật vô thần không chính thống coi thế giới tạo từ 4 yếu tố đất, nước, lửa, khí.' },
  { pattern: /đạo phật|phật giáo/i, concept: 'Phật giáo (Đạo Phật)', summary: 'thuộc hệ thống không chính thống ở Ấn Độ với nhân sinh quan Tứ diệu đế, Duyên khởi, Vô thường, Vô ngã.' },
  { pattern: /vận động vật lý/i, concept: 'Vận động vật lý', summary: 'vận động của phân tử, nguyên tử, điện tử, hạt cơ bản, nhiệt, điện, từ trường.' },
  { pattern: /vận động cơ học/i, concept: 'Vận động cơ học', summary: 'sự thay đổi vị trí của vật thể trong không gian.' },
  { pattern: /vận động hóa học/i, concept: 'Vận động hóa học', summary: 'quá trình hóa hợp và phân giải các chất.' },
  { pattern: /vận động sinh học/i, concept: 'Vận động sinh học', summary: 'quá trình trao đổi chất, đồng hóa - dị hóa, biến dị, di truyền của cơ thể sống.' },
  { pattern: /vận động xã hội/i, concept: 'Vận động xã hội', summary: 'sự biến đổi của các quan hệ xã hội và hình thái kinh tế - xã hội (hình thức cao nhất).' },
  { pattern: /bộ não.*thế giới khách quan|bộ óc.*thế giới khách quan/i, concept: 'Nguồn gốc tự nhiên của ý thức', summary: 'gồm bộ óc người và thế giới khách quan tác động vào bộ óc.' },
  { pattern: /lao động.*ngôn ngữ/i, concept: 'Nguồn gốc xã hội của ý thức', summary: 'gồm lao động và ngôn ngữ — điều kiện quyết định trực tiếp sự ra đời của ý thức.' },
  { pattern: /bệnh chủ quan duy ý chí/i, concept: 'Bệnh chủ quan duy ý chí', summary: 'tuyệt đối hóa ý thức, bất chấp quy luật và điều kiện vật chất khách quan.' },
  { pattern: /bệnh kinh nghiệm/i, concept: 'Bệnh kinh nghiệm', summary: 'tuyệt đối hóa kinh nghiệm thực tiễn hẹp hòi, coi thường lý luận khoa học.' },
  { pattern: /bệnh giáo điều/i, concept: 'Bệnh giáo điều', summary: 'tuyệt đối hóa lý luận sách vở rập khuôn, xa rời thực tiễn sinh động.' },
  { pattern: /bệnh sùng bái cá nhân/i, concept: 'Bệnh sùng bái cá nhân', summary: 'tuyệt đối hóa vai trò cá nhân lãnh tụ, xem nhẹ sức mạnh quần chúng nhân dân.' },
  { pattern: /nguyên lý về mối liên hệ phổ biến|mối liên hệ/i, concept: 'Nguyên lý mối liên hệ phổ biến', summary: 'khẳng định mọi sự vật liên hệ, tác động qua lại và chuyển hóa lẫn nhau (rút ra quan điểm toàn diện & lịch sử - cụ thể).' },
  { pattern: /nguyên lý về sự phát triển/i, concept: 'Nguyên lý về sự phát triển', summary: 'chỉ khuynh hướng vận động đi lên từ thấp đến cao có kế thừa và bước nhảy.' },
  { pattern: /cái riêng/i, concept: 'Phạm trù Cái riêng', summary: 'chỉ một sự vật, hiện tượng, quá trình riêng lẻ nhất định.' },
  { pattern: /cái chung/i, concept: 'Phạm trù Cái chung', summary: 'chỉ những mặt, thuộc tính lặp lại ở nhiều cái riêng.' },
  { pattern: /cái đơn nhất/i, concept: 'Phạm trù Cái đơn nhất', summary: 'chỉ những thuộc tính chỉ có ở một cái riêng duy nhất, không lặp lại.' },
  { pattern: /nguyên nhân/i, concept: 'Phạm trù Nguyên nhân', summary: 'sự tác động lẫn nhau gây ra biến đổi nhất định (kết quả).' },
  { pattern: /tất nhiên/i, concept: 'Phạm trù Tất nhiên', summary: 'cái do nguyên nhân cơ bản bên trong quy định, dứt khoát xảy ra như thế.' },
  { pattern: /ngẫu nhiên/i, concept: 'Phạm trù Ngẫu nhiên', summary: 'cái do nguyên nhân bên ngoài, ngẫu hợp hoàn cảnh quyết định.' },
  { pattern: /nội dung/i, concept: 'Phạm trù Nội dung', summary: 'tổng hợp tất cả các mặt, yếu tố, quá trình tạo nên sự vật.' },
  { pattern: /hình thức/i, concept: 'Phạm trù Hình thức', summary: 'phương thức tồn tại, hệ thống mối liên hệ giữa các yếu tố của nội dung.' },
  { pattern: /bản chất/i, concept: 'Phạm trù Bản chất', summary: 'tổng hợp các mặt, mối liên hệ tất nhiên, tương đối ổn định bên trong sự vật.' },
  { pattern: /hiện tượng/i, concept: 'Phạm trù Hiện tượng', summary: 'sự biểu hiện ra bên ngoài của bản chất.' },
  { pattern: /khả năng/i, concept: 'Phạm trù Khả năng', summary: 'cái hiện chưa xuất hiện nhưng mầm mống tồn tại trong hiện thực và sẽ thành hiện thực khi đủ điều kiện.' },
  { pattern: /hiện thực/i, concept: 'Phạm trù Hiện thực', summary: 'những gì hiện đang tồn tại thực sự (cả vật chất khách quan lẫn tư duy chủ quan).' },
  { pattern: /bước nhảy/i, concept: 'Khái niệm Bước nhảy', summary: 'giai đoạn chuyển hóa căn bản về chất của sự vật do tích lũy lượng trước đó.' },
  { pattern: /điểm nút/i, concept: 'Khái niệm Điểm nút', summary: 'điểm giới hạn mà tại đó sự thay đổi về lượng làm thay đổi căn bản về chất.' },
  { pattern: /^độ\b|trong độ/i, concept: 'Khái niệm Độ', summary: 'khoảng giới hạn thống nhất giữa chất và lượng mà sự đổi lượng chưa làm đổi căn bản chất.' },
  { pattern: /lượng.*chất|chất.*lượng/i, concept: 'Quy luật Lượng – Chất', summary: 'chỉ ra CÁCH THỨC vận động, phát triển thông qua tích lũy lượng dẫn tới bước nhảy về chất.' },
  { pattern: /thống nhất và đấu tranh|mâu thuẫn biện chứng/i, concept: 'Quy luật Mâu thuẫn', summary: 'là hạt nhân phép biện chứng, chỉ ra NGUỒN GỐC, ĐỘNG LỰC bên trong của sự phát triển.' },
  { pattern: /phủ định của phủ định|phủ định biện chứng/i, concept: 'Quy luật Phủ định của phủ định', summary: 'chỉ ra KHUYNH HƯỚNG phát triển đi lên theo đường xoáy ốc với tính khách quan và tính kế thừa.' },
  { pattern: /nhận thức cảm tính/i, concept: 'Nhận thức cảm tính', summary: 'gồm 3 hình thức trực tiếp qua giác quan: Cảm giác → Tri giác → Biểu tượng.' },
  { pattern: /nhận thức lý tính|tư duy trừu tượng/i, concept: 'Nhận thức lý tính', summary: 'gồm 3 hình thức khái quát bản chất: Khái niệm → Phán đoán → Suy lý.' },
  { pattern: /sản xuất vật chất/i, concept: 'Hoạt động sản xuất vật chất', summary: 'hình thức thực tiễn cơ bản nhất và là nền tảng tồn tại, phát triển của xã hội.' },
  { pattern: /công cụ lao động/i, concept: 'Công cụ lao động', summary: 'yếu tố năng động nhất, cách mạng nhất trong tư liệu sản xuất (LLSX).' },
  { pattern: /người lao động/i, concept: 'Người lao động', summary: 'nhân tố hàng đầu giữ vai trò quyết định nhất trong Lực lượng sản xuất.' },
  { pattern: /lực lượng sản xuất/i, concept: 'Lực lượng sản xuất', summary: 'biểu thị quan hệ giữa con người với tự nhiên trong sản xuất (Người lao động + Tư liệu sản xuất).' },
  { pattern: /sở hữu.*tư liệu sản xuất/i, concept: 'Quan hệ sở hữu TLSX', summary: 'mặt cơ bản, quyết định nhất chi phối cả quản lý và phân phối trong Quan hệ sản xuất.' },
  { pattern: /quan hệ sản xuất/i, concept: 'Quan hệ sản xuất', summary: 'quan hệ kinh tế khách quan giữa người với người trong sản xuất (sở hữu, quản lý, phân phối).' },
  { pattern: /cơ sở hạ tầng/i, concept: 'Cơ sở hạ tầng', summary: 'toàn bộ các quan hệ sản xuất hợp thành cơ cấu kinh tế của xã hội (KHÔNG phải hạ tầng kỹ thuật cầu đường).' },
  { pattern: /kiến trúc thượng tầng/i, concept: 'Kiến trúc thượng tầng', summary: 'hệ thống quan điểm tư tưởng xã hội cùng các thiết chế tương ứng (nhà nước, đảng phái, giáo hội...).' },
  { pattern: /tồn tại xã hội/i, concept: 'Tồn tại xã hội', summary: 'toàn bộ sinh hoạt vật chất và điều kiện vật chất của xã hội (PTSX vật chất, tự nhiên, dân số).' },
  { pattern: /ý thức xã hội/i, concept: 'Ý thức xã hội', summary: 'mặt tinh thần phản ánh tồn tại xã hội, có tính độc lập tương đối.' },
  { pattern: /quần chúng nhân dân/i, concept: 'Quần chúng nhân dân', summary: 'chủ thể sáng tạo chân chính ra lịch sử (hạt nhân là người lao động sản xuất vật chất).' },
];

function normalizeText(str: string): string {
  return (str || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function findCuratedEntry(content: string, optionsText: string): (CuratedEntry & { regex: RegExp }) | null {
  const hay = normalizeText(`${content} ${optionsText}`);
  for (const entry of getCuratedEntries()) {
    if (entry.regex.test(hay)) {
      return entry;
    }
  }
  return null;
}

function inferChapterCode(chapterTitle?: string | null): 'CH1' | 'CH2' | 'CH3' | null {
  const ch = normalizeText(chapterTitle || '');
  if (!ch) return null;
  if (ch.includes('chương 1') || ch.includes('ch1')) return 'CH1';
  if (ch.includes('chương 3') || ch.includes('ch3') || ch.includes('duy vật lịch sử')) return 'CH3';
  if (ch.includes('chương 2') || ch.includes('ch2') || ch.includes('duy vật biện chứng')) return 'CH2';
  return null;
}

function findMatchingKnowledgeUnits(
  questionAndAnswerText: string,
  topicName?: string | null,
  chapterTitle?: string | null
): Array<{ unit: KnowledgeUnit; score: number }> {
  // CRITICAL: Match ONLY against question stem + options + specific topicName.
  // NEVER dump chapterTitle into keyword text matching (otherwise "Chủ nghĩa duy vật biện chứng" hits CH1!).
  const qText = normalizeText(questionAndAnswerText);
  const tText = normalizeText(topicName || '');
  const chapterCode = inferChapterCode(chapterTitle);
  const scored: Array<{ unit: KnowledgeUnit; score: number }> = [];

  for (const unit of TEXTBOOK_KNOWLEDGE_UNITS) {
    let score = 0;
    for (const kw of unit.keywords) {
      const nkw = normalizeText(kw);
      let matched = false;
      if (nkw.includes('.*')) {
        try {
          matched = new RegExp(nkw, 'i').test(qText);
        } catch {
          matched = false;
        }
      } else {
        matched = qText.includes(nkw);
      }

      if (matched) {
        score += nkw.length >= 20 ? 7 : nkw.length >= 13 ? 4.5 : nkw.length >= 8 ? 2.5 : 1.5;
      }
    }

    if (tText && normalizeText(unit.title).includes(tText.slice(0, 14))) {
      score += 1.5;
    }

    if (score > 0 && chapterCode) {
      if (unit.chapter === chapterCode) {
        score += 2.5;
      } else {
        // Gentle penalty if chapter code disagrees (unless strong specific keyword match overrides misclassification)
        score -= 1.0;
      }
    }

    if (score > 0) {
      scored.push({ unit, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

function getFallbackUnitByChapter(chapterTitle?: string | null): KnowledgeUnit {
  const code = inferChapterCode(chapterTitle);
  if (code === 'CH3') {
    return TEXTBOOK_KNOWLEDGE_UNITS.find((u) => u.id === 'ch3_htktxh') || TEXTBOOK_KNOWLEDGE_UNITS[0];
  }
  if (code === 'CH2') {
    return TEXTBOOK_KNOWLEDGE_UNITS.find((u) => u.id === 'ch2_dinh_nghia_vat_chat') || TEXTBOOK_KNOWLEDGE_UNITS[0];
  }
  return TEXTBOOK_KNOWLEDGE_UNITS.find((u) => u.id === 'ch1_van_de_co_ban') || TEXTBOOK_KNOWLEDGE_UNITS[0];
}

function lookupGlossary(text: string): { concept: string; summary: string } | null {
  for (const g of OPTION_GLOSSARY) {
    if (g.pattern.test(text)) {
      return { concept: g.concept, summary: g.summary };
    }
  }
  return null;
}

function analyzeSingleOption(params: {
  opt: { key: string; text: string };
  correctKey: string;
  selectedKey?: string | null;
  isNegativeQuestion: boolean;
  curated: CuratedEntry | null;
  primaryUnit: KnowledgeUnit;
  correctOptText: string;
}): OptionAnalysisItem {
  const { opt, correctKey, selectedKey, isNegativeQuestion, curated, primaryUnit, correctOptText } = params;
  const isCorrectOpt = opt.key.toUpperCase() === correctKey.toUpperCase();
  const isSelectedOpt = Boolean(selectedKey && opt.key.toUpperCase() === selectedKey.toUpperCase());

  // 1. Curated option note match (works seamlessly even after Exam option shuffling because we match on option text!)
  if (curated?.option_keywords) {
    for (const [kwPattern, note] of Object.entries(curated.option_keywords)) {
      try {
        if (new RegExp(kwPattern, 'i').test(opt.text)) {
          return { key: opt.key, text: opt.text, is_correct: isCorrectOpt, is_selected: isSelectedOpt, analysis: note };
        }
      } catch {
        // skip invalid regex
      }
    }
  }

  const isMetaAllWrong = /^(cả ba đều sai|cả hai đều sai|tất cả đều sai|không có phương án nào đúng)/i.test(opt.text.trim());
  const isMetaCombined =
    !isMetaAllWrong &&
    /^(cả\s+(a|b|c|2|3|4|hai|ba|bốn|tất cả)|bao hàm cả|tất cả các (ý|phương án|đáp án)|cả hai điều trên)/i.test(
      opt.text.trim()
    );

  // 2. Meta options ("Cả A, B và C", "Cả hai đều đúng", "Cả ba đều sai")
  if (isMetaCombined) {
    return {
      key: opt.key,
      text: opt.text,
      is_correct: isCorrectOpt,
      is_selected: isSelectedOpt,
      analysis: isCorrectOpt
        ? `Đúng — Vì các phương án thành phần nêu trên đều là những mặt/tính chất hợp thành đầy đủ của "${primaryUnit.title}", nên cần chọn phương án tổng hợp.`
        : `Sai — Chỉ một trong các phương án trên đúng với chuẩn Giáo trình; các phương án còn lại sai lệch hoặc thuộc phạm trù khác nên không thể gộp chung.`,
    };
  }

  if (isMetaAllWrong) {
    return {
      key: opt.key,
      text: opt.text,
      is_correct: isCorrectOpt,
      is_selected: isSelectedOpt,
      analysis: isCorrectOpt
        ? `Đúng — Cả 3 phương án trước đều mắc lỗi nhầm lẫn khái niệm hoặc sai lệch so với Giáo trình về "${primaryUnit.title}".`
        : `Sai — Trong các phương án đã nêu thực tế có phương án đúng ("${correctOptText}").`,
    };
  }

  // 3. Concept Glossary lookup on this option text
  const gloss = lookupGlossary(opt.text);

  if (isCorrectOpt) {
    if (isNegativeQuestion) {
      return {
        key: opt.key,
        text: opt.text,
        is_correct: true,
        is_selected: isSelectedOpt,
        analysis: `Đáp án cần chọn (Nhận định SAI / ngoại lệ): Diễn đạt này không đúng hoặc không thuộc nội dung Giáo trình về "${primaryUnit.title}".`,
      };
    }
    return {
      key: opt.key,
      text: opt.text,
      is_correct: true,
      is_selected: isSelectedOpt,
      analysis: gloss
        ? `Đáp án đúng: Thể hiện chuẩn xác ${gloss.concept} — ${gloss.summary}`
        : `Đáp án đúng: Khẳng định chuẩn xác theo nội dung "${primaryUnit.title}" trong Giáo trình Triết học Mác - Lênin.`,
    };
  }

  // Distractor options
  if (isNegativeQuestion) {
    return {
      key: opt.key,
      text: opt.text,
      is_correct: false,
      is_selected: isSelectedOpt,
      analysis: `Nhận định ĐÚNG theo Giáo trình về "${primaryUnit.title}" — vì đề bài yêu cầu tìm phương án KHÔNG ĐÚNG / ngoại trừ nên cần loại phương án này.`,
    };
  }

  const isCorrectAllWrong = /^(cả ba đều sai|cả hai đều sai|tất cả đều sai)/i.test(correctOptText.trim());
  if (isCorrectAllWrong) {
    return {
      key: opt.key,
      text: opt.text,
      is_correct: false,
      is_selected: isSelectedOpt,
      analysis: `Sai: Phương án này mắc lỗi sai lệch/ngộ nhận so với chuẩn Giáo trình về "${primaryUnit.title}", nên không thể chọn mà phải chọn "${correctOptText}".`,
    };
  }

  const isCorrectMeta =
    !isCorrectAllWrong &&
    /^(cả\s+(a|b|c|2|3|hai|ba)|bao hàm cả|tất cả các)/i.test(correctOptText.trim());
  if (isCorrectMeta) {
    return {
      key: opt.key,
      text: opt.text,
      is_correct: false,
      is_selected: isSelectedOpt,
      analysis: `Chưa đầy đủ: Ý này phản ánh một mặt đúng nhưng chưa bao quát hết các ý đúng khác cùng thuộc phạm vi "${primaryUnit.title}".`,
    };
  }

  if (gloss) {
    return {
      key: opt.key,
      text: opt.text,
      is_correct: false,
      is_selected: isSelectedOpt,
      analysis: `Sai / Gây nhiễu: Phương án này thực chất nói về ${gloss.concept} (${gloss.summary}) — không khớp với nội dung đang hỏi.`,
    };
  }

  if (opt.text.trim().length < 28) {
    return {
      key: opt.key,
      text: opt.text,
      is_correct: false,
      is_selected: isSelectedOpt,
      analysis: `Không chính xác — theo Giáo trình về "${primaryUnit.title}", phương án chuẩn xác phải là "${correctOptText}".`,
    };
  }

  return {
    key: opt.key,
    text: opt.text,
    is_correct: false,
    is_selected: isSelectedOpt,
    analysis: `Sai: Diễn đạt này thiếu vế, không chuẩn khái niệm hoặc sai khác so với nội dung "${primaryUnit.title}" (đáp án đúng là "${correctOptText}").`,
  };
}

export interface GenerateExplanationParams {
  content: string;
  options: Array<{ key: string; text: string }>;
  correctAnswer: string;
  selectedAnswer?: string | null;
  isCorrect?: boolean;
  topicName?: string | null;
  chapterTitle?: string | null;
  sourceNumber?: string | null;
  sourceFile?: string | null;
  storedExplanation?: string | null;
  originalCorrectKey?: string | null;
}

/**
 * Generates a rich, structured, textbook-grounded explanation + per-option breakdown
 * for any verified Philosophy question (both when answered correctly and incorrectly).
 */
export function generateDetailedExplanation(params: GenerateExplanationParams): ExplanationDetail {
  const {
    content,
    options,
    correctAnswer,
    selectedAnswer,
    isCorrect,
    topicName,
    chapterTitle,
    sourceNumber,
    sourceFile,
    storedExplanation,
    originalCorrectKey,
  } = params;

  const correctOpt = options.find((o) => o.key.toUpperCase() === correctAnswer.toUpperCase());
  const selectedOpt = selectedAnswer
    ? options.find((o) => o.key.toUpperCase() === selectedAnswer.toUpperCase())
    : undefined;
  const correctOptText = correctOpt?.text || correctAnswer;

  const allOptsText = options.map((o) => o.text).join(' ');
  const curated = findCuratedEntry(content, allOptsText);

  // 1. Determine primary textbook knowledge unit cleanly
  let primaryUnit: KnowledgeUnit | undefined;
  if (curated?.unit_id) {
    primaryUnit = TEXTBOOK_KNOWLEDGE_UNITS.find((u) => u.id === curated.unit_id);
  }
  if (!primaryUnit) {
    const primaryMatches = findMatchingKnowledgeUnits(`${content} ${correctOptText}`, topicName, chapterTitle);
    primaryUnit = primaryMatches[0]?.unit || getFallbackUnitByChapter(chapterTitle);
  }

  // 2. Analyze every option A, B, C, D cleanly
  const isNegativeQuestion =
    /không đúng|không phải|nhận định.*sai|luận điểm.*sai|quan niệm sai|điều gì dưới đây là sai|ngoại trừ|trừ\b|không thuộc|không cấu thành/i.test(
      content
    );
  const optionAnalyses = options.map((opt) =>
    analyzeSingleOption({
      opt,
      correctKey: correctAnswer,
      selectedKey: selectedAnswer,
      isNegativeQuestion,
      curated,
      primaryUnit: primaryUnit!,
      correctOptText,
    })
  );

  // 3. Build rich verdict summary tailored to THIS specific question
  const shuffleNote =
    originalCorrectKey && originalCorrectKey.toUpperCase() !== correctAnswer.toUpperCase()
      ? ` (đã xáo trộn từ đáp án gốc ${originalCorrectKey})`
      : '';

  const hasCustomStoredNote =
    Boolean(storedExplanation && storedExplanation.trim().length > 35) &&
    !storedExplanation!.startsWith('Theo đáp án chuẩn trong tài liệu gốc') &&
    !storedExplanation!.startsWith('Đáp án chính thức là') &&
    !storedExplanation!.includes('[Kiến thức Giáo trình');

  const isAllWrongAnswer = /^(cả ba đều sai|cả hai đều sai|tất cả đều sai)/i.test(correctOptText.trim());
  const isAllOfAbove =
    !isAllWrongAnswer &&
    /^(cả\s+(a|b|c|2|3|hai|ba|tất cả)|bao hàm cả|tất cả các|cả hai điều trên)/i.test(correctOptText.trim());
  const correctGloss = lookupGlossary(correctOptText);

  let verdictSummary = `Đáp án đúng là ${correctAnswer}${shuffleNote}: "${correctOptText}". `;
  if (curated?.why_correct) {
    verdictSummary += curated.why_correct;
  } else if (hasCustomStoredNote) {
    verdictSummary += storedExplanation!.trim();
  } else if (isAllOfAbove) {
    verdictSummary += `Các phương án riêng lẻ nêu trên đều phản ánh đúng từng khía cạnh cấu thành của "${primaryUnit.title}", vì vậy phải chọn phương án tổng hợp ${correctAnswer} mới đầy đủ và chính xác nhất.`;
  } else if (isNegativeQuestion) {
    verdictSummary += `Đề bài hỏi nhận định KHÔNG ĐÚNG / ngoại lệ. Trong khi các phương án còn lại đều phản ánh đúng quan điểm của Giáo trình về "${primaryUnit.title}", thì phương án ${correctAnswer} mâu thuẫn hoặc nằm ngoài phạm vi khái niệm nên đây là đáp án cần chọn.`;
  } else if (correctGloss) {
    verdictSummary += `Vì theo Giáo trình về "${primaryUnit.title}", ${correctGloss.concept} được xác định chính xác là: ${correctGloss.summary}`;
  } else {
    verdictSummary += `Đây là phương án phản ánh chuẩn xác nhất nội dung "${primaryUnit.title}" trong Giáo trình Triết học Mác - Lênin (loại trừ các phương án nhiễu bị thiếu vế hoặc đánh tráo khái niệm).`;
  }

  // 4. Build specific personalized feedback for the student's right OR wrong pick
  let userChoiceAnalysis = '';
  if (selectedOpt) {
    const selectedAnalysisObj = optionAnalyses.find((o) => o.key.toUpperCase() === selectedOpt.key.toUpperCase());
    if (isCorrect) {
      userChoiceAnalysis = `Bạn đã chọn đúng ${selectedOpt.key} ("${selectedOpt.text}"). ${
        selectedAnalysisObj ? selectedAnalysisObj.analysis.replace(/^Đáp án đúng:\s*/i, '') + ' ' : ''
      }Hãy xem nhanh phần đối chiếu các phương án nhiễu và khung kiến thức Giáo trình bên dưới để nắm chắc bản chất, tránh bẫy khi đề đổi cách hỏi.`;
    } else {
      const wrongDetail = selectedAnalysisObj?.analysis || '';
      const wrongMatches = findMatchingKnowledgeUnits(selectedOpt.text, null, null);
      const wrongUnit = wrongMatches[0]?.unit;

      if (curated?.option_keywords && wrongDetail && !wrongDetail.startsWith('Sai: Diễn đạt')) {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}"). ${wrongDetail} Vì vậy đáp án đúng phải là ${correctAnswer} ("${correctOptText}").`;
      } else if (isNegativeQuestion) {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}") — đây lại là một nhận định ĐÚNG theo giáo trình! Hãy chú ý từ khóa phủ định ("không đúng / sai / không phải") trong câu hỏi: đáp án cần tìm là nhận định sai ${correctAnswer} ("${correctOptText}").`;
      } else if (isAllOfAbove) {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}") — phương án này có ý đúng nhưng CHƯA ĐẦY ĐỦ, vì các phương án còn lại cũng đúng theo Giáo trình. Do đó đáp án chính xác nhất là phương án tổng hợp ${correctAnswer}.`;
      } else if (wrongUnit && wrongUnit.id !== primaryUnit.id && wrongMatches[0].score >= 3.5) {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}") — bạn đã nhầm sang nội dung "${wrongUnit.title}" (${wrongUnit.reference}), trong khi câu hỏi đang hỏi về "${primaryUnit.title}". Đáp án đúng là ${correctAnswer} ("${correctOptText}").`;
      } else if (wrongDetail) {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}"). ${wrongDetail} Đáp án chuẩn phải là ${correctAnswer} ("${correctOptText}").`;
      } else {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}") — phương án này chưa đúng với "${primaryUnit.title}". Đáp án đúng là ${correctAnswer} ("${correctOptText}").`;
      }
    }
  } else if (isCorrect === false) {
    userChoiceAnalysis = `Bạn chưa chọn đáp án cho câu này. Đáp án đúng là ${correctAnswer} ("${correctOptText}"). Hãy xem phần phân tích từng phương án và kiến thức Giáo trình ngay bên dưới.`;
  }

  const sourceCitation =
    sourceNumber && sourceFile
      ? `Nguồn gốc: ${sourceNumber} — ${sourceFile}`
      : sourceFile
        ? `Nguồn gốc: ${sourceFile}`
        : 'Ngân hàng câu hỏi Triết học Mác - Lênin';

  return {
    verdict_summary: verdictSummary,
    user_choice_analysis: userChoiceAnalysis,
    option_analyses: optionAnalyses,
    concept_title: primaryUnit.title,
    textbook_reference: primaryUnit.reference,
    textbook_points: [...primaryUnit.core_points],
    exam_tip: curated?.exam_tip || primaryUnit.exam_tip,
    source_citation: sourceCitation,
  };
}

/**
 * Formats an ExplanationDetail into a clean readable string for plain-text consumers / DB storage.
 */
export function formatExplanationText(detail: ExplanationDetail): string {
  const lines = [
    detail.verdict_summary,
    '',
    ...(detail.option_analyses.length > 0
      ? [
          '[Phân tích từng phương án]',
          ...detail.option_analyses.map((o) => `• ${o.key} (${o.is_correct ? 'ĐÚNG' : 'SAI'}): ${o.analysis}`),
          '',
        ]
      : []),
    `[Kiến thức Giáo trình — ${detail.concept_title} (${detail.textbook_reference})]`,
    ...detail.textbook_points.map((p) => `• ${p}`),
    '',
    `Mẹo nhớ: ${detail.exam_tip}`,
  ];
  return lines.join('\n');
}
