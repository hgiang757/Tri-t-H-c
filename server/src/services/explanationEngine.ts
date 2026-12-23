/**
 * Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, NXB Chính trị quốc gia Sự thật, 2021)
 * Structured Knowledge Base & Dynamic Answer Explanation Engine.
 *
 * Provides rich, textbook-grounded explanations for both CORRECT and INCORRECT answers,
 * contrasting the student's chosen distractor with the official correct concept.
 */

export interface KnowledgeUnit {
  id: string;
  chapter: 'CH1' | 'CH2' | 'CH3';
  title: string;
  reference: string;
  keywords: string[];
  core_points: string[];
  exam_tip: string;
}

export interface ExplanationDetail {
  verdict_summary: string;
  user_choice_analysis: string;
  concept_title: string;
  textbook_reference: string;
  textbook_points: string[];
  exam_tip: string;
  source_citation: string;
}

export const TEXTBOOK_KNOWLEDGE_UNITS: KnowledgeUnit[] = [
  // ======================== CHƯƠNG 1 ========================
  {
    id: 'ch1_nguon_goc_khai_niem',
    chapter: 'CH1',
    title: 'Nguồn gốc & Khái niệm Triết học',
    reference: 'Chương 1, Mục I.1.1 & I.1.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nguồn gốc của triết học', 'nguồn gốc nhận thức', 'nguồn gốc xã hội của triết học',
      'triết học ra đời', 'triết học là gì', 'philosophia', 'yêu mến sự thông thái',
      'thế kỷ viii', 'chiếm hữu nô lệ', 'lao động trí óc', 'trừu tượng hóa', 'khái quát hóa',
    ],
    core_points: [
      'Triết học ra đời vào khoảng thế kỷ VIII – VI TCN ở cả phương Đông (Ấn Độ, Trung Quốc) và phương Tây (Hy Lạp cổ đại).',
      'Nguồn gốc nhận thức: Tư duy con người đạt đến trình độ trừu tượng hóa, khái quát hóa cao để hệ thống hóa tri thức rời rạc thành lý luận chung.',
      'Nguồn gốc xã hội: Chế độ chiếm hữu nô lệ ra đời, xã hội phân chia giai cấp và tách biệt giữa lao động trí óc với lao động chân tay.',
      'Theo tiếng Hy Lạp, "Philosophia" nghĩa là yêu mến sự thông thái; triết học là hệ thống quan điểm lý luận chung nhất về thế giới và vị trí con người trong thế giới.',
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
      'thế giới quan', 'hạt nhân lý luận', 'thế giới quan thần thoại', 'thế giới quan tôn giáo',
      'thế giới quan triết học', 'phương pháp luận', 'chức năng của triết học',
    ],
    core_points: [
      'Thời cổ đại: Triết học chưa tách khỏi khoa học tự nhiên (nền triết học tự nhiên). Thời Trung cổ: Triết học kinh viện trở thành "nữ tỳ của thần học".',
      'Triết học Mác - Lênin chấm dứt quan niệm "khoa học của mọi khoa học", xác định đối tượng là giải quyết mối quan hệ giữa vật chất - ý thức trên lập trường duy vật biện chứng và nghiên cứu những quy luật chung nhất của tự nhiên, xã hội và tư duy.',
      'Thế giới quan là toàn bộ quan niệm của con người về thế giới và vai trò con người; có 3 hình thức cơ bản: thần thoại, tôn giáo và triết học.',
      'Triết học là "hạt nhân lý luận của thế giới quan" và giữ 2 chức năng cơ bản: chức năng thế giới quan và chức năng phương pháp luận.',
    ],
    exam_tip: 'Nhớ cụm từ kinh điển: Triết học Mác - Lênin nghiên cứu "những quy luật chung nhất" (không phải quy luật cụ thể của từng ngành khoa học riêng lẻ).',
  },
  {
    id: 'ch1_van_de_co_ban',
    chapter: 'CH1',
    title: 'Vấn đề cơ bản của Triết học (2 mặt)',
    reference: 'Chương 1, Mục I.2.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'vấn đề cơ bản của triết học', 'mặt thứ nhất', 'mặt thứ hai', 'bản thể luận', 'nhận thức luận',
      'tư duy và tồn tại', 'vật chất và ý thức cái nào có trước', 'con người có khả năng nhận thức',
      'lút-vích phoi-ơ-bắc và sự cáo chung',
    ],
    core_points: [
      'Theo Ph. Ăngghen: "Vấn đề cơ bản lớn của mọi triết học, đặc biệt là của triết học hiện đại, là vấn đề quan hệ giữa tư duy với tồn tại" (tức giữa ý thức và vật chất).',
      'Mặt thứ nhất (Bản thể luận): Giữa ý thức và vật chất thì cái nào có trước, cái nào có sau, cái nào quyết định cái nào? → Chia triết học thành Chủ nghĩa duy vật và Chủ nghĩa duy tâm.',
      'Mặt thứ hai (Nhận thức luận): Con người có khả năng nhận thức được thế giới hay không? → Chia thành Thuyết khả tri (có thể biết) và Thuyết bất khả tri (không thể biết).',
    ],
    exam_tip: 'Mặt thứ nhất trả lời "cái nào có trước/quyết định" (Duy vật vs Duy tâm). Mặt thứ hai trả lời "có nhận thức được không" (Khả tri vs Bất khả tri).',
  },
  {
    id: 'ch1_cndv',
    chapter: 'CH1',
    title: 'Chủ nghĩa Duy vật và 3 hình thức lịch sử',
    reference: 'Chương 1, Mục I.2.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'chủ nghĩa duy vật', 'duy vật chất phác', 'duy vật siêu hình', 'duy vật biện chứng',
      'hình thức cơ bản của chủ nghĩa duy vật', 'nhất nguyên duy vật', 'vật chất có trước',
      'cỗ máy cơ học', 'cơ giới',
    ],
    core_points: [
      'Chủ nghĩa duy vật khẳng định vật chất (giới tự nhiên) có trước, ý thức có sau, vật chất quyết định ý thức.',
      'Có 3 hình thức cơ bản trong lịch sử: (1) Chủ nghĩa duy vật chất phác thời cổ đại (trực quan, đồng nhất vật chất với nước/lửa/nguyên tử...); (2) Chủ nghĩa duy vật siêu hình thế kỷ XVII–XVIII (nhìn thế giới như cỗ máy cơ học, cô lập, bất biến); (3) Chủ nghĩa duy vật biện chứng do C.Mác & Ph.Ăngghen sáng lập, V.I.Lênin phát triển.',
      'Chủ nghĩa duy vật biện chứng là hình thức phát triển cao nhất của chủ nghĩa duy vật vì khắc phục triệt để hạn chế siêu hình và trực quan.',
    ],
    exam_tip: 'Thứ tự phát triển của CNDV: Chất phác (Cổ đại) → Siêu hình (TK XVII–XVIII) → Biện chứng (Mác - Lênin, hình thức cao nhất).',
  },
  {
    id: 'ch1_cndt_nhi_nguyen',
    chapter: 'CH1',
    title: 'Chủ nghĩa Duy tâm (Chủ quan & Khách quan) và Nhị nguyên luận',
    reference: 'Chương 1, Mục I.2.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'chủ nghĩa duy tâm', 'duy tâm chủ quan', 'duy tâm khách quan', 'nhị nguyên', 'nhất nguyên',
      'ý niệm tuyệt đối', 'tinh thần thế giới', 'phức hợp cảm giác', 'tồn tại tức là được cảm giác',
      'ý thức có trước',
    ],
    core_points: [
      'Chủ nghĩa duy tâm khẳng định ý thức/tinh thần có trước và quyết định vật chất. Gồm 2 hình thức cơ bản: Duy tâm chủ quan và Duy tâm khách quan.',
      'Duy tâm chủ quan (Béccơli, Hium, Phích-tơ): Thừa nhận tính thứ nhất của ý thức con người, coi sự vật chỉ là "phức hợp cảm giác" của chủ thể.',
      'Duy tâm khách quan (Platôn, Hêghen): Thừa nhận tính thứ nhất của một thực thể tinh thần khách quan tồn tại độc lập bên ngoài con người ("Ý niệm", "Ý niệm tuyệt đối", "Đạo").',
      'Nhị nguyên luận (tiêu biểu là Đêcáctơ): Cho rằng vật chất và ý thức cùng tồn tại song song, độc lập, không cái nào sinh ra cái nào (xét đến cùng vẫn trượt về duy tâm).',
    ],
    exam_tip: 'Gặp "cảm giác cá nhân / ý thức con người" → Duy tâm chủ quan. Gặp "ý niệm tuyệt đối / tinh thần vũ trụ / Thượng đế" → Duy tâm khách quan. Gặp "2 bản nguyên song song" → Nhị nguyên luận.',
  },
  {
    id: 'ch1_kha_tri_bat_kha_tri',
    chapter: 'CH1',
    title: 'Thuyết Khả tri, Bất khả tri và Hoài nghi luận',
    reference: 'Chương 1, Mục I.2.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'khả tri', 'bất khả tri', 'hoài nghi luận', 'không thể biết', 'vật tự nó', 'đ. hium', 'hium',
      'cantơ', 'kant', 'nhận thức được thế giới',
    ],
    core_points: [
      'Thuyết khả tri (Gnosticism): Khẳng định con người về nguyên tắc có thể hiểu được bản chất của sự vật, hiện tượng (đa số các nhà duy vật và nhiều nhà duy tâm như Hêghen đều theo khả tri).',
      'Thuyết bất khả tri (Agnosticism): Phủ nhận khả năng nhận thức bản chất thế giới của con người; tiêu biểu là Đ. Hium và I. Cantơ (với khái niệm "vật tự nó" không thể nhận thức được).',
      'Hoài nghi luận: Nghi ngờ mọi tri thức đã đạt được, có vai trò tích cực trong chống giáo điều thời Phục hưng nhưng hạn chế khi tuyệt đối hóa sự nghi ngờ.',
    ],
    exam_tip: 'Nhớ 2 đại diện kinh điển của Thuyết bất khả tri: Đ. Hium và I. Cantơ ("vật tự nó").',
  },
  {
    id: 'ch1_bien_chung_sieu_hinh',
    chapter: 'CH1',
    title: 'Phương pháp Biện chứng vs Siêu hình & 3 hình thức Phép biện chứng',
    reference: 'Chương 1, Mục I.3.1 & I.3.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'phương pháp siêu hình', 'phương pháp biện chứng', 'hình thức cơ bản của phép biện chứng',
      'biện chứng tự phát', 'biện chứng duy tâm', 'biện chứng duy vật', 'cô lập', 'tĩnh tại',
      'mối liên hệ ràng buộc', 'biến đổi', 'không phát triển',
    ],
    core_points: [
      'Phương pháp siêu hình: Nhận thức đối tượng ở trạng thái cô lập, tách rời, tĩnh tại, bất biến; nếu có biến đổi chỉ là tăng giảm thuần túy về lượng, nguyên nhân nằm bên ngoài sự vật.',
      'Phương pháp biện chứng: Nhận thức đối tượng trong các mối liên hệ phổ biến, trong sự vận động, biến đổi và phát triển không ngừng do mâu thuẫn bên trong.',
      '3 hình thức cơ bản của phép biện chứng: (1) Phép biện chứng tự phát thời cổ đại (Hêraclít, Đạo gia, Phật giáo); (2) Phép biện chứng duy tâm cổ điển Đức (đỉnh cao là Hêghen); (3) Phép biện chứng duy vật (C.Mác, Ph.Ăngghen, V.I.Lênin).',
    ],
    exam_tip: 'Siêu hình = "cô lập, đứng im, nguyên nhân bên ngoài". Biện chứng = "liên hệ, vận động, phát triển do mâu thuẫn bên trong".',
  },
  {
    id: 'ch1_an_do_co_dai',
    chapter: 'CH1',
    title: 'Triết học Ấn Độ cổ đại (Vêđa, Phật giáo, Samkhya, Lokayata)',
    reference: 'Chương 1 — Khái lược lịch sử Triết học Phương Đông cổ đại',
    keywords: [
      'ấn độ', 'vêđa', 'vêda', 'upanishad', 'phật giáo', 'đạo phật', 'tứ đế', 'tứ diệu đế',
      'bát chính đạo', 'khổ đế', 'tập đế', 'diệt đế', 'đạo đế', 'vô thường', 'vô ngã', 'duyên khởi',
      'samkhya', 'sàmkh', 'vedanta', 'lokayata', 'lôkayata', 'jaina', 'brahman', 'atman', 'luân hồi', 'nghiệp',
    ],
    core_points: [
      'Triết học Ấn Độ cổ đại chia 2 hệ thống: Chính thống (thừa nhận uy tín kinh Vêđa: Samkhya, Yoga, Nyaya, Vaisheshika, Mimamsa, Vedanta) và Không chính thống (Phật giáo, Jaina, Lokayata/Charvaka).',
      'Lokayata (Charvaka) là trường phái duy vật vô thần triệt để nhất Ấn Độ cổ đại, coi thế giới tạo từ 4 yếu tố vật chất (đất, nước, lửa, khí).',
      'Phật giáo (Thích Ca Mâu Ni) mang tư tưởng biện chứng tự phát sâu sắc qua thuyết Duyên khởi, Vô thường, Vô ngã và cốt lõi là Tứ diệu đế (Khổ - Tập - Diệt - Đạo) cùng Bát chính đạo.',
    ],
    exam_tip: 'Phật giáo: Duyên khởi, Vô thường, Vô ngã, Tứ diệu đế. Duy vật Ấn Độ: Lokayata (Charvaka). Duy tâm khách quan: Vedanta (Brahman - Atman).',
  },
  {
    id: 'ch1_trung_hoa_co_dai',
    chapter: 'CH1',
    title: 'Triết học Trung Hoa cổ đại (Nho, Đạo, Mặc, Pháp gia & Âm dương)',
    reference: 'Chương 1 — Khái lược lịch sử Triết học Phương Đông cổ đại',
    keywords: [
      'trung hoa', 'trung quốc', 'khổng tử', 'mạnh tử', 'tuân tử', 'lão tử', 'trang tử',
      'hàn phi tử', 'mặc tử', 'nho gia', 'đạo gia', 'pháp gia', 'mặc gia', 'âm dương', 'ngũ hành',
      'nhân chi sơ', 'tính bản thiện', 'tính bản ác', 'chính danh', 'kiêm ái', 'vô vi', 'đạo đức kinh',
      'dân vi quý', 'pháp trị', 'đức trị', 'chu hy', 'vương thủ nhân', 'thương ưởng',
    ],
    core_points: [
      'Nho gia: Khổng Tử đề cao Nhân - Lễ - Nghĩa - Trí - Tín, thuyết Chính danh và Đức trị. Mạnh Tử chủ trương "nhân chi sơ tính bản thiện", "dân vi quý". Tuân Tử (khuynh hướng duy vật) cho rằng "tính bản ác", cần lễ pháp giáo dục.',
      'Đạo gia: Lão Tử ("Đạo Đức Kinh") lấy "Đạo" làm bản nguyên sinh ra vạn vật, tư tưởng biện chứng tự phát sâu sắc ("phúc họa nương nhau"), chủ trương "vô vi" thuận theo tự nhiên.',
      'Pháp gia (Hàn Phi Tử, Thương Ưởng): Chủ trương trị nước bằng Pháp - Thế - Thuật (Pháp trị). Mặc gia (Mặc Tử): Chủ trương "Kiêm ái" (yêu thương không phân biệt) và "Phi công".',
      'Thuyết Âm Dương – Ngũ Hành (Kim, Mộc, Thủy, Hỏa, Thổ tương sinh – tương khắc) thể hiện tư duy duy vật chất phác và biện chứng tự phát của người Trung Hoa cổ đại.',
    ],
    exam_tip: 'Khổng Tử = Nhân/Lễ/Chính danh; Mạnh Tử = Tính thiện/Dân vi quý; Tuân Tử = Tính ác; Lão Tử = Đạo/Vô vi; Hàn Phi Tử = Pháp-Thế-Thuật; Mặc Tử = Kiêm ái.',
  },
  {
    id: 'ch1_hy_lap_co_dai',
    chapter: 'CH1',
    title: 'Triết học Hy Lạp cổ đại (Talét, Hêraclít, Đêmôcrít, Platôn, Arixtốt)',
    reference: 'Chương 1 — Khái lược lịch sử Triết học Phương Tây cổ đại',
    keywords: [
      'hy lạp', 'talét', 'ta lét', 'hêraclít', 'hê-ra-clít', 'đêmôcrít', 'đê-mô-crít',
      'platôn', 'pla-tôn', 'arixtốt', 'a-ri-xtốt', 'xôcrát', 'pitago', 'êpiquya', 'anaximen',
      'nguyên tử', 'tắm hai lần trên cùng một dòng sông', 'thế giới ý niệm', 'bộ óc bách khoa',
    ],
    core_points: [
      'Chủ nghĩa duy vật chất phác Hy Lạp: Talét coi bản nguyên là Nước; Anaximen là Không khí; Hêraclít coi là Lửa và là "cha đẻ của phép biện chứng cổ đại" ("không ai tắm hai lần trên cùng một dòng sông").',
      'Đêmôcrít (cùng Lơxíp) sáng lập Thuyết Nguyên tử — đỉnh cao của chủ nghĩa duy vật cổ đại, cho rằng vạn vật cấu tạo từ nguyên tử và chân không.',
      'Chủ nghĩa duy tâm khách quan: Platôn cho rằng "Thế giới ý niệm" có trước và sinh ra thế giới vật chất (đường lối duy tâm Platôn đối lập với đường lối duy vật Đêmôcrít).',
      'Arixtốt là "bộ óc bách khoa" thời cổ đại, dao động giữa duy vật và duy tâm, đặt nền móng cho logic học hình thức.',
    ],
    exam_tip: 'Đường lối Đêmôcrít = Duy vật (Nguyên tử). Đường lối Platôn = Duy tâm khách quan (Ý niệm). Hêraclít = Lửa + Biện chứng cổ đại.',
  },
  {
    id: 'ch1_trung_co_can_dai',
    chapter: 'CH1',
    title: 'Triết học Trung cổ, Phục hưng và Tây Âu Cận đại (TK XVII–XVIII)',
    reference: 'Chương 1 — Khái lược lịch sử Triết học Tây Âu Trung cổ & Cận đại',
    keywords: [
      'trung cổ', 'kinh viện', 'tômát đacanh', 'phục hưng', 'côpécních', 'brunô', 'cận đại',
      'ph. bêcơn', 'bêcơn', 't. hốpxơ', 'hốpxơ', 'đêcáctơ', 'đề-các-tơ', 'tôi tư duy vậy tôi tồn tại',
      'xpinôda', 'g. lốccơ', 'lốccơ', 'tấm bảng sạch', 'tabula rasa', 'béccơli', 'khai sáng pháp',
      'điđrô', 'la mettri', 'hôn bách', 'duy nghiệm', 'duy lý',
    ],
    core_points: [
      'Thời Trung cổ: Triết học kinh viện phục vụ thần học Kitô giáo (Tômát Đacanh), tranh luận giữa phái Duy danh và phái Duy thực.',
      'Thời Cận đại (TK XVII–XVIII): Ph. Bêcơn (Anh) là ông tổ của chủ nghĩa duy vật hiện đại và phương pháp quy nạp thực nghiệm; G. Lốccơ nổi tiếng với thuyết "Tấm bảng sạch" (Tabula rasa).',
      'R. Đêcáctơ (Pháp) theo nhị nguyên luận ("Tôi tư duy vậy tôi tồn tại") và chủ nghĩa duy lý. B. Xpinôda theo nhất nguyên duy vật phiếm thần.',
      'Chủ nghĩa duy vật Pháp thế kỷ XVIII (Điđrô, La Mettri, Hônbách, Henvêtiuýt) đấu tranh chống tôn giáo, nhưng mang hạn chế siêu hình, cơ giới và duy tâm về lịch sử.',
    ],
    exam_tip: 'Bêcơn = Thực nghiệm/Quy nạp; Đêcáctơ = Nhị nguyên/"Tôi tư duy vậy tôi tồn tại"; Lốccơ = Tấm bảng sạch; Béccơli = Duy tâm chủ quan.',
  },
  {
    id: 'ch1_co_dien_duc',
    chapter: 'CH1',
    title: 'Triết học Cổ điển Đức (Cantơ, Hêghen, Phoiơbắc)',
    reference: 'Chương 1, Mục II.1.1 — Nguồn gốc lý luận trực tiếp của Triết học Mác',
    keywords: [
      'cổ điển đức', 'cantơ', 'hêghen', 'hê-ghen', 'phoiơbắc', 'phoi-ơ-bắc', 'phơ-bách',
      'hạt nhân hợp lý', 'vỏ thần bí', 'duy vật nhân bản', 'vật tự nó', 'ý niệm tuyệt đối',
    ],
    core_points: [
      'I. Cantơ (người mở đầu): Nổi tiếng với giả thuyết tinh vân (biện chứng về sự hình thành hệ Mặt Trời) nhưng rơi vào nhị nguyên và bất khả tri ("vật tự nó").',
      'G.W.Ph. Hêghen (đỉnh cao duy tâm): Xây dựng hệ thống phép biện chứng duy tâm đồ sộ (3 quy luật, các cặp phạm trù) nhưng đứng trên lập trường duy tâm khách quan ("Ý niệm tuyệt đối"). C.Mác kế thừa "hạt nhân hợp lý" (phép biện chứng) và gạt bỏ "vỏ thần bí duy tâm".',
      'L. Phoiơbắc: Khôi phục chủ nghĩa duy vật, phê phán tôn giáo và duy tâm Hêghen, nhưng là chủ nghĩa duy vật nhân bản, siêu hình, không thấy vai trò thực tiễn và duy tâm khi giải thích lịch sử xã hội.',
    ],
    exam_tip: 'C.Mác và Ph.Ăngghen kế thừa trực tiếp: Phép biện chứng của Hêghen (bỏ duy tâm) + Chủ nghĩa duy vật của Phoiơbắc (bỏ siêu hình).',
  },
  {
    id: 'ch1_ra_doi_mac_lenin',
    chapter: 'CH1',
    title: 'Điều kiện ra đời, Bước ngoặt cách mạng & Giai đoạn V.I. Lênin',
    reference: 'Chương 1, Mục II.1.1 – II.1.4 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'triết học mác ra đời', 'chủ nghĩa mác ra đời', 'nguồn gốc lý luận', 'kinh tế chính trị cổ điển anh',
      'chủ nghĩa xã hội không tưởng', 'ba phát minh', 'học thuyết tế bào', 'học thuyết tiến hóa',
      'định luật bảo toàn', 'bước ngoặt cách mạng', 'tuyên ngôn của đảng cộng sản', 'luận cương về phoi',
      'hệ tư tưởng đức', 'chống đuyrinh', 'bút ký triết học', 'chủ nghĩa duy vật và chủ nghĩa kinh nghiệm phê phán',
      'lênin', 'giai đoạn lênin', 'cải tạo thế giới', '1848', '1818', '1820', '1870',
    ],
    core_points: [
      'Điều kiện kinh tế - xã hội (những năm 40 TK XIX): Phương thức sản xuất TBCN phát triển mạnh; giai cấp vô sản bước lên vũ đài lịch sử như một lực lượng chính trị độc lập (khởi nghĩa Lyon, Xilêdi, phong trào Hiến chương Anh).',
      '3 nguồn gốc lý luận trực tiếp: Triết học cổ điển Đức (Hêghen, Phoiơbắc); Kinh tế chính trị cổ điển Anh (A.Smith, D.Ricardo); Chủ nghĩa xã hội không tưởng Pháp (Xanh Ximông, Phuriê, Ôoen).',
      '3 phát minh khoa học tự nhiên lớn: Định luật bảo toàn và chuyển hóa năng lượng; Học thuyết tế bào; Học thuyết tiến hóa của Đácuyn.',
      'Bước ngoặt cách mạng: Thống nhất hữu cơ CNDV và phép biện chứng; sáng tạo ra Chủ nghĩa duy vật lịch sử; gắn lý luận với thực tiễn cách mạng ("cải tạo thế giới"). Tác phẩm "Tuyên ngôn của Đảng Cộng sản" (2/1848) đánh dấu sự ra đời chín muồi của CN Mác.',
      'Giai đoạn V.I. Lênin (cuối TK XIX – đầu TK XX): Bảo vệ và phát triển triết học Mác trong thời đại đế quốc chủ nghĩa (định nghĩa vật chất trong "CNDV và CN kinh nghiệm phê phán" 1909, "Bút ký triết học"...).',
    ],
    exam_tip: 'Nhớ bộ ba 3–3: 3 nguồn gốc lý luận (Đức – Anh – Pháp) và 3 phát minh KHTN (Bảo toàn năng lượng – Tế bào – Tiến hóa).',
  },

  // ======================== CHƯƠNG 2 ========================
  {
    id: 'ch2_dinh_nghia_vat_chat',
    chapter: 'CH2',
    title: 'Định nghĩa Vật chất của V.I. Lênin & Khủng hoảng vật lý',
    reference: 'Chương 2, Mục I.1.2 & I.1.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'định nghĩa vật chất', 'định nghĩa về vật chất', 'thực tại khách quan', 'phóng xạ', 'điện tử',
      'tôm-xơn', 'rơn-ghen', 'béc-cơ-ren', 'khủng hoảng vật lý', 'nguyên tử không còn',
      'vật chất tiêu tan', 'đem lại cho con người trong cảm giác', 'chép lại', 'chụp lại', 'phản ánh',
    ],
    core_points: [
      'Hoàn cảnh ra đời: Cuối TK XIX – đầu TK XX, hàng loạt phát minh vật lý (tia X của Rơnghen 1895, phóng xạ của Béccơren 1896, điện tử của Tômxơn 1897...) làm sụp đổ quan niệm siêu hình đồng nhất vật chất với nguyên tử → dẫn tới khủng hoảng thế giới quan ("vật chất tiêu tan").',
      'Định nghĩa của V.I. Lênin (1909): "Vật chất là một phạm trù triết học dùng để chỉ thực tại khách quan được đem lại cho con người trong cảm giác, được cảm giác của chúng ta chép lại, chụp lại, phản ánh, và tồn tại không lệ thuộc vào cảm giác."',
      'Thuộc tính cơ bản nhất, phổ biến nhất để phân biệt vật chất với ý thức là "tồn tại khách quan" (tồn tại bên ngoài, độc lập với ý thức con người).',
      'Ý nghĩa: Giải quyết triệt để cả 2 mặt vấn đề cơ bản của triết học trên lập trường CNDVBC; bác bỏ CNDT và thuyết bất khả tri; mở đường cho khoa học tự nhiên phát triển.',
    ],
    exam_tip: 'Lênin định nghĩa vật chất bằng phương pháp đặc biệt: đối lập nó với phạm trù "ý thức" (không quy về một dạng vật chất cụ thể). Từ khóa vàng: "thực tại khách quan".',
  },
  {
    id: 'ch2_van_dong_dung_im',
    chapter: 'CH2',
    title: 'Vận động (5 hình thức) & Đứng im tương đối',
    reference: 'Chương 2, Mục I.1.4 — Phương thức tồn tại của vật chất (Giáo trình Bộ GD&ĐT, 2021)',
    keywords: [
      'vận động', 'phương thức tồn tại của vật chất', 'hình thức vận động', 'cơ học', 'vật lý',
      'hóa học', 'sinh học', 'xã hội', 'đứng im', 'đứng yên', 'tự thân vận động', 'tuyệt đối', 'tương đối',
    ],
    core_points: [
      'Vận động là phương thức tồn tại của vật chất, là thuộc tính cố hữu của vật chất; bao gồm mọi sự thay đổi và mọi quá trình diễn ra trong vũ trụ (Ph. Ăngghen).',
      'Vận động là tự thân vận động (nguồn gốc do mâu thuẫn bên trong sự vật), là tuyệt đối, vĩnh viễn.',
      '5 hình thức vận động cơ bản (từ thấp đến cao): Cơ học → Vật lý → Hóa học → Sinh học → Xã hội. Hình thức cao bao hàm hình thức thấp nhưng không thể quy hình thức cao về hình thức thấp.',
      'Đứng im là trạng thái đặc biệt của vận động (vận động trong thăng bằng, sự vật còn là nó chưa chuyển hóa thành cái khác). Đứng im là tương đối, tạm thời, chỉ xảy ra trong một quan hệ nhất định.',
    ],
    exam_tip: 'Vận động = Tuyệt đối, vĩnh viễn. Đứng im = Tương đối, tạm thời. Hình thức vận động cao nhất là Vận động xã hội.',
  },
  {
    id: 'ch2_khong_gian_thoi_gian',
    chapter: 'CH2',
    title: 'Không gian, Thời gian & Tính thống nhất vật chất của thế giới',
    reference: 'Chương 2, Mục I.1.4 & I.1.5 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'không gian', 'thời gian', 'hình thức tồn tại của vật chất', 'ba chiều', 'một chiều',
      'thống nhất vật chất của thế giới', 'tính thống nhất của thế giới', 'thế giới thống nhất ở tính vật chất',
    ],
    core_points: [
      'Không gian và thời gian là những hình thức tồn tại của vật chất vận động, mang tính khách quan, vĩnh cửu và vô tận.',
      'Không gian có 3 chiều (dài, rộng, cao); thời gian có 1 chiều (từ quá khứ → hiện tại → tương lai, không thể đảo ngược). Không có vật chất nào tồn tại ngoài không gian, thời gian và ngược lại.',
      'Tính thống nhất vật chất của thế giới: Chỉ có một thế giới duy nhất là thế giới vật chất; mọi bộ phận của thế giới đều liên hệ, chuyển hóa lẫn nhau và tồn tại vĩnh viễn.',
    ],
    exam_tip: 'Phân biệt chính xác: "Vận động" là PHƯƠNG THỨC tồn tại của vật chất; còn "Không gian và Thời gian" là HÌNH THỨC tồn tại của vật chất!',
  },
  {
    id: 'ch2_nguon_goc_y_thuc',
    chapter: 'CH2',
    title: 'Nguồn gốc Tự nhiên và Nguồn gốc Xã hội của Ý thức',
    reference: 'Chương 2, Mục I.2.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nguồn gốc của ý thức', 'nguồn gốc tự nhiên', 'nguồn gốc xã hội của ý thức', 'bộ óc người',
      'thuộc tính phản ánh', 'phản ánh năng động', 'lao động', 'ngôn ngữ', 'vỏ vật chất của tư duy',
      'quyết định trực tiếp sự ra đời của ý thức',
    ],
    core_points: [
      'Ý thức ra đời từ 2 nguồn gốc: Nguồn gốc tự nhiên (điều kiện cần) và Nguồn gốc xã hội (điều kiện đủ, quyết định trực tiếp).',
      'Nguồn gốc tự nhiên gồm 2 yếu tố: (1) Bộ óc người (dạng vật chất có tổ chức cao nhất) và (2) Thế giới khách quan tác động lên bộ óc tạo ra quá trình phản ánh năng động, sáng tạo.',
      'Nguồn gốc xã hội gồm 2 yếu tố: (1) Lao động (yếu tố quan trọng nhất, trực tiếp sáng tạo ra con người và ý thức) và (2) Ngôn ngữ ("vỏ vật chất của tư duy", hệ thống tín hiệu thứ hai giúp khái quát và truyền đạt tư duy).',
    ],
    exam_tip: 'Bẫy rất hay gặp: Tự nhiên = Bộ óc + Thế giới khách quan. Xã hội = Lao động + Ngôn ngữ. Nguồn gốc XÃ HỘI (trực tiếp là LAO ĐỘNG) quyết định sự ra đời của ý thức.',
  },
  {
    id: 'ch2_ban_chat_ket_cau_y_thuc',
    chapter: 'CH2',
    title: 'Bản chất và Kết cấu của Ý thức',
    reference: 'Chương 2, Mục I.2.2 & I.2.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'bản chất của ý thức', 'hình ảnh chủ quan của thế giới khách quan', 'tính năng động sáng tạo',
      'kết cấu của ý thức', 'tri thức', 'tình cảm', 'ý chí', 'tự ý thức', 'tiềm thức', 'vô thức',
      'yếu tố quan trọng nhất của ý thức', 'trí tuệ nhân tạo',
    ],
    core_points: [
      'Bản chất của ý thức: Là "hình ảnh chủ quan của thế giới khách quan", là quá trình phản ánh tích cực, tự giác, năng động và sáng tạo thế giới khách quan vào bộ óc người; mang bản chất xã hội.',
      'Kết cấu theo chiều ngang gồm: Tri thức (yếu tố cơ bản, cốt lõi, quan trọng nhất — phương thức tồn tại của ý thức), Tình cảm, Niềm tin và Ý chí.',
      'Kết cấu theo chiều sâu (các cấp độ) gồm: Tự ý thức, Tiềm thức và Vô thức.',
      'Trí tuệ nhân tạo (AI) chỉ là công cụ mô phỏng xử lý thông tin do con người tạo ra, không có ý thức xã hội tự thân như con người.',
    ],
    exam_tip: 'Trong kết cấu của ý thức, "Tri thức" luôn là yếu tố cơ bản và quan trọng nhất (không có tri thức thì không thể có ý thức).',
  },
  {
    id: 'ch2_quan_he_vc_yt',
    chapter: 'CH2',
    title: 'Mối quan hệ biện chứng giữa Vật chất và Ý thức',
    reference: 'Chương 2, Mục I.3.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'mối quan hệ giữa vật chất và ý thức', 'vật chất quyết định ý thức', 'ý thức tác động trở lại',
      'nguyên tắc khách quan', 'tôn trọng tính khách quan', 'phát huy tính năng động chủ quan',
      'chủ quan duy ý chí', 'thụ động ỷ lại', 'thông qua hoạt động thực tiễn',
    ],
    core_points: [
      'Vật chất quyết định ý thức ở 4 phương diện: quyết định nguồn gốc, nội dung, bản chất và sự vận động, biến đổi của ý thức.',
      'Ý thức có tính độc lập tương đối và tác động trở lại vật chất (theo 2 chiều: tích cực thúc đẩy nếu phản ánh đúng, hoặc tiêu cực kìm hãm nếu sai lệch) — nhưng sự tác động đó PHẢI thông qua hoạt động thực tiễn của con người.',
      'Ý nghĩa phương pháp luận: "Tôn trọng tính khách quan kết hợp phát huy tính năng động chủ quan"; chống 2 bệnh: chủ quan duy ý chí (tuyệt đối hóa ý thức) và bảo thủ, thụ động, ỷ lại (xem nhẹ vai trò ý thức).',
    ],
    exam_tip: 'Ý thức KHÔNG tự mình làm thay đổi vật chất mà phải thông qua "hoạt động thực tiễn của con người".',
  },
  {
    id: 'ch2_nguyen_ly_mlhpb',
    chapter: 'CH2',
    title: 'Nguyên lý về Mối liên hệ phổ biến',
    reference: 'Chương 2, Mục II.2.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'mối liên hệ phổ biến', 'nguyên lý về mối liên hệ', 'quan điểm toàn diện', 'quan điểm lịch sử - cụ thể',
      'lịch sử cụ thể', 'phiến diện', 'chiết trung', 'ngụy biện', 'tính khách quan', 'tính phổ biến', 'tính đa dạng',
    ],
    core_points: [
      'Mối liên hệ dùng để chỉ sự quy định, tác động và chuyển hóa lẫn nhau giữa các sự vật, hiện tượng hay giữa các mặt, các yếu tố bên trong một sự vật.',
      '3 tính chất của mối liên hệ phổ biến: (1) Tính khách quan (vốn có của sự vật, không phụ thuộc ý muốn chủ quan); (2) Tính phổ biến (diễn ra ở mọi lĩnh vực tự nhiên, xã hội, tư duy); (3) Tính đa dạng, phong phú (bên trong/bên ngoài, chủ yếu/thứ yếu, trực tiếp/gián tiếp...).',
      'Ý nghĩa phương pháp luận: Rút ra **Nguyên tắc toàn diện** (xem xét nhiều mặt, có trọng tâm trọng điểm; chống phiến diện, chiết trung, ngụy biện) và **Nguyên tắc lịch sử - cụ thể** (đặt sự vật trong không gian, thời gian, điều kiện cụ thể).',
    ],
    exam_tip: 'Từ Nguyên lý mối liên hệ phổ biến rút ra Quan điểm TOÀN DIỆN (chống phiến diện, chiết trung, ngụy biện) và LỊCH SỬ - CỤ THỂ.',
  },
  {
    id: 'ch2_nguyen_ly_phat_trien',
    chapter: 'CH2',
    title: 'Nguyên lý về Sự phát triển',
    reference: 'Chương 2, Mục II.2.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nguyên lý về sự phát triển', 'sự phát triển', 'quan điểm phát triển', 'từ thấp đến cao',
      'đơn giản đến phức tạp', 'kém hoàn thiện đến hoàn thiện', 'tính kế thừa', 'bảo thủ trì trệ',
      'định kiến', 'phát triển là khuynh hướng',
    ],
    core_points: [
      'Phát triển là quá trình vận động theo khuynh hướng đi lên từ thấp đến cao, từ đơn giản đến phức tạp, từ kém hoàn thiện đến hoàn thiện hơn (không phải mọi vận động đều là phát triển).',
      '4 tính chất của sự phát triển: Tính khách quan (nguồn gốc do mâu thuẫn bên trong); Tính phổ biến; Tính kế thừa (giữ lại yếu tố tích cực của cái cũ); Tính đa dạng, phong phú.',
      'Ý nghĩa phương pháp luận: Rút ra **Nguyên tắc phát triển** — xem xét sự vật trong xu hướng vận động tương lai, ủng hộ cái mới hợp quy luật, chống tư tưởng bảo thủ, trì trệ, định kiến.',
    ],
    exam_tip: 'Phân biệt: Vận động là mọi sự biến đổi nói chung; Phát triển chỉ là khuynh hướng vận động ĐI LÊN (có kế thừa, có bước thụt lùi tạm thời theo đường xoáy ốc).',
  },
  {
    id: 'ch2_cai_rieng_cai_chung',
    chapter: 'CH2',
    title: 'Cặp phạm trù Cái riêng – Cái chung – Cái đơn nhất',
    reference: 'Chương 2, Mục II.3.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'cái riêng', 'cái chung', 'cái đơn nhất', 'chỉ tồn tại trong cái riêng', 'phong phú hơn',
      'sâu sắc hơn', 'chuyển hóa thành cái chung',
    ],
    core_points: [
      'Cái riêng: chỉ một sự vật, hiện tượng, quá trình riêng lẻ nhất định. Cái chung: chỉ những mặt, thuộc tính lặp lại ở nhiều cái riêng. Cái đơn nhất: chỉ những đặc điểm chỉ có ở một cái riêng mà không lặp lại ở cái riêng khác.',
      'Quan hệ biện chứng: Cái chung chỉ tồn tại trong cái riêng, thông qua cái riêng mà biểu hiện; cái riêng chỉ tồn tại trong mối liên hệ dẫn đến cái chung.',
      'Cái riêng toàn bộ, phong phú hơn cái chung; cái chung bộ phận nhưng sâu sắc, bản chất hơn cái riêng. Cái đơn nhất và cái chung có thể chuyển hóa cho nhau trong quá trình phát triển.',
    ],
    exam_tip: 'Cái riêng = Cái chung + Cái đơn nhất. Không có cái chung tồn tại lơ lửng bên ngoài cái riêng!',
  },
  {
    id: 'ch2_nguyen_nhan_ket_qua',
    chapter: 'CH2',
    title: 'Cặp phạm trù Nguyên nhân – Kết quả',
    reference: 'Chương 2, Mục II.3.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nguyên nhân', 'kết quả', 'nguyên cớ', 'điều kiện', 'nhân quả', 'có trước về mặt thời gian',
      'tác động lẫn nhau', 'một nguyên nhân có thể sinh ra nhiều kết quả',
    ],
    core_points: [
      'Nguyên nhân là sự tác động lẫn nhau giữa các mặt trong một sự vật hoặc giữa các sự vật với nhau gây ra một sự biến đổi nhất định (kết quả).',
      'Phân biệt Nguyên nhân với Nguyên cớ (chỉ là cái bề ngoài, ngẫu nhiên, không sinh ra kết quả) và Điều kiện (yếu tố giúp nguyên nhân phát huy tác dụng).',
      'Nguyên nhân luôn có trước kết quả về thời gian, nhưng không phải cứ cái gì có trước cũng là nguyên nhân (ví dụ ngày có trước đêm không phải nguyên nhân sinh ra đêm). Một nguyên nhân có thể sinh nhiều kết quả và ngược lại; nguyên nhân và kết quả có thể chuyển hóa thành chuỗi nhân quả vô tận.',
    ],
    exam_tip: 'Bẫy kinh điển: "Có trước về thời gian" là điều kiện cần, NHƯNG phải có "sự tác động sản sinh ra nhau" mới là quan hệ nhân quả!',
  },
  {
    id: 'ch2_tat_nhien_ngau_nhien',
    chapter: 'CH2',
    title: 'Cặp phạm trù Tất nhiên – Ngẫu nhiên',
    reference: 'Chương 2, Mục II.3.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'tất nhiên', 'ngẫu nhiên', 'nguyên nhân bên trong', 'nguyên nhân bên ngoài',
      'vạch đường đi cho mình thông qua', 'ngẫu nhiên là hình thức biểu hiện',
    ],
    core_points: [
      'Tất nhiên là cái do mối liên hệ bản chất, nguyên nhân cơ bản bên trong sự vật quy định và trong điều kiện nhất định phải xảy ra đúng như thế.',
      'Ngẫu nhiên là cái do nguyên nhân bên ngoài, sự ngẫu hợp của nhiều hoàn cảnh quy định, có thể xảy ra hoặc không xảy ra.',
      'Quan hệ biện chứng: Tất nhiên bao giờ cũng vạch đường đi cho mình thông qua vô số cái ngẫu nhiên; còn ngẫu nhiên là hình thức biểu hiện và bổ sung cho tất nhiên. Ranh giới giữa chúng là tương đối.',
    ],
    exam_tip: 'Trong hoạt động thực tiễn phải dựa vào cái TẤT NHIÊN (bản chất), nhưng đồng thời phải có phương án dự phòng cho cái NGẪU NHIÊN.',
  },
  {
    id: 'ch2_noi_dung_hinh_thuc',
    chapter: 'CH2',
    title: 'Cặp phạm trù Nội dung – Hình thức',
    reference: 'Chương 2, Mục II.3.4 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nội dung', 'hình thức', 'nội dung quyết định hình thức', 'hình thức tác động trở lại',
      'tổng hợp tất cả những mặt', 'phương thức tồn tại và phát triển',
    ],
    core_points: [
      'Nội dung là tổng hợp tất cả những mặt, yếu tố, quá trình tạo nên sự vật. Hình thức là phương thức tồn tại và phát triển của sự vật, là hệ thống các mối liên hệ tương đối bền vững giữa các yếu tố của nội dung.',
      'Nội dung và hình thức thống nhất gắn bó chặt chẽ, nhưng không phải lúc nào cũng hoàn toàn phù hợp nhau (một nội dung có thể biểu hiện qua nhiều hình thức và ngược lại).',
      'Nội dung giữ vai trò quyết định hình thức (nội dung biến đổi trước, hình thức biến đổi chậm hơn). Hình thức có tính độc lập tương đối, tác động trở lại thúc đẩy (nếu phù hợp) hoặc kìm hãm (nếu lạc hậu) sự phát triển của nội dung.',
    ],
    exam_tip: 'Nội dung biến đổi trước và quyết định hình thức; chống chủ nghĩa hình thức (chỉ chú trọng bề ngoài mà xem nhẹ nội dung).',
  },
  {
    id: 'ch2_ban_chat_hien_tuong',
    chapter: 'CH2',
    title: 'Cặp phạm trù Bản chất – Hiện tượng',
    reference: 'Chương 2, Mục II.3.5 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'bản chất', 'hiện tượng', 'giả tượng', 'bản chất bộc lộ qua hiện tượng',
      'hiện tượng phong phú', 'bản chất sâu sắc', 'tương đối ổn định',
    ],
    core_points: [
      'Bản chất là tổng hợp tất cả những mặt, mối liên hệ tất nhiên, tương đối ổn định ở bên trong sự vật, quy định sự vận động và phát triển của sự vật.',
      'Hiện tượng là sự biểu hiện ra bên ngoài của những mặt, mối liên hệ thuộc bản chất trong điều kiện xác định.',
      'Bản chất bao giờ cũng bộc lộ qua hiện tượng; hiện tượng nào cũng biểu hiện bản chất ở mức độ nhất định (kể cả giả tượng là sự phản ánh xuyên tạc bản chất). Bản chất sâu sắc, ổn định hơn; hiện tượng phong phú, dễ biến đổi hơn.',
    ],
    exam_tip: 'Nhận thức không được dừng lại ở hiện tượng bề ngoài mà phải đi sâu tìm ra BẢN CHẤT bên trong sự vật.',
  },
  {
    id: 'ch2_kha_nang_hien_thuc',
    chapter: 'CH2',
    title: 'Cặp phạm trù Khả năng – Hiện thực',
    reference: 'Chương 2, Mục II.3.6 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'khả năng', 'hiện thực', 'chưa xuất hiện', 'đã tồn tại trên thực tế', 'khả năng thực tế',
      'khả năng tất nhiên', 'điều kiện chủ quan',
    ],
    core_points: [
      'Hiện thực là những gì hiện có, hiện đang tồn tại thực sự (bao gồm cả hiện thực vật chất và hiện thực tinh thần). Khả năng là cái hiện chưa có, nhưng sẽ tới, sẽ có khi có điều kiện thích hợp.',
      'Khả năng và hiện thực tồn tại thống nhất và chuyển hóa cho nhau: trong cùng một sự vật có thể tồn tại nhiều khả năng khác nhau (khả năng tất nhiên, ngẫu nhiên, gần, xa...).',
      'Trong xã hội, để biến khả năng thành hiện thực, ngoài điều kiện khách quan thì hoạt động có ý thức của con người (nhân tố chủ quan) giữ vai trò cực kỳ quan trọng.',
    ],
    exam_tip: 'Hoạt động thực tiễn phải dựa vào HIỆN THỰC trước hết, không được lấy KHẢ NĂNG thay cho hiện thực.',
  },
  {
    id: 'ch2_ql_luong_chat',
    chapter: 'CH2',
    title: 'Quy luật Lượng – Chất (Cách thức của sự phát triển)',
    reference: 'Chương 2, Mục II.4.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'lượng', 'chất', 'quy luật lượng', 'độ', 'điểm nút', 'bước nhảy', 'cách thức của sự phát triển',
      'tả khuynh', 'hữu khuynh', 'nóng vội', 'bảo thủ', 'tích lũy về lượng', 'chuyển hóa từ những thay đổi về lượng',
    ],
    core_points: [
      'Vị trí: Quy luật chuyển hóa từ những thay đổi về lượng thành những thay đổi về chất và ngược lại chỉ ra **CÁCH THỨC** chung nhất của sự vận động, phát triển.',
      'Chất là tính quy định khách quan vốn có làm sự vật là nó (phân biệt với cái khác). Lượng biểu thị quy mô, trình độ, tốc độ, số lượng. **Độ** là khoảng giới hạn mà sự thay đổi về lượng chưa làm thay đổi căn bản về chất.',
      '**Điểm nút** là giới hạn mà tại đó sự thay đổi về lượng đủ làm thay đổi về chất. **Bước nhảy** là giai đoạn chuyển hóa cơ bản về chất của sự vật.',
      'Ý nghĩa phương pháp luận: Phải tích lũy đủ về lượng mới thực hiện bước nhảy về chất; chống bệnh **tả khuynh** (nóng vội, đốt cháy giai đoạn khi chưa đủ lượng) và bệnh **hữu khuynh** (bảo thủ, do dự không dám thực hiện bước nhảy khi lượng đã đủ).',
    ],
    exam_tip: 'Lượng – Chất = CÁCH THỨC phát triển. Nóng vội chưa đủ lượng = Tả khuynh. Đủ lượng mà không dám nhảy = Hữu khuynh.',
  },
  {
    id: 'ch2_ql_mau_thuan',
    chapter: 'CH2',
    title: 'Quy luật Mâu thuẫn (Nguồn gốc, Động lực của sự phát triển)',
    reference: 'Chương 2, Mục II.4.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'mâu thuẫn', 'thống nhất và đấu tranh', 'các mặt đối lập', 'nguồn gốc của sự phát triển',
      'động lực của sự phát triển', 'hạt nhân của phép biện chứng', 'mâu thuẫn biện chứng',
      'mâu thuẫn cơ bản', 'mâu thuẫn chủ yếu', 'mâu thuẫn đối kháng', 'điều hòa mâu thuẫn',
    ],
    core_points: [
      'Vị trí: Quy luật thống nhất và đấu tranh của các mặt đối lập là **HẠT NHÂN** của phép biện chứng duy vật, chỉ ra **NGUỒN GỐC, ĐỘNG LỰC** bên trong của mọi sự vận động và phát triển.',
      'Mâu thuẫn biện chứng là sự liên hệ, tác động vừa thống nhất, vừa đấu tranh, vừa chuyển hóa lẫn nhau giữa các mặt đối lập.',
      'Sự **thống nhất** của các mặt đối lập là tương đối, tạm thời (gắn với đứng im); sự **đấu tranh** của các mặt đối lập là tuyệt đối (gắn với vận động tuyệt đối).',
      'Mâu thuẫn chỉ được giải quyết thông qua đấu tranh của các mặt đối lập, KHÔNG bằng con đường điều hòa mâu thuẫn.',
    ],
    exam_tip: 'Mâu thuẫn = HẠT NHÂN phép biện chứng = NGUỒN GỐC & ĐỘNG LỰC phát triển. Thống nhất là TƯƠNG ĐỐI, Đấu tranh là TUYỆT ĐỐI.',
  },
  {
    id: 'ch2_ql_phu_dinh',
    chapter: 'CH2',
    title: 'Quy luật Phủ định của phủ định (Khuynh hướng của sự phát triển)',
    reference: 'Chương 2, Mục II.4.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'phủ định', 'phủ định biện chứng', 'phủ định của phủ định', 'khuynh hướng của sự phát triển',
      'đường xoáy ốc', 'tính kế thừa', 'tự phủ định', 'phủ định siêu hình', 'lặp lại cái cũ trên cơ sở cao hơn',
    ],
    core_points: [
      'Vị trí: Quy luật phủ định của phủ định chỉ ra **KHUYNH HƯỚNG** (đi lên), hình thức (đường xoáy ốc) và kết quả của sự phát triển.',
      'Phủ định biện chứng có 2 đặc trưng cơ bản: **Tính khách quan** (tự phủ định do mâu thuẫn bên trong) và **Tính kế thừa** (lọc bỏ cái lạc hậu, giữ lại và cải biến yếu tố tích cực của cái cũ — đối lập với phủ định siêu hình xóa sạch trơn).',
      'Qua ít nhất 2 lần phủ định biện chứng, sự vật hoàn thành một chu kỳ phát triển: dường như quay lại điểm xuất phát ban đầu nhưng trên cơ sở cao hơn, tạo thành **đường xoáy ốc** (không phải đường thẳng hay vòng tròn khép kín).',
    ],
    exam_tip: 'Nhớ bộ ba Quy luật: Lượng-Chất = CÁCH THỨC; Mâu thuẫn = NGUỒN GỐC, ĐỘNG LỰC; Phủ định của phủ định = KHUYNH HƯỚNG (đường xoáy ốc).',
  },
  {
    id: 'ch2_ly_luan_nhan_thuc',
    chapter: 'CH2',
    title: 'Lý luận Nhận thức: Thực tiễn, 2 Giai đoạn Nhận thức & Chân lý',
    reference: 'Chương 2, Mục III.1 – III.4 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'thực tiễn', 'sản xuất vật chất', 'chính trị - xã hội', 'thực nghiệm khoa học',
      'tiêu chuẩn của chân lý', 'nhận thức cảm tính', 'nhận thức lý tính', 'cảm giác', 'tri giác',
      'biểu tượng', 'khái niệm', 'phán đoán', 'suy lý', 'trực quan sinh động', 'tư duy trừu tượng',
      'chân lý', 'chân lý khách quan', 'chân lý tương đối', 'chân lý tuyệt đối', 'chân lý cụ thể',
    ],
    core_points: [
      'Thực tiễn là toàn bộ hoạt động vật chất - cảm tính, có tính lịch sử - xã hội của con người nhằm cải tạo tự nhiên và xã hội. Có 3 hình thức cơ bản: (1) Hoạt động sản xuất vật chất (cơ bản, quyết định nhất); (2) Hoạt động chính trị - xã hội; (3) Hoạt động thực nghiệm khoa học.',
      'Vai trò của thực tiễn: Là **cơ sở, động lực, mục đích** của nhận thức và là **tiêu chuẩn duy nhất để kiểm tra chân lý** (mang tính vừa tuyệt đối vừa tương đối).',
      'Con đường biện chứng của nhận thức (V.I. Lênin): "Từ trực quan sinh động đến tư duy trừu tượng, và từ tư duy trừu tượng đến thực tiễn".',
      'Nhận thức cảm tính gồm 3 hình thức: Cảm giác → Tri giác → Biểu tượng. Nhận thức lý tính gồm 3 hình thức: Khái niệm → Phán đoán → Suy lý (Suy luận).',
      'Chân lý là tri thức phù hợp với hiện thực khách quan và được thực tiễn kiểm nghiệm; có các tính chất: tính khách quan, tính tương đối & tuyệt đối, và tính cụ thể.',
    ],
    exam_tip: 'Cảm tính = Cảm giác, Tri giác, Biểu tượng. Lý tính = Khái niệm, Phán đoán, Suy lý. Thực tiễn cơ bản nhất = Sản xuất vật chất.',
  },

  // ======================== CHƯƠNG 3 ========================
  {
    id: 'ch3_san_xuat_vat_chat',
    chapter: 'CH3',
    title: 'Sản xuất vật chất & Phương thức sản xuất',
    reference: 'Chương 3, Mục I.1 & I.2.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'sản xuất vật chất', 'cơ sở của sự tồn tại và phát triển xã hội', 'phương thức sản xuất',
      'cách thức con người tiến hành quá trình sản xuất', 'đời sống vật chất',
    ],
    core_points: [
      'Sản xuất vật chất là quá trình con người sử dụng công cụ lao động tác động trực tiếp hoặc gián tiếp vào tự nhiên, cải biến các dạng vật chất để tạo ra của cải thỏa mãn nhu cầu tồn tại và phát triển.',
      'Sản xuất vật chất là **cơ sở của sự tồn tại và phát triển xã hội loài người** (tiền đề của mọi hoạt động lịch sử, làm nảy sinh các quan hệ xã hội và cải biến chính bản thân con người).',
      'Phương thức sản xuất là cách thức con người tiến hành quá trình sản xuất vật chất ở những giai đoạn lịch sử nhất định, là sự thống nhất biện chứng giữa **Lực lượng sản xuất** và **Quan hệ sản xuất**.',
    ],
    exam_tip: 'Phương thức sản xuất = Lực lượng sản xuất (mặt tự nhiên - kỹ thuật) + Quan hệ sản xuất (mặt kinh tế - xã hội).',
  },
  {
    id: 'ch3_llsx_qhsx',
    chapter: 'CH3',
    title: 'Lực lượng sản xuất, Quan hệ sản xuất & Quy luật QHSX phù hợp LLSX',
    reference: 'Chương 3, Mục I.2.1 & I.2.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'lực lượng sản xuất', 'người lao động', 'tư liệu sản xuất', 'đối tượng lao động', 'tư liệu lao động',
      'công cụ lao động', 'khoa học trở thành lực lượng sản xuất trực tiếp', 'quan hệ sản xuất',
      'sở hữu về tư liệu sản xuất', 'tổ chức quản lý', 'phân phối sản phẩm', 'phù hợp với trình độ phát triển',
    ],
    core_points: [
      'Lực lượng sản xuất (LLSX) gồm 2 yếu tố: **Người lao động** (nhân tố hàng đầu, giữ vai trò quyết định nhất) và **Tư liệu sản xuất** (gồm Đối tượng lao động + Tư liệu lao động, trong đó **Công cụ lao động** là yếu tố động nhất, cách mạng nhất). Ngày nay, khoa học công nghệ đã trở thành LLSX trực tiếp.',
      'Quan hệ sản xuất (QHSX) là quan hệ kinh tế - vật chất giữa người với người trong sản xuất, gồm 3 mặt: (1) Quan hệ sở hữu đối với TLSX (**cơ bản, quyết định nhất**); (2) Quan hệ tổ chức, quản lý sản xuất; (3) Quan hệ phân phối sản phẩm lao động.',
      'Quy luật cơ bản nhất của sự vận động, phát triển xã hội: **LLSX quyết định QHSX** (LLSX là nội dung, biến đổi nhanh hơn; QHSX là hình thức, tương đối ổn định). **QHSX tác động trở lại LLSX**: thúc đẩy nếu phù hợp, kìm hãm nếu lạc hậu hoặc vượt trước giả tạo.',
    ],
    exam_tip: 'Phân biệt 2 bẫy kinh điển: Trong LLSX, yếu tố QUYẾT ĐỊNH NHẤT là "Người lao động", còn yếu tố NĂNG ĐỘNG/CÁCH MẠNG NHẤT là "Công cụ lao động". Trong QHSX, mặt cơ bản nhất là "Quan hệ sở hữu TLSX".',
  },
  {
    id: 'ch3_csht_kttt',
    chapter: 'CH3',
    title: 'Cơ sở hạ tầng & Kiến trúc thượng tầng',
    reference: 'Chương 3, Mục I.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'cơ sở hạ tầng', 'kiến trúc thượng tầng', 'cơ cấu kinh tế của xã hội', 'quan hệ sản xuất thống trị',
      'quan hệ sản xuất tàn dư', 'quan hệ sản xuất mầm mống', 'thiết chế xã hội tương ứng',
      'nhà nước có vai trò mạnh nhất',
    ],
    core_points: [
      'Cơ sở hạ tầng (CSHT) KHÔNG phải là đường sá, cầu cống, điện lực — mà là **toàn bộ những quan hệ sản xuất** của một xã hội trong sự vận động hiện thực, hợp thành **cơ cấu kinh tế** của xã hội đó (gồm QHSX thống trị [đặc trưng], QHSX tàn dư và QHSX mầm mống).',
      'Kiến trúc thượng tầng (KTTT) là toàn bộ hệ thống kết cấu các hình thái ý thức xã hội (chính trị, pháp quyền, đạo đức, tôn giáo, nghệ thuật, triết học...) cùng với các thiết chế chính trị - xã hội tương ứng (nhà nước, đảng phái, giáo hội, đoàn thể...) được hình thành trên một CSHT nhất định. **Nhà nước** là yếu tố có quyền lực tác động mạnh nhất.',
      'Quy luật: **CSHT quyết định KTTT** (kinh tế quyết định chính trị). **KTTT có tính độc lập tương đối và tác động trở lại CSHT** (bảo vệ, củng cố CSHT sinh ra nó; thúc đẩy hoặc kìm hãm kinh tế).',
    ],
    exam_tip: 'Bẫy cực phổ biến: Cơ sở hạ tầng trong Triết học = Toàn bộ các QUAN HỆ SẢN XUẤT hợp thành cơ cấu kinh tế (tuyệt đối không nhầm với hạ tầng kỹ thuật cầu đường!).',
  },
  {
    id: 'ch3_htktxh',
    chapter: 'CH3',
    title: 'Học thuyết Hình thái Kinh tế - Xã hội & Quá trình Lịch sử - Tự nhiên',
    reference: 'Chương 3, Mục I.4 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'hình thái kinh tế - xã hội', 'hình thái kinh tế xã hội', 'quá trình lịch sử - tự nhiên',
      'quá trình lịch sử tự nhiên', 'bỏ qua chế độ tư bản chủ nghĩa', '5 hình thái', 'cộng sản nguyên thủy',
    ],
    core_points: [
      'Hình thái kinh tế - xã hội là phạm trù cơ bản của CNDVLS chỉ xã hội ở từng nấc thang lịch sử nhất định với 3 yếu tố cấu thành: **Lực lượng sản xuất** (nền tảng vật chất), **Quan hệ sản xuất (CSHT)** (bộ khung kinh tế), và **Kiến trúc thượng tầng**.',
      'Sự phát triển thay thế nhau của các hình thái KT-XH (CSNT → CHNL → Phong kiến → TBCN → CSCN) là một **quá trình lịch sử - tự nhiên** vì tuân theo các quy luật khách quan, không phụ thuộc ý muốn chủ quan.',
      'Tính lịch sử - tự nhiên bao hàm cả sự phát triển tuần tự lẫn **phát triển "bỏ qua"** một hay vài hình thái KT-XH nhất định do đặc thù lịch sử (như Việt Nam quá độ lên CNXH bỏ qua chế độ TBCN nhưng vẫn kế thừa thành tựu khoa học, kinh tế của nhân loại).',
    ],
    exam_tip: '3 trụ cột của Hình thái KT-XH: LLSX + QHSX (CSHT) + KTTT. "Bỏ qua chế độ TBCN" là bỏ qua việc xác lập vị trí thống trị của QHSX và KTTT tư bản chủ nghĩa, không bỏ qua thành tựu LLSX.',
  },
  {
    id: 'ch3_giai_cap_dau_tranh',
    chapter: 'CH3',
    title: 'Giai cấp và Đấu tranh Giai cấp',
    reference: 'Chương 3, Mục II.1 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'giai cấp', 'định nghĩa giai cấp', 'nguồn gốc giai cấp', 'chế độ tư hữu', 'đấu tranh giai cấp',
      'động lực trực tiếp của lịch sử', 'đỉnh cao của đấu tranh giai cấp', 'sở hữu tư liệu sản xuất',
    ],
    core_points: [
      'Theo định nghĩa của V.I. Lênin ("Sáng kiến vĩ đại", 1919): Giai cấp là những tập đoàn người to lớn khác nhau về 4 đặc trưng: địa vị trong hệ thống sản xuất, **quan hệ đối với tư liệu sản xuất (đặc trưng cơ bản, quyết định nhất)**, vai trò trong tổ chức lao động xã hội, và cách thức/quy mô hưởng thụ của cải.',
      'Nguồn gốc sâu xa của giai cấp: Sự phát triển của LLSX làm năng suất lao động tăng, xuất hiện của cải dư thừa. Nguồn gốc trực tiếp: **Sự xuất hiện chế độ tư hữu về tư liệu sản xuất**.',
      'Đấu tranh giai cấp là động lực trực tiếp, quan trọng của sự phát triển trong xã hội có giai cấp đối kháng; đỉnh cao của đấu tranh giai cấp là **Cách mạng xã hội**.',
    ],
    exam_tip: 'Nguồn gốc sâu xa của giai cấp = LLSX phát triển. Nguồn gốc trực tiếp = Chế độ tư hữu về TLSX. Đặc trưng cơ bản nhất phân biệt giai cấp = Khác nhau về sở hữu TLSX.',
  },
  {
    id: 'ch3_dan_toc',
    chapter: 'CH3',
    title: 'Dân tộc & Quan hệ Giai cấp – Dân tộc – Nhân loại',
    reference: 'Chương 3, Mục II.2 & II.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'dân tộc', 'thị tộc', 'bộ lạc', 'bộ tộc', 'cộng đồng người', 'nhân loại', 'lợi ích giai cấp',
      'lợi ích dân tộc', 'lợi ích nhân loại',
    ],
    core_points: [
      'Các hình thức cộng đồng người trong lịch sử phát triển từ thấp đến cao: **Thị tộc → Bộ lạc → Bộ tộc → Dân tộc**.',
      'Dân tộc là hình thức cộng đồng người ổn định, phát triển cao nhất với các đặc trưng: chung lãnh thổ, chung đời sống kinh tế, chung ngôn ngữ, chung nền văn hóa & tâm lý, và chung một nhà nước.',
      'Ở phương Tây, dân tộc hình thành gắn với sự ra đời của CNTB; ở phương Đông (trong đó có Việt Nam), dân tộc hình thành sớm hơn do nhu cầu trị thủy và chống giặc ngoại xâm.',
      'Quan hệ giai cấp - dân tộc - nhân loại: Trong xã hội có giai cấp, lợi ích giai cấp quyết định xu hướng phát triển dân tộc; vấn đề dân tộc tác động mạnh mẽ lại vấn đề giai cấp; giải phóng giai cấp vô sản gắn liền với giải phóng dân tộc và giải phóng nhân loại.',
    ],
    exam_tip: 'Thứ tự 4 cộng đồng người: Thị tộc → Bộ lạc → Bộ tộc → Dân tộc (cao nhất).',
  },
  {
    id: 'ch3_nha_nuoc_cach_mang',
    chapter: 'CH3',
    title: 'Nhà nước và Cách mạng Xã hội',
    reference: 'Chương 3, Mục III.1 & III.2 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'nhà nước', 'mâu thuẫn giai cấp không thể điều hòa', 'bản chất của nhà nước', 'chức năng thống trị',
      'chức năng xã hội', 'đặc trưng của nhà nước', 'cách mạng xã hội', 'vấn đề cơ bản của mọi cuộc cách mạng',
      'chính quyền nhà nước', 'cải cách xã hội', 'đảo chính', 'tình thế cách mạng', 'chuyên chính vô sản',
    ],
    core_points: [
      'Nguồn gốc nhà nước: Ra đời khi xã hội xuất hiện chế độ tư hữu và **mâu thuẫn giai cấp không thể điều hòa được**. Bản chất nhà nước là công cụ chuyên chính của giai cấp thống trị về kinh tế.',
      '3 đặc trưng cơ bản của nhà nước: (1) Quản lý cư dân trên một vùng lãnh thổ nhất định; (2) Có hệ thống cơ quan quyền lực chuyên nghiệp mang tính cưỡng chế (quân đội, cảnh sát, nhà tù...); (3) Có hệ thống thuế khóa để nuôi bộ máy.',
      'Nhà nước có 2 chức năng cơ bản: Chức năng thống trị chính trị (giai cấp) và Chức năng xã hội (trong đó chức năng thống trị chính trị giữ vai trò quyết định).',
      'Cách mạng xã hội là bước chuyển biến căn bản từ hình thái KT-XH cũ lên hình thái KT-XH mới tiến bộ hơn. **Vấn đề cơ bản của mọi cuộc cách mạng xã hội là vấn đề giành chính quyền nhà nước**.',
    ],
    exam_tip: 'Nhà nước ra đời do "mâu thuẫn giai cấp không thể điều hòa". Vấn đề cơ bản nhất của mọi cuộc cách mạng xã hội = "Giành chính quyền nhà nước".',
  },
  {
    id: 'ch3_ttxh_ytxh',
    chapter: 'CH3',
    title: 'Tồn tại Xã hội, Ý thức Xã hội & Tính Độc lập Tương đối',
    reference: 'Chương 3, Mục IV.1 – IV.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'tồn tại xã hội', 'ý thức xã hội', 'tâm lý xã hội', 'hệ tư tưởng', 'độc lập tương đối',
      'thường lạc hậu hơn', 'vượt trước', 'tính kế thừa của ý thức xã hội', 'hình thái ý thức xã hội',
      'ý thức chính trị', 'ý thức pháp quyền', 'ý thức đạo đức', 'ý thức thẩm mỹ', 'ý thức tôn giáo',
      'điều kiện tự nhiên', 'dân số',
    ],
    core_points: [
      'Tồn tại xã hội là toàn bộ sinh hoạt vật chất và điều kiện sinh hoạt vật chất của xã hội, gồm 3 yếu tố: **Phương thức sản xuất vật chất (cơ bản, quyết định nhất)**, Điều kiện tự nhiên - hoàn cảnh địa lý, và Dân số - mật độ dân số.',
      'Ý thức xã hội là mặt tinh thần của đời sống xã hội; xét theo trình độ phản ánh gồm Ý thức thông thường và Ý thức lý luận; xét theo phương thức phản ánh gồm **Tâm lý xã hội** (tự phát, trực tiếp) và **Hệ tư tưởng** (tự giác, khái quát thành học thuyết bởi nhà tư tưởng).',
      'Tồn tại xã hội quyết định Ý thức xã hội, nhưng Ý thức xã hội có **tính độc lập tương đối** biểu hiện ở 5 điểm: (1) Thường lạc hậu hơn TTXH; (2) Có thể vượt trước TTXH (tư tưởng khoa học tiên tiến); (3) Có tính kế thừa trong phát triển; (4) Các hình thái YTXH tác động qua lại lẫn nhau; (5) YTXH tác động trở lại TTXH.',
    ],
    exam_tip: 'Trong Tồn tại xã hội, yếu tố quyết định nhất là "Phương thức sản xuất vật chất". Nhớ đủ 5 biểu hiện tính độc lập tương đối của YTXH (Lạc hậu – Vượt trước – Kế thừa – Tác động qua lại – Tác động trở lại).',
  },
  {
    id: 'ch3_con_nguoi_qcnd',
    chapter: 'CH3',
    title: 'Triết học về Con người, Tha hóa & Vai trò Quần chúng Nhân dân',
    reference: 'Chương 3, Mục V.1 – V.3 — Giáo trình Triết học Mác - Lênin (Bộ GD&ĐT, 2021)',
    keywords: [
      'con người', 'thực thể sinh học - xã hội', 'bản chất con người', 'tổng hòa các quan hệ xã hội',
      'tha hóa', 'tha hóa lao động', 'giải phóng con người', 'quần chúng nhân dân', 'chủ thể sáng tạo lịch sử',
      'lãnh tụ', 'vĩ nhân', 'cá nhân trong lịch sử',
    ],
    core_points: [
      'Con người là một **thực thể sinh học – xã hội** (mặt sinh học là tiền đề, mặt xã hội giữ vai trò quyết định phân biệt con người với động vật), vừa là sản phẩm của lịch sử vừa là chủ thể sáng tạo ra lịch sử.',
      'Luận điểm kinh điển của C.Mác: "Trong tính hiện thực của nó, **bản chất con người là tổng hòa những quan hệ xã hội**" (không phải bản tính trừu tượng cố hữu bất biến).',
      'Hiện tượng tha hóa con người có thực chất là **tha hóa lao động** (sản phẩm do người lao động tạo ra trở thành lực lượng xa lạ thống trị lại họ dưới chế độ tư hữu).',
      '**Quần chúng nhân dân** là chủ thể sáng tạo chân chính ra lịch sử (quyết định sản xuất vật chất, sáng tạo giá trị văn hóa tinh thần, là động lực của mọi cuộc cách mạng). **Lãnh tụ/vĩ nhân** xuất hiện từ phong trào quần chúng, giữ vai trò định hướng, tổ chức, thúc đẩy (hoặc kìm hãm) tiến trình lịch sử nhưng không thể thay thế quần chúng.',
    ],
    exam_tip: 'Nhớ nguyên văn luận điểm C.Mác: "Bản chất con người là TỔNG HÒA các quan hệ xã hội" (không phải "tổng cộng" hay "tổng số"!).',
  },
];

function normalizeText(str: string): string {
  return (str || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function findMatchingKnowledgeUnits(
  text: string,
  topicName?: string | null,
  chapterTitle?: string | null
): Array<{ unit: KnowledgeUnit; score: number }> {
  const combined = normalizeText(`${text} ${topicName || ''} ${chapterTitle || ''}`);
  const scored: Array<{ unit: KnowledgeUnit; score: number }> = [];

  for (const unit of TEXTBOOK_KNOWLEDGE_UNITS) {
    let score = 0;
    for (const kw of unit.keywords) {
      const nkw = normalizeText(kw);
      if (combined.includes(nkw)) {
        score += nkw.length >= 16 ? 5 : nkw.length >= 10 ? 3 : 1.5;
      }
    }
    if (topicName && normalizeText(unit.title).includes(normalizeText(topicName).slice(0, 12))) {
      score += 2;
    }
    if (score > 0) {
      scored.push({ unit, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

function getFallbackUnitByChapter(chapterTitle?: string | null): KnowledgeUnit {
  const ch = normalizeText(chapterTitle || '');
  if (ch.includes('chương 3') || ch.includes('duy vật lịch sử')) {
    return TEXTBOOK_KNOWLEDGE_UNITS.find((u) => u.id === 'ch3_htktxh') || TEXTBOOK_KNOWLEDGE_UNITS[0];
  }
  if (ch.includes('chương 2') || ch.includes('duy vật biện chứng')) {
    return TEXTBOOK_KNOWLEDGE_UNITS.find((u) => u.id === 'ch2_dinh_nghia_vat_chat') || TEXTBOOK_KNOWLEDGE_UNITS[0];
  }
  return TEXTBOOK_KNOWLEDGE_UNITS.find((u) => u.id === 'ch1_van_de_co_ban') || TEXTBOOK_KNOWLEDGE_UNITS[0];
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
 * Generates a rich, structured, textbook-grounded explanation for any verified Philosophy question.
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

  // 1. Find primary textbook knowledge unit from question stem + correct answer + topic
  const primaryMatches = findMatchingKnowledgeUnits(
    `${content} ${correctOpt?.text || ''}`,
    topicName,
    chapterTitle
  );
  const primaryUnit = primaryMatches[0]?.unit || getFallbackUnitByChapter(chapterTitle);

  // 2. Check if stored explanation has genuine custom author notes (not the old boilerplate string)
  const hasCustomStoredNote =
    Boolean(storedExplanation && storedExplanation.trim().length > 25) &&
    !storedExplanation!.startsWith('Theo đáp án chuẩn trong tài liệu gốc') &&
    !storedExplanation!.startsWith('Đáp án chính thức là');

  // 3. Build verdict summary
  const shuffleNote =
    originalCorrectKey && originalCorrectKey.toUpperCase() !== correctAnswer.toUpperCase()
      ? ` (đã xáo trộn từ đáp án gốc ${originalCorrectKey})`
      : '';

  const isNegativeQuestion = /không đúng|không phải|sai|ngoại trừ|trừ|không thuộc/i.test(content);
  const isAllOfAbove = /cả\s+(a|b|c|3|ba|hai|tất cả)|tất cả các (phương án|ý|đáp án)/i.test(correctOpt?.text || '');

  let verdictSummary = `Đáp án đúng là ${correctAnswer}${shuffleNote}: "${correctOpt?.text || correctAnswer}". `;
  if (hasCustomStoredNote) {
    verdictSummary += storedExplanation!.trim();
  } else if (isAllOfAbove) {
    verdictSummary += `Các phương án thành phần đều phản ánh đúng nội dung cốt lõi về ${primaryUnit.title} trong Giáo trình Triết học Mác - Lênin, nên phương án tổng hợp ${correctAnswer} là đầy đủ và chính xác nhất.`;
  } else if (isNegativeQuestion) {
    verdictSummary += `Câu hỏi yêu cầu tìm nhận định KHÔNG ĐÚNG / ngoại lệ. Đối chiếu với kiến thức chuẩn về ${primaryUnit.title}, phương án ${correctAnswer} mâu thuẫn với quan điểm của giáo trình nên đây là đáp án cần chọn.`;
  } else {
    verdictSummary += `Đây là nhận định chuẩn xác phù hợp trực tiếp với kiến thức về "${primaryUnit.title}" trong Giáo trình Triết học Mác - Lênin.`;
  }

  // 4. Build personalized analysis of the student's choice (both when RIGHT and when WRONG!)
  let userChoiceAnalysis = '';
  if (selectedOpt) {
    if (isCorrect) {
      userChoiceAnalysis = `Bạn đã chọn đúng phương án ${selectedOpt.key} ("${selectedOpt.text}"). Hãy đọc nhanh các ý trọng tâm từ giáo trình bên dưới để khắc sâu bản chất khái niệm "${primaryUnit.title}" và không bị nhầm khi đề đổi cách hỏi.`;
    } else {
      // Check if the student's chosen distractor maps to a DIFFERENT textbook concept so we can contrast them!
      const wrongMatches = findMatchingKnowledgeUnits(selectedOpt.text, null, null);
      const wrongUnit = wrongMatches[0]?.unit;

      if (wrongUnit && wrongUnit.id !== primaryUnit.id && wrongMatches[0].score >= 3) {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}") — đây chưa phải đáp án đúng vì nội dung này thực chất liên quan đến "${wrongUnit.title}" (${wrongUnit.reference}), trong khi câu hỏi đang kiểm tra kiến thức về "${primaryUnit.title}". Do đó phương án đúng phải là ${correctAnswer} ("${correctOpt?.text || ''}").`;
      } else if (isNegativeQuestion) {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}") — chú ý câu hỏi đang hỏi phương án SAI / KHÔNG PHẢI. Nội dung ở phương án ${selectedOpt.key} lại là nhận định đúng theo giáo trình, còn phương án sai cần chọn là ${correctAnswer} ("${correctOpt?.text || ''}").`;
      } else if (isAllOfAbove) {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}") — phương án này đúng nhưng CHƯA ĐẦY ĐỦ, vì các phương án khác cũng là bộ phận hợp thành của "${primaryUnit.title}". Vì vậy phải chọn phương án bao quát ${correctAnswer}.`;
      } else {
        userChoiceAnalysis = `Bạn chọn ${selectedOpt.key} ("${selectedOpt.text}") — phương án này chưa chính xác hoặc chưa đầy đủ theo chuẩn Giáo trình về "${primaryUnit.title}". Đáp án đúng là ${correctAnswer} ("${correctOpt?.text || ''}"). Hãy xem đối chiếu kiến thức giáo trình ngay bên dưới.`;
      }
    }
  } else if (isCorrect === false) {
    userChoiceAnalysis = `Bạn chưa chọn đáp án cho câu này. Đáp án đúng là ${correctAnswer} ("${correctOpt?.text || ''}"). Hãy xem phần kiến thức nền tảng bên dưới để nắm chắc nội dung "${primaryUnit.title}".`;
  }

  // 5. Textbook points (combine primary unit + any custom note cleanly)
  const textbookPoints = [...primaryUnit.core_points];

  const sourceCitation = sourceNumber && sourceFile
    ? `Nguồn gốc: ${sourceNumber} — ${sourceFile}`
    : sourceFile
      ? `Nguồn gốc: ${sourceFile}`
      : 'Ngân hàng câu hỏi Triết học Mác - Lênin';

  return {
    verdict_summary: verdictSummary,
    user_choice_analysis: userChoiceAnalysis,
    concept_title: primaryUnit.title,
    textbook_reference: primaryUnit.reference,
    textbook_points: textbookPoints,
    exam_tip: primaryUnit.exam_tip,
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
    `[Kiến thức Giáo trình — ${detail.concept_title} (${detail.textbook_reference})]`,
    ...detail.textbook_points.map((p) => `• ${p}`),
    '',
    `Mẹo nhớ: ${detail.exam_tip}`,
  ];
  return lines.join('\n');
}
