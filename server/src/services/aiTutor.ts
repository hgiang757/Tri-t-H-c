import { GoogleGenAI } from '@google/genai';
import { getDb } from '../db/db.js';

export interface GroundedSource {
  id: number;
  source_number: string;
  source_file: string;
  content: string;
  correct_answer: string | null;
  correct_option_text: string | null;
  is_verified: boolean;
  chapter_title: string | null;
}

export interface AiTutorResponse {
  reply: string;
  sources: GroundedSource[];
  provider: 'gemini' | 'local_knowledge';
  is_ai_generated_questions: boolean;
  disclaimer: string;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 10);
}

/**
 * Tìm kiếm các câu hỏi liên quan nhất trong ngân hàng câu hỏi chính thức của người dùng
 * làm nguồn tri thức gốc (RAG grounding) cho Trợ lý AI.
 */
export function retrieveOfficialSources(query: string, questionId?: number, limit = 6): GroundedSource[] {
  const db = getDb();
  const sources: GroundedSource[] = [];
  const seenIds = new Set<number>();

  const formatRow = (r: any): GroundedSource => {
    let correctOptText: string | null = null;
    try {
      const opts = JSON.parse(r.options_json || '[]') as Array<{ key: string; text: string }>;
      if (r.correct_answer) {
        correctOptText = opts.find((o) => o.key === r.correct_answer)?.text ?? r.correct_answer;
      }
    } catch {
      // ignore
    }
    return {
      id: r.id,
      source_number: r.source_number,
      source_file: r.source_file,
      content: r.content,
      correct_answer: r.correct_answer,
      correct_option_text: correctOptText,
      is_verified: Boolean(r.is_verified),
      chapter_title: r.chapter_title ?? null,
    };
  };

  if (questionId) {
    const exact = db
      .prepare(
        `SELECT q.*, c.title as chapter_title
         FROM questions q LEFT JOIN chapters c ON q.chapter_id = c.id
         WHERE q.id = ?`
      )
      .get(questionId) as any;
    if (exact) {
      sources.push(formatRow(exact));
      seenIds.add(exact.id);
    }
  }

  // Extract meaningful Vietnamese keywords
  const stopWords = new Set([
    'là', 'gì', 'của', 'và', 'trong', 'có', 'được', 'các', 'những', 'về', 'cho', 'với', 'một',
    'theo', 'như', 'thế', 'nào', 'tại', 'sao', 'hãy', 'giải', 'thích', 'so', 'sánh', 'tóm', 'tắt',
    'câu', 'hỏi', 'đáp', 'án', 'đúng', 'sai', 'mẹo', 'nhớ', 'tạo', 'thêm', 'luyện', 'tập', 'triết', 'học',
  ]);

  const tokens = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  // Build bigrams for stronger Vietnamese philosophical phrase matching (e.g., "vật chất", "ý thức", "bước nhảy")
  const searchTerms: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    searchTerms.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  searchTerms.push(...tokens);
  const uniqueTerms = Array.from(new Set(searchTerms)).slice(0, 8);

  if (uniqueTerms.length > 0) {
    const candidates = db
      .prepare(
        `SELECT q.*, c.title as chapter_title
         FROM questions q LEFT JOIN chapters c ON q.chapter_id = c.id
         WHERE q.origin_type = 'official'
         ORDER BY q.is_verified DESC, q.id ASC`
      )
      .all() as any[];

    const scored = candidates
      .filter((r) => !seenIds.has(r.id))
      .map((r) => {
        const hay = `${r.content} ${r.options_json} ${r.explanation}`.toLowerCase();
        let score = 0;
        for (const term of uniqueTerms) {
          if (hay.includes(term)) {
            score += term.includes(' ') ? 3.5 : 1;
          }
        }
        if (r.is_verified && score > 0) score += 0.75;
        return { r, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit - sources.length);

    for (const s of scored) {
      sources.push(formatRow(s.r));
      seenIds.add(s.r.id);
    }
  }

  return sources;
}

const LOCAL_CONCEPT_GUIDES: Array<{ keywords: string[]; title: string; body: string }> = [
  {
    keywords: ['vật chất', 'thực tại khách quan', 'lênin', 'định nghĩa vật chất'],
    title: 'Phạm trù Vật chất (Định nghĩa V.I.Lênin)',
    body: `**Định nghĩa kinh điển của V.I.Lênin** (trong *Chủ nghĩa duy vật và chủ nghĩa kinh nghiệm phê phán*, 1909):
> *"Vật chất là một phạm trù triết học dùng để chỉ thực tại khách quan được đem lại cho con người trong cảm giác, được cảm giác của chúng ta chép lại, chụp lại, phản ánh, và tồn tại không lệ thuộc vào cảm giác."*

**3 điểm cốt lõi cần nhớ khi thi trắc nghiệm:**
1. **Thuộc tính chung nhất** để phân biệt vật chất với ý thức là **thực tại khách quan** (tồn tại bên ngoài, không lệ thuộc vào ý thức con người).
2. **Không đồng nhất vật chất nói chung với một dạng vật thể cụ thể** (nước, lửa, nguyên tử, khối lượng — sai lầm của duy vật trước Mác).
3. **Phương thức tồn tại** của vật chất là **vận động** (5 hình thức từ thấp đến cao: Cơ học → Vật lý → Hóa học → Sinh học → Xã hội); **hình thức tồn tại** là **không gian** (quảng tính) và **thời gian** (độ dài diễn biến).

**Mẹo ghi nhớ:** *"Vật chất = Thực tại khách quan; Đứng im = Tương đối; Vận động = Tuyệt đối."*`,
  },
  {
    keywords: ['ý thức', 'nguồn gốc ý thức', 'bản chất ý thức', 'vật chất và ý thức'],
    title: 'Nguồn gốc, Bản chất Ý thức & Mối quan hệ Vật chất - Ý thức',
    body: `**1. Nguồn gốc của ý thức:**
- **Nguồn gốc tự nhiên:** Bộ óc người + Thế giới khách quan tác động vào bộ óc (thông qua thuộc tính phản ánh).
- **Nguồn gốc xã hội (quyết định trực tiếp):** **Lao động** và **Ngôn ngữ** ("vỏ vật chất của tư duy").

**2. Bản chất & Kết cấu:**
- Ý thức là **hình ảnh chủ quan của thế giới khách quan**, là sự phản ánh **năng động, tự giác, sáng tạo** thông qua thực tiễn.
- Hạt nhân cơ bản nhất trong kết cấu ý thức là **Tri thức** (cùng với tình cảm, niềm tin, ý chí).

**3. Quan hệ biện chứng:**
- Vật chất quyết định ý thức (nguồn gốc, nội dung, bản chất, sự biến đổi).
- Ý thức có tính độc lập tương đối và tác động trở lại vật chất **thông qua hoạt động thực tiễn của con người** (không tự mình thay đổi vật chất!).
- **Ý nghĩa phương pháp luận:** Tôn trọng tính khách quan (tránh *bệnh chủ quan duy ý chí*), đồng thời phát huy tính năng động chủ quan.`,
  },
  {
    keywords: ['lượng', 'chất', 'độ', 'điểm nút', 'bước nhảy'],
    title: 'Quy luật Lượng – Chất (Cách thức của sự phát triển)',
    body: `**Vị trí:** Chỉ ra **CÁCH THỨC** của sự vận động, phát triển.
- **Chất:** Tính quy định khách quan vốn có, là sự thống nhất hữu cơ các thuộc tính làm sự vật là nó (phân biệt với cái khác).
- **Lượng:** Tính quy định về quy mô, số lượng, trình độ, tốc độ, nhịp điệu.
- **Độ:** Khoảng giới hạn mà sự thay đổi về lượng **chưa** làm thay đổi căn bản về chất (ví dụ: nước ở trạng thái lỏng từ 0°C đến 100°C).
- **Điểm nút:** Điểm giới hạn mà tại đó lượng đổi làm chất đổi (0°C, 100°C).
- **Bước nhảy:** Quá trình chuyển hóa về chất do tích lũy lượng trước đó.

**Lỗi thực tiễn thường hỏi trong đề thi:**
- Không tích lũy đủ lượng đã đòi nhảy vọt → **Chủ quan, nóng vội, tả khuynh, đốt cháy giai đoạn**.
- Đủ lượng đến điểm nút nhưng không dám thực hiện bước nhảy → **Bảo thủ, trì trệ, hữu khuynh**.`,
  },
  {
    keywords: ['mâu thuẫn', 'mặt đối lập', 'hạt nhân'],
    title: 'Quy luật Mâu thuẫn (Hạt nhân của Phép biện chứng duy vật)',
    body: `**Vị trí:** Là **HẠT NHÂN** của phép biện chứng duy vật, chỉ ra **NGUỒN GỐC, ĐỘNG LỰC** bên trong của sự vận động và phát triển.
- **Thống nhất của các mặt đối lập:** Nương tựa, làm tiền đề tồn tại cho nhau → mang tính **tương đối, tạm thời** (quy định sự ổn định tương đối).
- **Đấu tranh của các mặt đối lập:** Tác động bài trừ, phủ định lẫn nhau → mang tính **tuyệt đối** (quy định sự biến đổi thường xuyên).
- **Phân loại hay thi:**
  - *Mâu thuẫn cơ bản*: quy định bản chất, tồn tại suốt quá trình phát triển.
  - *Mâu thuẫn chủ yếu*: nổi lên hàng đầu ở một giai đoạn nhất định, chi phối mâu thuẫn khác.
  - *Mâu thuẫn đối kháng & không đối kháng*: **chỉ tồn tại trong lĩnh vực xã hội** có giai cấp (do lợi ích căn bản đối lập nhau).`,
  },
  {
    keywords: ['phủ định', 'xoáy ốc', 'kế thừa'],
    title: 'Quy luật Phủ định của phủ định (Khuynh hướng phát triển)',
    body: `**Vị trí:** Chỉ ra **KHUYNH HƯỚNG** của sự phát triển — tiến lên theo **đường xoáy ốc** (không phải đường thẳng tắp hay đường tròn khép kín).
- **Phủ định biện chứng** có 2 đặc trưng cốt lõi: **Tính khách quan** (tự thân phủ định) và **Tính kế thừa** (lọc bỏ yếu tố lạc hậu, giữ lại và cải biến yếu tố tích cực).
- **Phủ định của phủ định:** Qua ít nhất 2 lần phủ định, sự vật dường như quay lại điểm xuất phát ban đầu nhưng trên cơ sở **cao hơn** (ví dụ: Hạt thóc → Cây lúa → Nhiều hạt thóc mới).`,
  },
  {
    keywords: ['cơ sở hạ tầng', 'kiến trúc thượng tầng', 'lực lượng sản xuất', 'quan hệ sản xuất', 'hình thái'],
    title: 'Học thuyết Hình thái Kinh tế - Xã hội, CSHT & KTTT',
    body: `**1. Phương thức sản xuất = Lực lượng sản xuất (LLSX) + Quan hệ sản xuất (QHSX):**
- **LLSX** (quan hệ giữa người với tự nhiên): Người lao động (giữ vai trò quyết định) + Tư liệu sản xuất (trong đó **Công cụ lao động** là yếu tố năng động, cách mạng nhất).
- **QHSX** (quan hệ giữa người với người trong sản xuất — khách quan): gồm 3 mặt: *Sở hữu TLSX* (quyết định nhất), *Tổ chức quản lý*, *Phân phối sản phẩm*.
- **Quy luật cơ bản nhất của xã hội:** QHSX phải phù hợp với trình độ phát triển của LLSX.

**2. Cơ sở hạ tầng (CSHT) & Kiến trúc thượng tầng (KTTT):**
- **CSHT:** Tổng hợp toàn bộ các **quan hệ sản xuất** hợp thành cơ cấu kinh tế của xã hội (**chú ý bẫy thi:** KHÔNG phải đường sá, cầu cống, điện đường trường trạm!).
- **KTTT:** Quan điểm tư tưởng + thiết chế tương ứng (Nhà nước, chính đảng, giáo hội...).
- **Thực chất quan hệ CSHT – KTTT:** Quan hệ biện chứng giữa **Kinh tế và Chính trị** (trong KTTT, **Nhà nước** tác động trực tiếp và mạnh mẽ nhất tới CSHT).`,
  },
  {
    keywords: ['thực tiễn', 'chân lý', 'nhận thức', 'cảm tính', 'lý tính'],
    title: 'Lý luận Nhận thức & Vai trò của Thực tiễn',
    body: `**1. Thực tiễn:** Toàn bộ hoạt động vật chất có mục đích, mang tính lịch sử - xã hội nhằm cải tạo tự nhiên và xã hội.
- **3 hình thức cơ bản:** Sản xuất vật chất (cơ bản, quyết định nhất), Chính trị - xã hội, Thực nghiệm khoa học.
- **Vai trò:** Cơ sở, động lực, mục đích của nhận thức và **tiêu chuẩn kiểm tra chân lý** (vừa tương đối, vừa tuyệt đối).

**2. Con đường biện chứng của nhận thức (V.I.Lênin):**
- **Nhận thức cảm tính (Trực quan sinh động):** Cảm giác → Tri giác → Biểu tượng.
- **Nhận thức lý tính (Tư duy trừu tượng):** Khái niệm → Phán đoán → Suy luận (Suy lý).
- **Quay về thực tiễn** để kiểm nghiệm và cải tạo hiện thực.
- Tuyệt đối hóa kinh nghiệm → *Bệnh kinh nghiệm*; tuyệt đối hóa lý luận xa rời thực tiễn → *Bệnh giáo điều*.`,
  },
  {
    keywords: ['tồn tại xã hội', 'ý thức xã hội', 'độc lập tương đối', 'lạc hậu'],
    title: 'Tồn tại xã hội và Ý thức xã hội',
    body: `**1. Tồn tại xã hội** gồm 3 yếu tố: Phương thức sản xuất vật chất (quyết định nhất), Điều kiện tự nhiên - địa lý, Dân số & mật độ dân số.
**2. Ý thức xã hội:** Mặt tinh thần của xã hội, phản ánh tồn tại xã hội.
- Phân theo trình độ phản ánh: *Ý thức xã hội thông thường* và *Ý thức lý luận*.
- **5 biểu hiện tính độc lập tương đối của Ý thức xã hội:**
  1. Thường lạc hậu hơn tồn tại xã hội
  2. Có thể vượt trước tồn tại xã hội (tư tưởng khoa học tiên tiến)
  3. Có tính kế thừa trong sự phát triển
  4. Sự tác động qua lại giữa các hình thái ý thức xã hội (hiện nay ý thức chính trị & pháp quyền tác động mạnh nhất)
  5. Tác động trở lại tồn tại xã hội (**biểu hiện quan trọng nhất**).`,
  },
  {
    keywords: ['so sánh', 'phân biệt', 'khác nhau', 'giống nhau'],
    title: 'Gợi ý So sánh các Cặp Khái niệm Triết học',
    body: `**Bảng phân biệt nhanh các cặp dễ nhầm nhất khi thi Triết học Mác - Lênin:**
| Tiêu chí | Cặp 1: Duy vật vs Duy tâm | Cặp 2: Biện chứng vs Siêu hình |
|---|---|---|
| **Cốt lõi** | Duy vật: Vật chất có trước, quyết định ý thức. Duy tâm: Ý thức/Tinh thần có trước, quyết định vật chất. | Biện chứng: Xem xét sự vật trong mối liên hệ, vận động, phát triển. Siêu hình: Cô lập, tĩnh tại, chỉ tăng giảm về lượng. |
| **Hình thức** | Chất phác → Siêu hình → Biện chứng (DV); Chủ quan & Khách quan (DT). | Tự phát cổ đại → Duy tâm cổ điển Đức → Duy vật biện chứng. |

**Cặp 3: Cơ sở hạ tầng (CSHT) vs Hạ tầng kỹ thuật:**
- Trong Triết học Mác - Lênin, **CSHT là tổng hợp các Quan hệ sản xuất** (cơ cấu kinh tế), KHÔNG phải đường sá, cầu cống, sân bay (các yếu tố vật chất kỹ thuật thuộc Lực lượng sản xuất / cơ sở vật chất - kỹ thuật).`,
  },
];

function buildLocalKnowledgeReply(
  prompt: string,
  actionType: string,
  sources: GroundedSource[]
): { reply: string; isGeneratedQuestions: boolean } {
  const lower = prompt.toLowerCase();

  // Handle supplementary practice question generation locally (clearly labeled!)
  if (actionType === 'generate_practice' || /tạo.*câu hỏi|sinh.*câu hỏi|câu hỏi luyện tập bổ sung/i.test(lower)) {
    if (sources.length === 0) {
      return {
        isGeneratedQuestions: true,
        reply: `### 📝 Câu hỏi Luyện tập Bổ sung (Do hệ thống tạo — KHÔNG phải câu hỏi gốc trong đề thi)

> ⚠️ **Lưu ý học thuật:** Chưa tìm thấy câu hỏi gốc sát chủ đề bạn yêu cầu để biến thể. Hãy nhập một chủ đề cụ thể (ví dụ: *"vật chất"*, *"quy luật lượng chất"*, *"cơ sở hạ tầng"*, *"ý thức xã hội"*) hoặc kích hoạt \`GEMINI_API_KEY\` trong Cài đặt để AI sinh câu hỏi nâng cao.`,
      };
    }

    const lines: string[] = [
      `### 📝 Gợi ý Ôn tập & Câu hỏi Mở rộng dựa trên Ngân hàng Chính thức`,
      `> 🏷️ **Phân biệt nguồn gốc:** Các câu hỏi gốc dưới đây thuộc **Ngân hàng câu hỏi chính thức của bạn**; phần câu hỏi kiểm tra nhanh phía dưới là **nội dung luyện tập bổ sung tự động** (không thay thế đáp án chính thức).`,
      '',
    ];

    sources.slice(0, 3).forEach((s, idx) => {
      lines.push(`**Câu luyện tập bổ sung #${idx + 1} (Tham khảo từ ${s.source_number} — ${s.source_file}):**`);
      lines.push(`- **Vấn đề trọng tâm:** ${s.content}`);
      if (s.is_verified && s.correct_answer && s.correct_option_text) {
        lines.push(`- **Đáp án chính thức đã xác minh (${s.correct_answer}):** ${s.correct_option_text}`);
        lines.push(`- **Câu hỏi tự kiểm tra (Bổ sung):** Hãy giải thích bằng lời của bạn tại sao *"${s.correct_option_text}"* lại đúng và thử đặt một ví dụ thực tế minh họa.`);
      } else {
        lines.push(`- ⚠️ **Trạng thái đáp án:** Câu hỏi gốc này đang ở hàng đợi **Cần xác minh đáp án** (hệ thống không tự đoán đáp án chính thức).`);
      }
      lines.push('');
    });

    return { reply: lines.join('\n'), isGeneratedQuestions: true };
  }

  // Match curated local concept guide
  const matchedGuide = LOCAL_CONCEPT_GUIDES.find((g) => g.keywords.some((k) => lower.includes(k)));
  const parts: string[] = [];

  if (actionType === 'explain_question' && sources.length > 0) {
    const q = sources[0];
    parts.push(`### 🔍 Phân tích Chi tiết Câu hỏi Gốc (${q.source_number})`);
    parts.push(`**Đề bài gốc:** ${q.content}`);
    if (q.is_verified && q.correct_answer && q.correct_option_text) {
      parts.push(`\n✅ **Đáp án chính thức đã xác minh:** **${q.correct_answer}. ${q.correct_option_text}**`);
      parts.push(`\n**Phân tích & Ghi nhớ:**`);
      parts.push(`- Câu hỏi thuộc **${q.chapter_title || 'Chương trình Triết học Mác - Lênin'}** (Nguồn: *${q.source_file}*).`);
      parts.push(`- Khi gặp câu hỏi này, hãy tập trung vào cụm từ khóa lõi trong đề bài và đối chiếu với phương án **${q.correct_answer}**, loại trừ các phương án mang tính phiến diện, siêu hình hoặc duy tâm.`);
    } else {
      parts.push(`\n⚠️ **Lưu ý xác minh:** Câu hỏi này hiện **chưa có đáp án xác thực** trong ngân hàng gốc. Hệ thống không tự ý khẳng định đáp án chính thức trước khi quản trị viên đối chiếu với đáp án chuẩn.`);
    }
  }

  if (matchedGuide) {
    parts.push(`\n### 📘 Kiến thức Trọng tâm: ${matchedGuide.title}\n${matchedGuide.body}`);
  } else if (actionType === 'summarize') {
    parts.push(`### 📑 Tóm tắt Hệ thống 3 Chương Triết học Mác - Lênin`);
    parts.push(`1. **Chương 1 — Triết học & Vai trò:** Vấn đề cơ bản (Vật chất - Ý thức & Khả năng nhận thức), lịch sử DV chất phác → DV siêu hình → DV biện chứng; 3 nguồn gốc lý luận & 3 phát minh KHTN của Triết học Mác.`);
    parts.push(`2. **Chương 2 — Chủ nghĩa Duy vật Biện chứng:** Định nghĩa Vật chất của Lênin, nguồn gốc & bản chất Ý thức; **2 nguyên lý** (Mối liên hệ phổ biến, Sự phát triển), **6 cặp phạm trù**, **3 quy luật** (Lượng-Chất, Mâu thuẫn, Phủ định của phủ định), và **Lý luận nhận thức** (Thực tiễn là tiêu chuẩn chân lý).`);
    parts.push(`3. **Chương 3 — Chủ nghĩa Duy vật Lịch sử:** Phương thức sản xuất (LLSX & QHSX), CSHT & KTTT, Giai cấp – Dân tộc – Nhà nước – Cách mạng xã hội, Tồn tại xã hội & Ý thức xã hội, Bản chất con người & Quần chúng nhân dân.`);
  } else if (actionType === 'mnemonic') {
    parts.push(`### 🧠 Mẹo Ghi Nhớ Nhanh Triết học Mác - Lênin`);
    parts.push(`- **5 hình thức vận động (Ăngghen):** *"Cơ – Lý – Hóa – Sinh – Xã"* (từ thấp đến cao).`);
    parts.push(`- **3 quy luật phép biện chứng:** *"Lượng-Chất chỉ CÁCH THỨC; Mâu thuẫn là HẠT NHÂN chỉ NGUỒN GỐC; Phủ định chỉ KHUYNH HƯỚNG xoáy ốc."*`);
    parts.push(`- **Nhận thức (Lênin):** Cảm tính (*Cảm – Tri – Biểu*) → Lý tính (*Khái – Phán – Suy*) → *Thực tiễn*.`);
    parts.push(`- **Bẫy kinh điển cần tránh:** *Cơ sở hạ tầng* = Tổng hợp các Quan hệ sản xuất (KHÔNG phải cầu đường!). *Đứng im* = Tương đối; *Vận động* = Tuyệt đối.`);
  }

  if (sources.length > 0 && actionType !== 'explain_question') {
    parts.push(`\n### 📚 Trích dẫn Trực tiếp từ Ngân hàng Câu hỏi Chính thức của Bạn`);
    sources.slice(0, 4).forEach((s) => {
      const ansBadge =
        s.is_verified && s.correct_answer
          ? `✅ Đáp án chính thức: **${s.correct_answer}. ${s.correct_option_text}**`
          : `⚠️ *Cần xác minh đáp án*`;
      parts.push(`- **[${s.source_number}]** ${s.content}\n  ↳ ${ansBadge} *(Nguồn: ${s.source_file})*`);
    });
  }

  if (parts.length === 0) {
    parts.push(
      `Tôi đã tìm kiếm trong ngân hàng câu hỏi chính thức của bạn nhưng chưa thấy câu trùng khớp trực tiếp với từ khóa *"${prompt}"*.\n\n**Gợi ý:** Bạn có thể hỏi cụ thể hơn về các chủ đề như: *"Định nghĩa vật chất của Lênin"*, *"Quy luật lượng chất"*, *"So sánh cơ sở hạ tầng và kiến trúc thượng tầng"*, *"Tính độc lập tương đối của ý thức xã hội"*, hoặc nhấn nút **Hỏi AI** ngay trên từng câu hỏi khi luyện tập!`
    );
  }

  return { reply: parts.join('\n'), isGeneratedQuestions: false };
}

export async function askPhilosophyTutor(params: {
  message: string;
  actionType?: 'chat' | 'explain_question' | 'compare' | 'summarize' | 'generate_practice' | 'mnemonic';
  questionId?: number;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<AiTutorResponse> {
  const actionType = params.actionType || 'chat';
  const sources = retrieveOfficialSources(params.message, params.questionId, 6);
  const isGeneratingQuestions =
    actionType === 'generate_practice' ||
    /tạo.*câu hỏi|sinh.*câu hỏi|câu hỏi luyện tập/i.test(params.message);

  const disclaimer = isGeneratingQuestions
    ? 'Câu hỏi luyện tập bổ sung do AI tạo ra chỉ phục vụ ôn tập mở rộng, KHÔNG phải câu hỏi gốc và KHÔNG thay thế đáp án chính thức.'
    : 'Nội dung giải thích được tham chiếu từ Ngân hàng câu hỏi chính thức của bạn. Mọi nhận định bổ sung của AI không thay thế đáp án chuẩn đã xác minh.';

  if (!isGeminiConfigured()) {
    const local = buildLocalKnowledgeReply(params.message, actionType, sources);
    return {
      reply: local.reply,
      sources,
      provider: 'local_knowledge',
      is_ai_generated_questions: local.isGeneratedQuestions || isGeneratingQuestions,
      disclaimer,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    const sourceContext =
      sources.length > 0
        ? sources
            .map(
              (s, i) =>
                `[Nguồn chính thức #${i + 1} | ${s.source_number} | ${s.source_file}]\nCâu hỏi: ${s.content}\nĐáp án trong ngân hàng: ${
                  s.is_verified && s.correct_answer
                    ? `${s.correct_answer} (${s.correct_option_text}) [ĐÃ XÁC MINH]`
                    : 'CHƯA CÓ ĐÁP ÁN XÁC MINH'
                }`
            )
            .join('\n\n')
        : 'Không có câu hỏi trùng khớp trực tiếp trong ngân hàng chính thức.';

    const systemInstruction = `Bạn là Trợ lý Học tập Triết học Mác - Lênin chuyên nghiệp của nền tảng Triết Học Master.
QUY TẮC BẮT BUỘC:
1. Trả lời hoàn toàn bằng tiếng Việt rõ ràng, dễ hiểu, chính xác thuật ngữ triết học Mác - Lênin.
2. Luôn ưu tiên sử dụng tài liệu từ NGÂN HÀNG CÂU HỎI CHÍNH THỨC được cung cấp bên dưới làm nguồn tri thức chính.
3. PHÂN BIỆT RÕ RÀNG giữa "Câu hỏi gốc chính thức" và "Câu hỏi luyện tập bổ sung do AI tạo". Nếu tạo câu hỏi mới, BẮT BUỘC gắn nhãn "[CÂU HỎI BỔ SUNG DO AI TẠO]".
4. KHÔNG BAO GIỜ khẳng định đáp án do AI suy luận là "đáp án chính thức" nếu câu hỏi nguồn đang ở trạng thái "CHƯA CÓ ĐÁP ÁN XÁC MINH". Phải ghi rõ đây là gợi ý tham khảo cần đối chiếu với đáp án chuẩn.
5. Trình bày có cấu trúc mạch lạc (gạch đầu dòng, in đậm từ khóa, mẹo ghi nhớ ngắn gọn).

NGUỒN TRI THỨC TỪ NGÂN HÀNG CÂU HỎI CHÍNH THỨC:
${sourceContext}`;

    const historyText = (params.history || [])
      .slice(-6)
      .map((h) => `${h.role === 'user' ? 'Sinh viên' : 'Trợ lý AI'}: ${h.content}`)
      .join('\n');

    const fullPrompt = historyText
      ? `Lịch sử trò chuyện gần đây:\n${historyText}\n\nYêu cầu hiện tại của sinh viên (${actionType}): ${params.message}`
      : `Yêu cầu của sinh viên (${actionType}): ${params.message}`;

    const response = await ai.models.generateContent({
      model,
      contents: fullPrompt,
      config: {
        systemInstruction,
        temperature: 0.35,
      },
    });

    const text = response.text?.trim();
    if (!text) throw new Error('Empty AI response');

    return {
      reply: text,
      sources,
      provider: 'gemini',
      is_ai_generated_questions: isGeneratingQuestions,
      disclaimer,
    };
  } catch (err) {
    // Graceful degradation if Gemini call fails (quota, network, invalid key)
    const local = buildLocalKnowledgeReply(params.message, actionType, sources);
    return {
      reply: `${local.reply}\n\n*(Lưu ý: Kết nối Gemini API tạm thời không khả dụng, hệ thống đã tự động chuyển sang Trợ lý Tra cứu Nội bộ để đảm bảo bạn vẫn học tập liên tục.)*`,
      sources,
      provider: 'local_knowledge',
      is_ai_generated_questions: local.isGeneratedQuestions || isGeneratingQuestions,
      disclaimer,
    };
  }
}
