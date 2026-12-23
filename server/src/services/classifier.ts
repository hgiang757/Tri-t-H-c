import crypto from 'node:crypto';
import { generateDetailedExplanation, formatExplanationText } from './explanationEngine.js';

export interface ChapterDefinition {
  code: string;
  title: string;
  description: string;
  sort_order: number;
  topics: Array<{ name: string; description: string; keywords: string[] }>;
}

export const PHILOSOPHY_CURRICULUM: ChapterDefinition[] = [
  {
    code: 'CH1',
    title: 'Chương 1: Triết học và vai trò trong đời sống xã hội',
    description:
      'Khái luận về triết học, vấn đề cơ bản của triết học, lịch sử các trường phái triết học cổ đại - cận đại - cổ điển Đức và sự ra đời của Triết học Mác - Lênin.',
    sort_order: 1,
    topics: [
      {
        name: 'Khái luận & Vấn đề cơ bản của Triết học',
        description: 'Nguồn gốc, đối tượng, thế giới quan, duy vật - duy tâm, nhị nguyên luận.',
        keywords: [
          'thế giới quan', 'thần thoại', 'nguồn gốc nhận thức', 'nguồn gốc xã hội của triết học',
          'đối tượng của triết học', 'đối tượng nghiên cứu của triết học', 'triết học là gì',
          'triết học ra đời', 'vấn đề cơ bản của triết học', 'mặt thứ nhất', 'mặt thứ hai',
          'nhất nguyên', 'nhị nguyên', 'khả tri', 'bất khả tri', 'duy vật chất phác',
          'hình thức cơ bản của chủ nghĩa duy vật', 'hình thức cơ bản của phép biện chứng',
          'chủ nghĩa duy tâm có những hình thức', 'hạt nhân lý luận', 'vai trò của triết học',
          'phương pháp siêu hình', 'phương pháp biện chứng', 'chủ nghĩa duy vật', 'chủ nghĩa duy tâm',
        ],
      },
      {
        name: 'Triết học Phương Đông & Hy Lạp cổ đại',
        description: 'Triết học Ấn Độ (Vêđa, Phật giáo, Samkhya), Trung Quốc (Khổng Tử, Mạnh Tử, Lão Tử, Hàn Phi Tử), Hy Lạp cổ đại (Talét, Hêraclít, Đêmôcrít, Platôn, Arixtốt).',
        keywords: [
          'ấn độ', 'vêda', 'vêđa', 'sàmkh', 'vedanta', 'vêdanta', 'lokayata', 'lôkayata', 'jaina',
          'phật giáo', 'đạo phật', 'tứ đế', 'bát chính đạo', 'brahman', 'atman', 'sattva', 'hindu',
          'trung hoa', 'trung quốc', 'khổng tử', 'mạnh tử', 'tuân tử', 'lão tử', 'trang tử',
          'hàn phi tử', 'mặc tử', 'dương chu', 'cao tử', 'dương hùng', 'thương ưởng', 'kiêm ái',
          'vị ngã', 'nhân chi sơ', 'nhân tri sơ', 'dân vi quý', 'dĩ dân vi bản', 'lưới trời',
          'vương thủ nhân', 'chu hy', 'chu đôn di', 'trương tải', 'trình di', 'trần lượng', 'phạm chẩn',
          'hy lạp', 'talét', 'ta lét', 'hêraclít', 'hê-ra-clít', 'hêracơlít', 'đêmôcrít', 'đê-mô-crít',
          'platôn', 'pla-tôn', 'arixtốt', 'a-ri-xtốt', 'xôcrát', 'pitago', 'pacmênit', 'xênôphan',
          'empêđoc', 'anaxago', 'lơxip', 'êpiquya', 'tắm hai lần trên cùng một dòng sông',
          'tư tưởng triết học việt nam', 'truyền thống việt nam',
        ],
      },
      {
        name: 'Triết học Trung cổ, Phục Hưng & Cận đại',
        description: 'Chủ nghĩa kinh viện, Côpécních, Brunô, Ph.Bêcơn, T.Hốpxơ, Đêcáctơ, Xpinôda, G.Lốccơ, Béccơli, Đ.Hium, Khai sáng Pháp (La Mettri, Điđrô).',
        keywords: [
          'trung cổ', 'kinh viện', 'ôguytxtanh', 'tômát đacanh', 'tectuliêng', 'abơla', 'rôgiê bêcơn',
          'phục hưng', 'côpécních', 'brunô', 'phiếm thần luận', 'cận đại', 'bêcơn', 'con nhện',
          'con kiến', 'con ong', 'hốpxơ', 'hốp-xơ', 'đêcáctơ', 'đề-các-tơ', 'tôi tư duy vậy tôi tồn tại',
          'xpinôda', 'xpinôdza', 'vật hoạt luận', 'lốccơ', 'tabula rasa', 'tấm bảng sạch',
          'béccơli', 'béc-cơ-li', 'tồn tại tức là được cảm giác', 'tồn tại là được tri giác',
          'hium', 'hi-um', 'ánh sáng', 'khai sáng pháp', 'la mettri', 'lamettri', 'điđrô', 'bách khoa toàn thư',
        ],
      },
      {
        name: 'Triết học Cổ điển Đức & Sự ra đời Triết học Mác - Lênin',
        description: 'Cantơ, Hêghen, Phoiơbắc; tiền đề kinh tế - xã hội, lý luận, khoa học tự nhiên; bước ngoặt cách mạng của C.Mác, Ph.Ăngghen và giai đoạn V.I.Lênin.',
        keywords: [
          'cổ điển đức', 'cantơ', 'kant', 'vật tự nó', 'hêghen', 'hê-ghen', 'ý niệm tuyệt đối',
          'phoi-ơ-bắc', 'phoiơbắc', 'phơ-bách', 'tha hoá bản chất con người', 'tình yêu',
          'triết học mác ra đời', 'chủ nghĩa mác ra đời', 'nguồn gốc lý luận', 'kinh tế chính trị cổ điển anh',
          'chủ nghĩa xã hội không tưởng', 'ba phát minh', 'học thuyết tế bào', 'học thuyết tiến hóa',
          'định luật bảo toàn', 'bước ngoặt cách mạng', 'bước chuyển cách mạng', 'tuyên ngôn của đảng cộng sản',
          'chống đuyrinh', 'tư bản', 'luận cương về phoi', 'hệ tư tưởng đức', 'bút ký triết học',
          'chủ nghĩa duy vật và chủ nghĩa kinh nghiệm phê phán', 'dân tuý', 'lênin bổ sung',
          'năm sinh', 'nơi sinh của mác', 'ăngghen sinh năm', 'phái hêghen trẻ', 'cải tạo thế giới',
          'khoa học của mọi khoa học', 'góp phần phê phán triết học pháp quyền',
        ],
      },
    ],
  },
  {
    code: 'CH2',
    title: 'Chương 2: Chủ nghĩa duy vật biện chứng',
    description:
      'Vật chất và ý thức, mối quan hệ biện chứng giữa vật chất và ý thức, phép biện chứng duy vật (2 nguyên lý, 6 cặp phạm trù, 3 quy luật) và lý luận nhận thức.',
    sort_order: 2,
    topics: [
      {
        name: 'Vật chất & Các hình thức tồn tại',
        description: 'Định nghĩa vật chất của Lênin, vận động, đứng im, không gian, thời gian, tính thống nhất vật chất của thế giới.',
        keywords: [
          'định nghĩa về vật chất', 'định nghĩa vật chất', 'thực tại khách quan', 'phóng xạ',
          'điện tử', 'khủng hoảng vật lý', 'nguyên tử', 'khối lượng', 'vận động', 'đứng im',
          'đứng yên', 'không gian', 'thời gian', 'hình thức vận động', 'thống nhất vật chất',
          'tính thống nhất của thế giới', 'chân không', 'vật thể', 'cái bàn vật chất',
        ],
      },
      {
        name: 'Ý thức & Mối quan hệ Vật chất - Ý thức',
        description: 'Nguồn gốc tự nhiên và xã hội của ý thức, bản chất sáng tạo, kết cấu ý thức, nguyên tắc khách quan và tính năng động chủ quan.',
        keywords: [
          'nguồn gốc của ý thức', 'nguồn gốc tự nhiên của ý thức', 'nguồn gốc xã hội của ý thức',
          'bản chất của ý thức', 'kết cấu của ý thức', 'tri thức', 'tự ý thức', 'tiềm thức',
          'vô thức', 'phản ánh', 'tâm lý động vật', 'tính kích thích', 'tính cảm ứng',
          'bộ óc', 'bộ não', 'mối quan hệ giữa vật chất và ý thức', 'quan hệ giữa vật chất và ý thức',
          'vật chất quyết định ý thức', 'ý thức tác động', 'tính năng động chủ quan',
          'bệnh chủ quan duy ý chí', 'nguyên tắc khách quan', 'tách khỏi thế giới động vật',
          'ngôn ngữ', 'khi ta chết',
        ],
      },
      {
        name: 'Hai nguyên lý của Phép biện chứng duy vật',
        description: 'Nguyên lý về mối liên hệ phổ biến, nguyên lý về sự phát triển; quan điểm toàn diện, lịch sử - cụ thể, phát triển; chiết trung và ngụy biện.',
        keywords: [
          'mối liên hệ', 'liên hệ phổ biến', 'quan điểm toàn diện', 'lịch sử - cụ thể',
          'nguyên lý cơ bản', 'nguyên lý về sự phát triển', 'quan điểm phát triển',
          'sự phát triển', 'ngụy biện', 'chiết trung', 'rút dây động rừng', 'biện chứng khách quan',
        ],
      },
      {
        name: 'Các cặp phạm trù cơ bản',
        description: 'Cái riêng - cái chung, Nguyên nhân - kết quả, Tất nhiên - ngẫu nhiên, Nội dung - hình thức, Bản chất - hiện tượng, Khả năng - hiện thực.',
        keywords: [
          'phạm trù', 'cái riêng', 'cái chung', 'cái đơn nhất', 'duy thực', 'duy danh',
          'nguyên nhân', 'kết quả', 'nhân quả', 'nhân – quả', 'tất nhiên', 'tất yếu',
          'ngẫu nhiên', 'nội dung', 'hình thức', 'bản chất', 'hiện tượng', 'khả năng',
          'hiện thực', 'truyện kiều', 'thanh sắt', 'napôlêông', 'cái thước', 'đồng tiền', 'xúc xắc',
          'bìa của một cuốn sách',
        ],
      },
      {
        name: 'Ba quy luật cơ bản của Phép biện chứng',
        description: 'Quy luật Lượng - Chất, Quy luật Mâu thuẫn (hạt nhân), Quy luật Phủ định của phủ định.',
        keywords: [
          'quy luật', 'chất', 'lượng', 'độ', 'điểm nút', 'bước nhảy', 'thuộc tính',
          'lượng - chất', 'nóng vội', 'đốt cháy giai đoạn', 'trì trệ bảo thủ', 'một cây làm chẳng nên non',
          'quá mù ra mưa', 'mâu thuẫn', 'mặt đối lập', 'đấu tranh của các mặt đối lập',
          'thống nhất của các mặt đối lập', 'phủ định', 'phủ định biện chứng', 'xoáy ốc',
          'hạt nhân của phép biện chứng', 'cái mới', 'tính kế thừa',
        ],
      },
      {
        name: 'Lý luận nhận thức & Thực tiễn',
        description: 'Bản chất nhận thức, thực tiễn và các hình thức cơ bản, nhận thức cảm tính - lý tính, con đường biện chứng của nhận thức, chân lý.',
        keywords: [
          'nhận thức', 'thực tiễn', 'cảm tính', 'lý tính', 'cảm giác', 'tri giác',
          'biểu tượng', 'khái niệm', 'phán đoán', 'suy luận', 'suy lý', 'chân lý',
          'trực quan sinh động', 'tư duy trừu tượng', 'lý luận', 'bệnh kinh nghiệm',
          'bệnh giáo điều', 'kiểm nghiệm', 'thực nghiệm khoa học', 'sản xuất vật chất',
        ],
      },
    ],
  },
  {
    code: 'CH3',
    title: 'Chương 3: Chủ nghĩa duy vật lịch sử',
    description:
      'Học thuyết hình thái kinh tế - xã hội, cơ sở hạ tầng và kiến trúc thượng tầng, giai cấp - dân tộc, nhà nước - cách mạng xã hội, ý thức xã hội và triết học về con người.',
    sort_order: 3,
    topics: [
      {
        name: 'Hình thái kinh tế - xã hội & Sản xuất vật chất',
        description: 'Sản xuất vật chất, lực lượng sản xuất, quan hệ sản xuất, quy luật phù hợp QHSX - LLSX, quá trình lịch sử - tự nhiên.',
        keywords: [
          'sản xuất vật chất', 'phương thức sản xuất', 'lực lượng sản xuất', 'quan hệ sản xuất',
          'tư liệu sản xuất', 'công cụ lao động', 'đối tượng lao động', 'tư liệu lao động',
          'hình thái kinh tế', 'lịch sử - tự nhiên', 'quá độ', 'bỏ qua chế độ tư bản',
          'kinh tế nhiều thành phần', 'công nghiệp hóa', 'kinh tế thị trường', 'điện, đường, trường, trạm',
          'năng suất lao động', 'đồ đồng', 'đồ sắt', 'cối xay', 'công hữu', 'tư hữu',
          'tiến bộ xã hội', 'cách mạng khoa học kỹ thuật',
        ],
      },
      {
        name: 'Cơ sở hạ tầng & Kiến trúc thượng tầng',
        description: 'Khái niệm và quan hệ biện chứng giữa cơ sở hạ tầng (kinh tế) và kiến trúc thượng tầng (chính trị, pháp quyền, tư tưởng).',
        keywords: [
          'cơ sở hạ tầng', 'kiến trúc thượng tầng', 'kinh tế và chính trị', 'đổi mới kinh tế',
          'hội nhập kinh tế', 'chính trị là', 'nhà nước pháp quyền',
        ],
      },
      {
        name: 'Giai cấp, Dân tộc & Đấu tranh giai cấp',
        description: 'Nguồn gốc, đặc trưng giai cấp, đấu tranh giai cấp, liên minh giai cấp, cộng đồng người (thị tộc - bộ lạc - bộ tộc - dân tộc).',
        keywords: [
          'giai cấp', 'đấu tranh giai cấp', 'dân tộc', 'thị tộc', 'bộ lạc', 'bộ tộc',
          'chủng tộc', 'liên minh công', 'áp bức giai cấp', 'áp bức dân tộc', 'mẫu quyền',
          'xpác', 'lợi ích cơ bản', 'đại đoàn kết',
        ],
      },
      {
        name: 'Nhà nước & Cách mạng xã hội',
        description: 'Nguồn gốc, bản chất, đặc trưng, kiểu và hình thức nhà nước; cách mạng xã hội, tình thế cách mạng, cải cách xã hội.',
        keywords: [
          'nhà nước', 'cách mạng xã hội', 'tình thế cách mạng', 'thời cơ cách mạng',
          'bạo lực cách mạng', 'cách mạng bạo lực', 'cải cách xã hội', 'chủ nghĩa cải lương',
          'cách mạng vô sản', 'cách mạng tháng 8', 'chế độ dân chủ', 'kiểu nhà nước',
          'hình thức nhà nước', 'chức năng của nhà nước', 'bộ máy cai trị', 'diệt vong',
        ],
      },
      {
        name: 'Tồn tại xã hội & Ý thức xã hội',
        description: 'Cấu trúc tồn tại xã hội, ý thức xã hội, tâm lý xã hội, hệ tư tưởng, tính độc lập tương đối và các hình thái ý thức xã hội.',
        keywords: [
          'tồn tại xã hội', 'ý thức xã hội', 'tâm lý xã hội', 'hệ tư tưởng',
          'độc lập tương đối của ý thức xã hội', 'tính lạc hậu', 'tính vượt trước',
          'ý thức chính trị', 'ý thức pháp quyền', 'ý thức đạo đức', 'ý thức thẩm mỹ',
          'ý thức tôn giáo', 'tâm lý tôn giáo', 'nghệ thuật', 'tôn giáo', 'đạo đức',
          'khoa học khác với tôn giáo', 'điều kiện dân số', 'ý thức cá nhân', 'ý thức lý luận',
        ],
      },
      {
        name: 'Triết học về Con người & Quần chúng nhân dân',
        description: 'Bản chất con người (tổng hòa các quan hệ xã hội), cá nhân và xã hội, vai trò của quần chúng nhân dân và lãnh tụ/vĩ nhân.',
        keywords: [
          'bản chất con người', 'bản chất của con người', 'con người là thực thể',
          'thực thể thống nhất giữa', 'biến vượn thành người', 'quần chúng nhân dân',
          'lãnh tụ', 'vĩ nhân', 'sùng bái cá nhân', 'cá nhân và xã hội', 'cá nhân là',
          'nhân cách', 'làm chủ đối với hoàn cảnh', 'cái sinh vật', 'lịch sử sáng tạo ra con người',
          'nhu cầu và lợi ích',
        ],
      },
    ],
  },
];

export function normalizeForHash(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/câu\s*\d+\*?\s*[:.]?\s*/gi, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function computeQuestionHash(content: string, options: Array<{ key: string; text: string }>): string {
  const normStem = normalizeForHash(content);
  const normOpts = options
    .map((o) => normalizeForHash(o.text))
    .sort()
    .join('|');
  return crypto.createHash('sha256').update(`${normStem}::${normOpts}`).digest('hex').slice(0, 32);
}

export function classifyPhilosophyQuestion(
  content: string,
  options: Array<{ key: string; text: string }>,
  hintChapter?: string,
  hintTopic?: string
): { chapterCode: string; topicName: string; difficulty: 'easy' | 'medium' | 'hard' } {
  const combined = `${hintChapter || ''} ${hintTopic || ''} ${content} ${options.map((o) => o.text).join(' ')}`.toLowerCase();

  let bestChapter = 'CH1';
  let bestTopic = PHILOSOPHY_CURRICULUM[0].topics[0].name;
  let bestScore = -1;

  for (const ch of PHILOSOPHY_CURRICULUM) {
    for (const topic of ch.topics) {
      let score = 0;
      for (const kw of topic.keywords) {
        if (combined.includes(kw)) {
          // Longer keyword phrases carry higher semantic specificity
          score += kw.length >= 15 ? 4 : kw.length >= 9 ? 2.5 : 1.5;
        }
      }
      if (hintChapter && ch.title.toLowerCase().includes(hintChapter.toLowerCase())) {
        score += 5;
      }
      if (hintTopic && topic.name.toLowerCase().includes(hintTopic.toLowerCase())) {
        score += 6;
      }
      if (score > bestScore) {
        bestScore = score;
        bestChapter = ch.code;
        bestTopic = topic.name;
      }
    }
  }

  // Estimate difficulty based on question complexity & length
  const stemLen = content.length;
  let difficulty: 'easy' | 'medium' | 'hard' = 'medium';
  if (
    content.includes('*') ||
    stemLen > 170 ||
    /không đúng|không phải|sai|phê phán|đánh giá|luận điểm nào.*sai|chọn phương án đúng và đầy đủ/i.test(content)
  ) {
    difficulty = 'hard';
  } else if (stemLen < 85 && !/không|sai/i.test(content)) {
    difficulty = 'easy';
  }

  return { chapterCode: bestChapter, topicName: bestTopic, difficulty };
}

export function buildReferenceExplanation(
  content: string,
  options: Array<{ key: string; text: string }>,
  correctAnswer: string | null,
  topicName: string,
  sourceFile: string
): string {
  if (!correctAnswer) return '';
  const detail = generateDetailedExplanation({
    content,
    options,
    correctAnswer,
    topicName,
    sourceFile,
  });
  return formatExplanationText(detail);
}
