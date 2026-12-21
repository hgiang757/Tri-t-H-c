/**
 * Bộ chuyển đổi bảng mã tiếng Việt cũ (TCVN3 / ABC và VNI-Windows) sang Unicode UTF-8 chuẩn.
 * Rất quan trọng để đọc chính xác các tài liệu PDF/DOC/TXT giáo trình Triết học Mác - Lênin cũ.
 */

const TCVN3_MAP: Record<string, string> = {
  'µ': 'à', '¸': 'á', '¶': 'ả', '·': 'ã', '¹': 'ạ',
  '¨': 'ă', '»': 'ằ', '¾': 'ắ', '¼': 'ẳ', '½': 'ẵ', 'Æ': 'ặ',
  '©': 'â', 'Ç': 'ầ', 'Ê': 'ấ', 'È': 'ẩ', 'É': 'ẫ', 'Ë': 'ậ',
  'Ì': 'è', 'Ð': 'é', 'Î': 'ẻ', 'Ï': 'ẽ', 'Ñ': 'ẹ',
  'ª': 'ê', 'Ò': 'ề', 'Õ': 'ế', 'Ó': 'ể', 'Ô': 'ễ', 'Ö': 'ệ',
  '×': 'ì', 'Ý': 'í', 'Ø': 'ỉ', 'Ü': 'ĩ', 'Þ': 'ị',
  'ß': 'ò', 'ã': 'ó', 'á': 'ỏ', 'â': 'õ', 'ä': 'ọ',
  '«': 'ô', 'å': 'ồ', 'è': 'ố', 'æ': 'ổ', 'ç': 'ỗ', 'é': 'ộ',
  '¬': 'ơ', 'ê': 'ờ', 'í': 'ớ', 'ë': 'ở', 'ì': 'ỡ', 'î': 'ợ',
  'ï': 'ù', 'ó': 'ú', 'ñ': 'ủ', 'ò': 'ũ', 'ô': 'ụ',
  '­': 'ư', 'õ': 'ừ', 'ø': 'ứ', 'ö': 'ử', '÷': 'ữ', 'ù': 'ự',
  'ú': 'ỳ', 'ý': 'ý', 'û': 'ỷ', 'ü': 'ỹ', 'þ': 'ỵ',
  '®': 'đ', '§': 'Đ',
  '¡': 'Ă', '¢': 'Â', '£': 'Ê', '¤': 'Ô', '¥': 'Ơ', '¦': 'Ư',
  'μ': 'à', // Greek mu sometimes extracted for 0xB5 in PDFs
  '−': 'ư', // Minus sign sometimes extracted for soft hyphen 0xAD in PDFs
  '—': '–',
};

const VNI_REPLACEMENTS: Array<[string, string]> = [
  // Multi-char uppercase first
  ['AØ', 'À'], ['AÙ', 'Á'], ['AÛ', 'Ả'], ['AÕ', 'Ã'], ['AÏ', 'Ạ'],
  ['AÊ', 'Ă'], ['AÈ', 'Ằ'], ['AÉ', 'Ắ'], ['AÚ', 'Ẳ'], ['AÜ', 'Ẵ'], ['AË', 'Ặ'],
  ['AÂ', 'Â'], ['AÀ', 'Ầ'], ['AÁ', 'Ấ'], ['AÅ', 'Ẩ'], ['AÃ', 'Ẫ'], ['AÄ', 'Ậ'],
  ['EØ', 'È'], ['EÙ', 'É'], ['EÛ', 'Ẻ'], ['EÕ', 'Ẽ'], ['EÏ', 'Ẹ'],
  ['EÂ', 'Ê'], ['EÀ', 'Ề'], ['EÁ', 'Ế'], ['EÅ', 'Ể'], ['EÃ', 'Ễ'], ['EÄ', 'Ệ'],
  ['IØ', 'Ì'], ['IÙ', 'Í'], ['IÛ', 'Ỉ'], ['IÕ', 'Ĩ'], ['IÏ', 'Ị'],
  ['OØ', 'Ò'], ['OÙ', 'Ó'], ['OÛ', 'Ỏ'], ['OÕ', 'Õ'], ['OÏ', 'Ọ'],
  ['OÂ', 'Ô'], ['OÀ', 'Ồ'], ['OÁ', 'Ố'], ['OÅ', 'Ổ'], ['OÃ', 'Ỗ'], ['OÄ', 'Ộ'],
  ['ÔØ', 'Ờ'], ['ÔÙ', 'Ớ'], ['ÔÛ', 'Ở'], ['ÔÕ', 'Ỡ'], ['ÔÏ', 'Ợ'],
  ['UØ', 'Ù'], ['UÙ', 'Ú'], ['UÛ', 'Ủ'], ['UÕ', 'Ũ'], ['UÏ', 'Ụ'],
  ['ÖØ', 'Ừ'], ['ÖÙ', 'Ứ'], ['ÖÛ', 'Ử'], ['ÖÕ', 'Ữ'], ['ÖÏ', 'Ự'],
  ['YØ', 'Ỳ'], ['YÙ', 'Ý'], ['YÛ', 'Ỷ'], ['YÕ', 'Ỹ'], ['YÏ', 'Ỵ'],
  // Multi-char lowercase
  ['aø', 'à'], ['aù', 'á'], ['aû', 'ả'], ['aõ', 'ã'], ['aï', 'ạ'],
  ['aê', 'ă'], ['aè', 'ằ'], ['aé', 'ắ'], ['aú', 'ẳ'], ['aü', 'ẵ'], ['aë', 'ặ'],
  ['aâ', 'â'], ['aà', 'ầ'], ['aá', 'ấ'], ['aå', 'ẩ'], ['aã', 'ẫ'], ['aä', 'ậ'],
  ['eø', 'è'], ['eù', 'é'], ['eû', 'ẻ'], ['eõ', 'ẽ'], ['eï', 'ẹ'],
  ['eâ', 'ê'], ['eà', 'ề'], ['eá', 'ế'], ['eå', 'ể'], ['eã', 'ễ'], ['eä', 'ệ'],
  ['oø', 'ò'], ['où', 'ó'], ['oû', 'ỏ'], ['oõ', 'õ'], ['oï', 'ọ'],
  ['oâ', 'ô'], ['oà', 'ồ'], ['oá', 'ố'], ['oå', 'ổ'], ['oã', 'ỗ'], ['oä', 'ộ'],
  ['ôø', 'ờ'], ['ôù', 'ớ'], ['ôû', 'ở'], ['ôõ', 'ỡ'], ['ôï', 'ợ'],
  ['uø', 'ù'], ['uù', 'ú'], ['uû', 'ủ'], ['uõ', 'ũ'], ['uï', 'ụ'],
  ['öø', 'ừ'], ['öù', 'ứ'], ['öû', 'ử'], ['öõ', 'ữ'], ['öï', 'ự'],
  ['yø', 'ỳ'], ['yù', 'ý'], ['yû', 'ỷ'], ['yõ', 'ỹ'], ['yï', 'ỵ'],
  // Single-char VNI
  ['Ì', 'Ì'], ['Í', 'Í'], ['Æ', 'Ỉ'], ['Ó', 'Ĩ'], ['Ò', 'Ị'],
  ['ì', 'ì'], ['í', 'í'], ['æ', 'ỉ'], ['ó', 'ĩ'], ['ò', 'ị'],
  ['Ñ', 'Đ'], ['ñ', 'đ'],
  ['Ô', 'Ơ'], ['ô', 'ơ'],
  ['Ö', 'Ư'], ['ö', 'ư'],
  ['OÂ', 'Ô'], ['oâ', 'ô'],
];

export function detectVietnameseEncoding(text: string): 'unicode' | 'tcvn3' | 'vni' {
  const sample = text.slice(0, 8000);
  // Check for standard Unicode Vietnamese characters
  const unicodeMatches = (sample.match(/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđĐ]/g) || []).length;

  // TCVN3 signatures: C©u, triÕt, häc, ng−êi, nh÷ng, ®−îc, thÕ giíi
  const tcvnMatches = (sample.match(/C©u|triÕt|häc|®−îc|ng−êi|nh÷ng|thÕ|giíi|vËt chÊt|ý thøc|chñ nghÜa|§¸p ¸n|lμ/gi) || []).length;

  // VNI signatures: Caâu, trieát, hoïc, ngöôøi, nhöõng, ñöôïc, theá giôùi, vaät chaát
  const vniMatches = (sample.match(/Caâu|trieát|hoïc|ñöôïc|ngöôøi|nhöõng|theá giôùi|vaät chaát|chuû nghóa|baûn chaát|khoâng/gi) || []).length;

  if (tcvnMatches >= 3) return 'tcvn3';
  if (vniMatches >= 3) return 'vni';
  if (unicodeMatches >= 5) return 'unicode';
  return 'unicode';
}

export function tcvn3ToUnicode(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    out += TCVN3_MAP[ch] ?? ch;
  }
  return out;
}

export function vniToUnicode(input: string): string {
  let text = input;
  // Clean common VNI typo like OÂâng -> Ông
  text = text.replace(/OÂâ/g, 'Ô').replace(/oââ/g, 'ô');
  // Apply multi-character replacements first, then single-character ones
  const multi = VNI_REPLACEMENTS.filter(([k]) => k.length > 1);
  const single = VNI_REPLACEMENTS.filter(([k]) => k.length === 1);

  for (const [src, dst] of multi) {
    if (text.includes(src)) {
      text = text.split(src).join(dst);
    }
  }
  // Handle single-char VNI carefully without clobbering already-converted Unicode!
  // Map single-char VNI only on raw remaining VNI chars:
  const singleMap: Record<string, string> = {
    'Ñ': 'Đ', 'ñ': 'đ',
    'Ö': 'Ư', 'ö': 'ư',
    'æ': 'ỉ', 'ó': 'ĩ', 'ò': 'ị',
    'Æ': 'Ỉ', 'Ó': 'Ĩ', 'Ò': 'Ị',
  };
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    out += singleMap[ch] ?? ch;
  }
  // Fix remaining 'ô' when preceded/followed in VNI words? Wait: in VNI, 'ô' = 'ơ', 'oâ' = 'ô'
  // Because we already converted 'oâ' -> 'ô' above, we must convert 'ô' -> 'ơ' BEFORE 'oâ' -> 'ô'!
  return out;
}

/**
 * Clean accurate VNI-Windows to Unicode converter (order-safe: single-pass tokenizer!).
 */
export function convertVniToUnicode(input: string): string {
  const cleaned = input.replace(/OÂâ/g, 'OÂ').replace(/oââ/g, 'oâ');
  const pairMap: Record<string, string> = {
    'AØ': 'À', 'AÙ': 'Á', 'AÛ': 'Ả', 'AÕ': 'Ã', 'AÏ': 'Ạ',
    'AÊ': 'Ă', 'AÈ': 'Ằ', 'AÉ': 'Ắ', 'AÚ': 'Ẳ', 'AÜ': 'Ẵ', 'AË': 'Ặ',
    'AÂ': 'Â', 'AÀ': 'Ầ', 'AÁ': 'Ấ', 'AÅ': 'Ẩ', 'AÃ': 'Ẫ', 'AÄ': 'Ậ',
    'EØ': 'È', 'EÙ': 'É', 'EÛ': 'Ẻ', 'EÕ': 'Ẽ', 'EÏ': 'Ẹ',
    'EÂ': 'Ê', 'EÀ': 'Ề', 'EÁ': 'Ế', 'EÅ': 'Ể', 'EÃ': 'Ễ', 'EÄ': 'Ệ',
    'IØ': 'Ì', 'IÙ': 'Í', 'IÛ': 'Ỉ', 'IÕ': 'Ĩ', 'IÏ': 'Ị',
    'OØ': 'Ò', 'OÙ': 'Ó', 'OÛ': 'Ỏ', 'OÕ': 'Õ', 'OÏ': 'Ọ',
    'OÂ': 'Ô', 'OÀ': 'Ồ', 'OÁ': 'Ố', 'OÅ': 'Ổ', 'OÃ': 'Ỗ', 'OÄ': 'Ộ',
    'ÔØ': 'Ờ', 'ÔÙ': 'Ớ', 'ÔÛ': 'Ở', 'ÔÕ': 'Ỡ', 'ÔÏ': 'Ợ',
    'UØ': 'Ù', 'UÙ': 'Ú', 'UÛ': 'Ủ', 'UÕ': 'Ũ', 'UÏ': 'Ụ',
    'ÖØ': 'Ừ', 'ÖÙ': 'Ứ', 'ÖÛ': 'Ử', 'ÖÕ': 'Ữ', 'ÖÏ': 'Ự',
    'YØ': 'Ỳ', 'YÙ': 'Ý', 'YÛ': 'Ỷ', 'YÕ': 'Ỹ', 'YÏ': 'Ỵ',
    'aø': 'à', 'aù': 'á', 'aû': 'ả', 'aõ': 'ã', 'aï': 'ạ',
    'aê': 'ă', 'aè': 'ằ', 'aé': 'ắ', 'aú': 'ẳ', 'aü': 'ẵ', 'aë': 'ặ',
    'aâ': 'â', 'aà': 'ầ', 'aá': 'ấ', 'aå': 'ẩ', 'aã': 'ẫ', 'aä': 'ậ',
    'eø': 'è', 'eù': 'é', 'eû': 'ẻ', 'eõ': 'ẽ', 'eï': 'ẹ',
    'eâ': 'ê', 'eà': 'ề', 'eá': 'ế', 'eå': 'ể', 'eã': 'ễ', 'eä': 'ệ',
    'oø': 'ò', 'où': 'ó', 'oû': 'ỏ', 'oõ': 'õ', 'oï': 'ọ',
    'oâ': 'ô', 'oà': 'ồ', 'oá': 'ố', 'oå': 'ổ', 'oã': 'ỗ', 'oä': 'ộ',
    'ôø': 'ờ', 'ôù': 'ớ', 'ôû': 'ở', 'ôõ': 'ỡ', 'ôï': 'ợ',
    'uø': 'ù', 'uù': 'ú', 'uû': 'ủ', 'uõ': 'ũ', 'uï': 'ụ',
    'öø': 'ừ', 'öù': 'ứ', 'öû': 'ử', 'öõ': 'ữ', 'öï': 'ự',
    'yø': 'ỳ', 'yù': 'ý', 'yû': 'ỷ', 'yõ': 'ỹ', 'yï': 'ỵ',
  };
  const singleMap: Record<string, string> = {
    'Ì': 'Ì', 'Í': 'Í', 'Æ': 'Ỉ', 'Ó': 'Ĩ', 'Ò': 'Ị',
    'ì': 'ì', 'í': 'í', 'æ': 'ỉ', 'ó': 'ĩ', 'ò': 'ị',
    'Ñ': 'Đ', 'ñ': 'đ',
    'Ô': 'Ơ', 'ô': 'ơ',
    'Ö': 'Ư', 'ö': 'ư',
  };

  let result = '';
  let i = 0;
  while (i < cleaned.length) {
    if (i + 1 < cleaned.length) {
      const pair = cleaned[i] + cleaned[i + 1];
      if (pairMap[pair]) {
        result += pairMap[pair];
        i += 2;
        continue;
      }
    }
    const ch = cleaned[i];
    result += singleMap[ch] ?? ch;
    i += 1;
  }
  return result;
}

export function normalizeVietnameseText(input: string, forcedEncoding?: 'unicode' | 'tcvn3' | 'vni'): string {
  const enc = forcedEncoding ?? detectVietnameseEncoding(input);
  let text = input;
  if (enc === 'tcvn3') {
    text = tcvn3ToUnicode(text);
  } else if (enc === 'vni') {
    text = convertVniToUnicode(text);
  }
  return text.normalize('NFC');
}
