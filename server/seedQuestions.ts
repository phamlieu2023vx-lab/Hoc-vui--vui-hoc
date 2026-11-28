import type { Difficulty, Grade, QuestionOptions, QuestionType, Subject } from '../src/types';

export interface SeedQuestionRecord {
  subject: Subject;
  grade: Grade;
  topic: string;
  lesson: string;
  difficulty: Difficulty;
  question_type: QuestionType;
  prompt: string;
  passage?: string | null;
  image_svg?: string | null;
  audio_text?: string | null;
  options: QuestionOptions;
  correct_answer: unknown;
  explanation: string;
  points: number;
  status: 'approved';
  source: 'seed';
}

function rotateChoices(correct: string, distractors: string[], idx: number): string[] {
  const unique = Array.from(new Set([correct, ...distractors.filter((d) => d !== correct)])).slice(0, 4);
  const shift = idx % unique.length;
  return [...unique.slice(shift), ...unique.slice(0, shift)];
}

// ============================================================================
// 1. TIẾNG VIỆT LỚP 1 (>= 220 câu hỏi chuẩn chương trình Lớp 1)
// ============================================================================
function buildVietnameseGrade1(): SeedQuestionRecord[] {
  const list: SeedQuestionRecord[] = [];
  const seenKeys = new Set<string>();
  const push = (q: SeedQuestionRecord) => {
    const key = `${q.question_type}::${q.prompt}::${q.passage ?? ''}::${JSON.stringify(q.options ?? {})}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    list.push(q);
  };

  // Dạng 1: Ghép âm, vần & nhận biết chữ cái (mcq - 35 câu)
  const phonicsMcq: Array<[string, string, string[], string, string]> = [
    ['Tiếng "bàn" gồm những bộ phận nào?', 'Âm b, vần an và thanh huyền', ['Âm b, vần an và thanh sắc', 'Âm d, vần an và thanh huyền', 'Âm b, vần am và thanh huyền'], 'Âm đầu "b" ghép với vần "an" và dấu huyền tạo thành tiếng "bàn".', 'Âm và vần'],
    ['Tiếng "cá" có dấu thanh gì?', 'Thanh sắc', ['Thanh huyền', 'Thanh hỏi', 'Thanh nặng'], 'Trên âm "a" có dấu sắc (´), đọc là cá.', 'Dấu thanh'],
    ['Trong các tiếng sau, tiếng nào có vần "oa"?', 'hoa', ['hòa', 'học', 'hát'], 'Tiếng "hoa" gồm âm "h" ghép với vần "oa".', 'Vần oa - oe'],
    ['Chữ cái nào đứng liền sau chữ "a" trong bảng chữ cái Tiếng Việt?', 'ă', ['â', 'b', 'c'], 'Thứ tự đầu bảng chữ cái Tiếng Việt là: a, ă, â, b, c...', 'Bảng chữ cái'],
    ['Tiếng nào có thanh hỏi?', 'ngủ', ['ngũ', 'ngụ', 'ngù'], 'Tiếng "ngủ" có dấu hỏi (?) trên chữ "u".', 'Dấu thanh'],
    ['Tiếng nào chứa vần "ai"?', 'bài', ['bàn', 'bạn', 'báo'], 'Tiếng "bài" gồm âm "b", vần "ai" và thanh huyền.', 'Vần ai - ay'],
    ['Tiếng nào chứa vần "ươu"?', 'hươu', ['hiệu', 'hiểu', 'hứa'], 'Tiếng "hươu" có âm đầu "h" và vần "ươu" (con hươu).', 'Vần khó'],
    ['Chữ "k" đi với những nguyên âm nào sau đây?', 'i, e, ê', ['a, o, ô', 'u, ư, a', 'ă, â, o'], 'Quy tắc chính tả: chữ "k" chỉ đứng trước i, e, ê.', 'Chính tả c/k'],
    ['Chữ "gh" đứng trước những chữ cái nào?', 'i, e, ê', ['a, ă, â', 'o, ô, ơ', 'u, ư'], 'Quy tắc chính tả: âm "gờ" viết là "gh" khi đứng trước i, e, ê.', 'Chính tả g/gh'],
    ['Chữ "ngh" đứng trước các âm nào?', 'i, e, ê', ['a, o, u', 'ă, â, ơ', 'o, ô, ư'], 'Quy tắc chính tả: viết "ngh" trước i, e, ê (nghỉ, nghe, nghệ).', 'Chính tả ng/ngh'],
  ];
  phonicsMcq.forEach(([prompt, ans, dist, exp, topic], i) => {
    push({
      subject: 'tieng_viet',
      grade: 1,
      topic,
      lesson: topic,
      difficulty: 'nhan_biet',
      question_type: 'mcq',
      prompt,
      audio_text: prompt,
      options: { choices: rotateChoices(ans, dist, i) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Thêm 28 câu nhận biết tiếng chứa âm/vần (mcq)
  const rhymeSets: Array<{ rime: string; good: string; bad: [string, string, string] }> = [
    { rime: 'an', good: 'bạn', bad: ['bàn', 'nhà', 'cô'] },
    { rime: 'at', good: 'hát', bad: ['học', 'vẽ', 'đọc'] },
    { rime: 'âm', good: 'ấm', bad: ['ăn', 'uống', 'ngủ'] },
    { rime: 'ên', good: 'nến', bad: ['bàn', 'ghế', 'tủ'] },
    { rime: 'im', good: 'chim', bad: ['cá', 'mèo', 'gà'] },
    { rime: 'inh', good: 'xinh', bad: ['đẹp', 'ngoan', 'hiền'] },
    { rime: 'ong', good: 'bóng', bad: ['đá', 'cầu', 'dây'] },
    { rime: 'ôn', good: 'khôn', bad: ['giỏi', 'chăm', 'nhanh'] },
    { rime: 'ua', good: 'rùa', bad: ['thỏ', 'nai', 'sóc'] },
    { rime: 'ươi', good: 'cười', bad: ['khóc', 'hát', 'múa'] },
    { rime: 'ăng', good: 'trăng', bad: ['sao', 'mây', 'gió'] },
    { rime: 'ây', good: 'cây', bad: ['hoa', 'quả', 'lá'] },
    { rime: 'eo', good: 'mèo', bad: ['chó', 'lợn', 'trâu'] },
    { rime: 'iu', good: 'dìu', bad: ['kéo', 'đẩy', 'nâng'] },
    { rime: 'oi', good: 'voi', bad: ['hổ', 'báo', 'gấu'] },
    { rime: 'ôi', good: 'nồi', bad: ['xoong', 'chảo', 'bát'] },
    { rime: 'ơi', good: 'chơi', bad: ['học', 'làm', 'viết'] },
    { rime: 'un', good: 'cún', bad: ['mèo', 'gà', 'vịt'] },
    { rime: 'uyên', good: 'thuyền', bad: ['tàu', 'xe', 'máy'] },
    { rime: 'iêm', good: 'kiếm', bad: ['cung', 'tên', 'giáo'] },
    { rime: 'anh', good: 'chanh', bad: ['cam', 'quýt', 'bưởi'] },
    { rime: 'iên', good: 'tiền', bad: ['vàng', 'bạc', 'đồng'] },
    { rime: 'oai', good: 'xoài', bad: ['nhãn', 'vải', 'mít'] },
    { rime: 'uôn', good: 'chuồn', bad: ['bướm', 'ong', 'kiến'] },
    { rime: 'ương', good: 'trường', bad: ['lớp', 'bạn', 'thầy'] },
    { rime: 'ang', good: 'làng', bad: ['phố', 'xóm', 'nhà'] },
    { rime: 'ôm', good: 'tôm', bad: ['cua', 'cá', 'ốc'] },
    { rime: 'ơ', good: 'cờ', bad: ['quạt', 'bàn', 'ghế'] },
  ];
  rhymeSets.forEach((item, idx) => {
    const cleanBad = item.bad.filter((w) => !w.includes(item.rime));
    while (cleanBad.length < 3) cleanBad.push('mưa');
    push({
      subject: 'tieng_viet',
      grade: 1,
      topic: 'Nhận biết vần',
      lesson: `Vần ${item.rime}`,
      difficulty: idx < 14 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'mcq',
      prompt: `Trong các tiếng sau, tiếng nào có chứa vần "${item.rime}"?`,
      audio_text: `Tìm tiếng có chứa vần ${item.rime}`,
      options: { choices: rotateChoices(item.good, cleanBad, idx) },
      correct_answer: item.good,
      explanation: `Tiếng "${item.good}" có chứa vần "${item.rime}".`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 2: Điền chữ cái, âm hoặc vần còn thiếu (fill_phonics - 32 câu)
  const phonicsFill: Array<{ masked: string; hint: string; ans: string; dist: [string, string, string]; full: string }> = [
    { masked: '___ái bàn (c hay k?)', hint: 'Đứng trước âm a', ans: 'c', dist: ['k', 'g', 'q'], full: 'cái bàn' },
    { masked: '___éo co (c hay k?)', hint: 'Đứng trước âm e', ans: 'k', dist: ['c', 'g', 't'], full: 'kéo co' },
    { masked: '___ế gỗ (g hay gh?)', hint: 'Đứng trước âm ê', ans: 'gh', dist: ['g', 'ng', 'ngh'], full: 'ghế gỗ' },
    { masked: 'con ___à (g hay gh?)', hint: 'Đứng trước âm a', ans: 'g', dist: ['gh', 'k', 'c'], full: 'con gà' },
    { masked: '___ỉ hè (ng hay ngh?)', hint: 'Đứng trước âm i', ans: 'ngh', dist: ['ng', 'g', 'gh'], full: 'nghỉ hè' },
    { masked: 'bắp ___ô (ng hay ngh?)', hint: 'Đứng trước âm ô', ans: 'ng', dist: ['ngh', 'g', 'nh'], full: 'bắp ngô' },
    { masked: '___ẻ vở (k hay c?)', hint: 'Đứng trước âm e', ans: 'k', dist: ['c', 'q', 'g'], full: 'kẻ vở' },
    { masked: 'quả ___a (c hay k?)', hint: 'Đứng trước âm a', ans: 'c', dist: ['k', 'qu', 'g'], full: 'quả cà' },
    { masked: '___i nhớ (g hay gh?)', hint: 'Đứng trước âm i', ans: 'gh', dist: ['g', 'kh', 'nh'], full: 'ghi nhớ' },
    { masked: 'lắng ___e (ng hay ngh?)', hint: 'Đứng trước âm e', ans: 'ngh', dist: ['ng', 'gh', 'nh'], full: 'lắng nghe' },
    { masked: '___ương sáng (g hay gh?)', hint: 'Đứng trước âm ươ', ans: 'g', dist: ['gh', 'k', 'c'], full: 'gương sáng' },
    { masked: 'củ ___ệ (ng hay ngh?)', hint: 'Đứng trước âm ê', ans: 'ngh', dist: ['ng', 'g', 'gh'], full: 'củ nghệ' },
    { masked: '___ìm thấy (t hay th?)', hint: 'Hoạt động tìm kiếm', ans: 't', dist: ['th', 'đ', 'l'], full: 'tìm thấy' },
    { masked: 'bông h___ (oa hay ao?)', hint: 'Hoa nở trong vườn', ans: 'oa', dist: ['ao', 'ua', 'oe'], full: 'bông hoa' },
    { masked: 'ngôi s___ (ao hay oa?)', hint: 'Tỏa sáng trên bầu trời đêm', ans: 'ao', dist: ['oa', 'au', 'eo'], full: 'ngôi sao' },
    { masked: 'quyển s___ (ách hay ắc?)', hint: 'Dùng để đọc bài', ans: 'ách', dist: ['ắc', 'át', 'áp'], full: 'quyển sách' },
    { masked: 'cây b___ (út hay úp?)', hint: 'Dùng để viết bài', ans: 'út', dist: ['úp', 'úc', 'un'], full: 'cây bút' },
    { masked: 'mặt tr___ (ời hay ơ?)', hint: 'Chiếu sáng ban ngày', ans: 'ời', dist: ['ơ', 'ây', 'ôi'], full: 'mặt trời' },
    { masked: 'cô gi___ (áo hay oá?)', hint: 'Người dạy học trên lớp', ans: 'áo', dist: ['oá', 'êu', 'ao'], full: 'cô giáo' },
    { masked: 'bạn b___ (è hay ê?)', hint: 'Bạn thân cùng lớp', ans: 'è', dist: ['ê', 'a', 'o'], full: 'bạn bè' },
    { masked: 'con m___ (èo hay oè?)', hint: 'Vật nuôi bắt chuột', ans: 'èo', dist: ['oè', 'ao', 'eo'], full: 'con mèo' },
    { masked: 'quả c___ (am hay ma?)', hint: 'Loại quả màu vàng cam', ans: 'am', dist: ['ma', 'an', 'ăm'], full: 'quả cam' },
    { masked: 'đồng h___ (ồ hay ô?)', hint: 'Dùng để xem giờ', ans: 'ồ', dist: ['ô', 'ơ', 'ò'], full: 'đồng hồ' },
    { masked: 'chiếc l___ (á hay a?)', hint: 'Mọc trên cành cây', ans: 'á', dist: ['a', 'ả', 'ạ'], full: 'chiếc lá' },
    { masked: 'con ch___ (im hay mi?)', hint: 'Biết bay trên trời', ans: 'im', dist: ['mi', 'in', 'iêm'], full: 'con chim' },
    { masked: 'bầu tr___ (ời hay ơi?)', hint: 'Cao xanh lồng lộng', ans: 'ời', dist: ['ơi', 'ơi', 'ôi'], full: 'bầu trời' },
    { masked: 'đám m___ (ây hay ay?)', hint: 'Trắng bồng bềnh trên trời', ans: 'ây', dist: ['ay', 'ai', 'ôi'], full: 'đám mây' },
    { masked: 'dòng s___ (ông hay ông?)', hint: 'Nước chảy ra biển', ans: 'ông', dist: ['ong', 'ung', 'ương'], full: 'dòng sông' },
    { masked: 'chú b___ (ộ đội)', hint: 'Canh giữ biên cương', ans: 'ộ', dist: ['ô', 'ơ', 'ọ'], full: 'chú bộ đội' },
    { masked: 'trường h___ (ọc hay óc?)', hint: 'Nơi em đến học mỗi ngày', ans: 'ọc', dist: ['óc', 'ôc', 'ơc'], full: 'trường học' },
    { masked: 'viết ch___ (ữ hay ư?)', hint: 'Tập viết vào vở ô li', ans: 'ữ', dist: ['ư', 'ử', 'ự'], full: 'viết chữ' },
    { masked: 'vườn c___ (ây hay ay?)', hint: 'Nơi trồng nhiều cây xanh', ans: 'ây', dist: ['ay', 'ai', 'ui'], full: 'vườn cây' },
  ];
  phonicsFill.forEach((p, idx) => {
    push({
      subject: 'tieng_viet',
      grade: 1,
      topic: 'Điền âm, vần',
      lesson: p.hint,
      difficulty: idx < 16 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'fill_phonics',
      prompt: `Điền âm hoặc vần thích hợp vào chỗ trống: ${p.masked}`,
      audio_text: `Điền âm hoặc vần còn thiếu cho từ ${p.full}`,
      options: { choices: rotateChoices(p.ans, p.dist, idx) },
      correct_answer: p.ans,
      explanation: `Đáp án đúng là "${p.ans}" để tạo thành từ "${p.full}".`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 3: Điền từ thích hợp vào câu (fill_word - 28 câu)
  const fillWords: Array<[string, string, [string, string, string]]> = [
    ['Bé Lan rất thích ___ sách truyện tranh.', 'đọc', ['ăn', 'ngủ', 'chạy']],
    ['Mỗi sáng, em thức dậy đánh răng và rửa ___.', 'mặt', ['chân', 'bàn', 'sách']],
    ['Chú gà trống gáy vang báo hiệu trời ___.', 'sáng', ['tối', 'mưa', 'lạnh']],
    ['Trên cành cây cao, chim non đang ___ líu lo.', 'hót', ['bơi', 'chạy', 'viết']],
    ['Cô giáo ân cần dạy chúng em ___ chữ.', 'viết', ['bơi', 'bay', 'leo']],
    ['Mùa hè, hoa phượng nở ___ rực sân trường.', 'đỏ', ['xanh', 'đen', 'tím']],
    ['Em bỏ rác đúng nơi ___ định.', 'quy', ['khu', 'chi', 'khi']],
    ['Bạn Nam giúp bạn Minh nhặt chiếc ___ rơi.', 'bút', ['nhà', 'cây', 'mây']],
    ['Bầu trời hôm nay trong ___ không một gợn mây.', 'xanh', ['đỏ', 'nâu', 'tím']],
    ['Bé biết khoanh tay ___ ông bà khi đi học về.', 'chào', ['nhìn', 'hát', 'chạy']],
    ['Đàn cá vàng ___ lội tung tăng trong bể nước.', 'bơi', ['bay', 'chạy', 'nhảy']],
    ['Bố trồng một ___ cam nhỏ ở góc vườn.', 'cây', ['con', 'quyển', 'chiếc']],
    ['Mẹ mua cho em một chiếc cặp ___ mới.', 'sách', ['bát', 'cây', 'nhà']],
    ['Vào giờ ra chơi, chúng em cùng nhau ___ dây.', 'nhảy', ['đọc', 'ngủ', 'nấu']],
    ['Bé chăm chỉ ___ tập để đạt điểm tốt.', 'học', ['ngủ', 'khóc', 'quên']],
    ['Đêm trung thu, ánh ___ sáng vằng vặc.', 'trăng', ['nắng', 'mưa', 'gió']],
    ['Con mèo mướp nằm sưởi ___ ngoài hiên.', 'nắng', ['mưa', 'gió', 'đêm']],
    ['Em luôn giữ gìn sách vở ___ đẹp.', 'sạch', ['bẩn', 'rách', 'cũ']],
    ['Chú công an giúp các bạn nhỏ ___ đường an toàn.', 'qua', ['chạy', 'đứng', 'ngồi']],
    ['Những giọt ___ long lanh đọng trên lá sớm mai.', 'sương', ['lửa', 'cát', 'đá']],
    ['Ông nội rất thích uống ___ ấm mỗi sáng.', 'trà', ['cơm', 'bánh', 'kẹo']],
    ['Bạn Hà hát rất ___ trong buổi văn nghệ.', 'hay', ['nhanh', 'cao', 'nặng']],
    ['Bé mang ô che ___ khi trời đổ cơn mưa rào.', 'mưa', ['nắng', 'gió', 'sương']],
    ['Cả lớp giữ trật ___ khi cô giáo giảng bài.', 'tự', ['lời', 'bài', 'chỗ']],
    ['Chú chó nhỏ vẫy ___ mừng chủ đi làm về.', 'đuôi', ['tai', 'cánh', 'mỏ']],
    ['Mùa xuân đến, trăm hoa đua ___ khoe sắc.', 'nở', ['rụng', 'khô', 'ngủ']],
    ['Bác nông dân cày ___ trên cánh đồng lúa.', 'ruộng', ['phố', 'sông', 'biển']],
    ['Em yêu mái ___ Tiểu học Phạm Phi Hùng thân thương.', 'trường', ['nhà', 'chợ', 'phố']],
  ];
  fillWords.forEach(([prompt, ans, dist], idx) => {
    push({
      subject: 'tieng_viet',
      grade: 1,
      topic: 'Từ ngữ và đặt câu',
      lesson: 'Điền từ vào câu',
      difficulty: idx < 14 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'fill_word',
      prompt: `Chọn từ thích hợp điền vào chỗ trống: "${prompt}"`,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: `Từ "${ans}" giúp câu văn có nghĩa đúng và trọn vẹn: "${prompt.replace('___', ans)}".`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 4: Ghép tiếng/từ với hình ảnh minh họa SVG (match_image - 24 câu)
  const imageItems: Array<{ key: string; label: string; dist: [string, string, string]; desc: string }> = [
    { key: 'apple', label: 'quả táo', dist: ['quả cam', 'quả chuối', 'bông hoa'], desc: 'Hình quả táo đỏ tròn xinh' },
    { key: 'sun', label: 'mặt trời', dist: ['mặt trăng', 'đám mây', 'ngôi sao'], desc: 'Mặt trời tỏa nắng vàng' },
    { key: 'book', label: 'quyển sách', dist: ['cây bút', 'cái bàn', 'chiếc cặp'], desc: 'Quyển sách đang mở trang' },
    { key: 'fish', label: 'con cá', dist: ['con chim', 'con mèo', 'con gà'], desc: 'Chú cá nhỏ bơi dưới nước' },
    { key: 'flower', label: 'bông hoa', dist: ['chiếc lá', 'cái cây', 'hòn đá'], desc: 'Bông hoa nở năm cánh' },
    { key: 'house', label: 'ngôi nhà', dist: ['trường học', 'con thuyền', 'ô tô'], desc: 'Ngôi nhà mái ngói đỏ' },
    { key: 'pencil', label: 'bút chì', dist: ['thước kẻ', 'cục tẩy', 'quyển vở'], desc: 'Cây bút chì màu vàng' },
    { key: 'star', label: 'ngôi sao', dist: ['mặt trăng', 'mặt trời', 'trái bóng'], desc: 'Ngôi sao năm cánh vàng rực' },
    { key: 'tree', label: 'cái cây', dist: ['bông hoa', 'ngọn núi', 'dòng sông'], desc: 'Cây xanh tán lá tròn' },
    { key: 'clock', label: 'đồng hồ', dist: ['cái bảng', 'cái quạt', 'cửa sổ'], desc: 'Đồng hồ treo tường tròn' },
    { key: 'cat', label: 'con mèo', dist: ['con chó', 'con thỏ', 'con voi'], desc: 'Chú mèo con có râu dài' },
    { key: 'boat', label: 'con thuyền', dist: ['xe đạp', 'máy bay', 'tàu hỏa'], desc: 'Thuyền buồm trên mặt nước' },
    { key: 'cloud', label: 'đám mây', dist: ['hạt mưa', 'cầu vồng', 'tia nắng'], desc: 'Đám mây trắng bồng bềnh' },
    { key: 'moon', label: 'mặt trăng', dist: ['mặt trời', 'ngôi sao', 'trái đất'], desc: 'Vầng trăng khuyết vàng' },
    { key: 'ball', label: 'quả bóng', dist: ['hộp quà', 'cái trống', 'chiếc mũ'], desc: 'Quả bóng tròn sọc màu' },
    { key: 'leaf', label: 'chiếc lá', dist: ['cành cây', 'bông hoa', 'hạt giống'], desc: 'Chiếc lá xanh có gân lá' },
    { key: 'cup', label: 'cái cốc', dist: ['cái bát', 'cái thìa', 'cái đĩa'], desc: 'Chiếc cốc có quai cầm' },
    { key: 'hat', label: 'cái mũ', dist: ['đôi giày', 'cái áo', 'chiếc khăn'], desc: 'Chiếc mũ đội đầu xinh xắn' },
    { key: 'bird', label: 'con chim', dist: ['con bướm', 'con ong', 'con cá'], desc: 'Chú chim nhỏ có đôi cánh' },
    { key: 'ruler', label: 'thước kẻ', dist: ['bút chì', 'quyển vở', 'cặp sách'], desc: 'Chiếc thước kẻ có vạch số' },
    { key: 'bicycle', label: 'xe đạp', dist: ['xe máy', 'ô tô', 'tàu thủy'], desc: 'Xe đạp hai bánh' },
    { key: 'bag', label: 'cặp sách', dist: ['quyển vở', 'hộp bút', 'cái bàn'], desc: 'Chiếc cặp sách đi học' },
    { key: 'duck', label: 'con vịt', dist: ['con gà', 'con ngỗng', 'con cò'], desc: 'Chú vịt vàng bơi trên ao' },
    { key: 'banana', label: 'quả chuối', dist: ['quả táo', 'quả nho', 'quả lê'], desc: 'Quả chuối chín vàng cong' },
  ];
  imageItems.forEach((item, idx) => {
    push({
      subject: 'tieng_viet',
      grade: 1,
      topic: 'Ghép từ với hình ảnh',
      lesson: 'Từ chỉ sự vật',
      difficulty: 'nhan_biet',
      question_type: 'match_image',
      prompt: `Quan sát hình minh họa dưới đây và chọn từ gọi đúng tên sự vật:`,
      image_svg: item.key,
      options: {
        choices: rotateChoices(item.label, item.dist, idx),
        visualData: { kind: 'image_word', imageKey: item.key, caption: item.desc },
      },
      correct_answer: item.label,
      explanation: `Hình vẽ minh họa cho "${item.label}".`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 5: Nối câu hỏi với câu trả lời / Nối vế câu (match_pairs - 20 câu)
  const pairSets: Array<{ topic: string; pairs: Array<[string, string]> }> = [
    { topic: 'Chào hỏi lễ phép', pairs: [['Khi gặp thầy cô, em nói gì?', 'Em chào thầy/cô ạ!'], ['Khi được bạn cho mượn bút, em nói gì?', 'Mình cảm ơn bạn!'], ['Khi làm rơi đồ của bạn, em nói gì?', 'Mình xin lỗi bạn nhé!']] },
    { topic: 'Ghép từ có nghĩa', pairs: [['Quyển', 'sách'], ['Cây', 'bút'], ['Mặt', 'trời']] },
    { topic: 'Sự vật và hoạt động', pairs: [['Con cá', 'bơi dưới nước'], ['Con chim', 'bay trên trời'], ['Con mèo', 'bắt chuột']] },
    { topic: 'Đồ dùng học tập', pairs: [['Bút chì', 'dùng để viết, vẽ'], ['Thước kẻ', 'dùng để kẻ đường thẳng'], ['Cục tẩy', 'dùng để xóa nét bút chì']] },
    { topic: 'Gia đình thân yêu', pairs: [['Ông bà', 'kể chuyện cho bé nghe'], ['Bố mẹ', 'chăm sóc và yêu thương bé'], ['Bé', 'chăm ngoan, học giỏi']] },
    { topic: 'Mùa và thời tiết', pairs: [['Mùa xuân', 'trăm hoa đua nở'], ['Mùa hè', 'nắng vàng rực rỡ'], ['Mùa đông', 'gió thổi se lạnh']] },
    { topic: 'Cặp tiếng cùng vần', pairs: [['bàn', 'đàn'], ['hoa', 'loa'], ['cây', 'mây']] },
    { topic: 'Câu hỏi và trả lời về trường lớp', pairs: [['Ai dạy em học chữ?', 'Cô giáo'], ['Ai học cùng lớp với em?', 'Các bạn học sinh'], ['Em đến đâu mỗi buổi sáng?', 'Trường học']] },
    { topic: 'Hoạt động hàng ngày', pairs: [['Buổi sáng', 'em đánh răng, đi học'], ['Buổi trưa', 'em ăn cơm và nghỉ ngơi'], ['Buổi tối', 'em ôn bài và đi ngủ sớm']] },
    { topic: 'Thiên nhiên quanh em', pairs: [['Mặt trời', 'chiếu sáng ban ngày'], ['Mặt trăng', 'tỏa sáng ban đêm'], ['Đám mây', 'trôi bồng bềnh trên trời']] },
    { topic: 'Tên loài vật và tiếng kêu', pairs: [['Con gà trống', 'gáy ò ó o'], ['Con mèo', 'kêu meo meo'], ['Con vịt', 'kêu cạp cạp']] },
    { topic: 'Quả và màu sắc', pairs: [['Quả táo chín', 'màu đỏ'], ['Quả chuối chín', 'màu vàng'], ['Quả dưa hấu vỏ', 'màu xanh']] },
    { topic: 'Từ ngữ chỉ bộ phận cơ thể', pairs: [['Đôi mắt', 'dùng để nhìn'], ['Đôi tai', 'dùng để nghe'], ['Đôi chân', 'dùng để đi, chạy']] },
    { topic: 'Nối vế câu hoàn chỉnh 1', pairs: [['Em yêu', 'mái trường'], ['Bé Lan', 'chăm học'], ['Đàn gà', 'mổ thóc']] },
    { topic: 'Nối vế câu hoàn chỉnh 2', pairs: [['Gió thổi', 'rì rào'], ['Nước chảy', 'róc rách'], ['Chim hót', 'líu lo']] },
    { topic: 'Âm đầu giống nhau', pairs: [['bút', 'bàn'], ['cá', 'cây'], ['nhà', 'nho']] },
    { topic: 'Nối từ chỉ sự vật với nơi ở', pairs: [['Cá vàng', 'sống ở dưới nước'], ['Chim sẻ', 'làm tổ trên cây'], ['Ong mật', 'làm tổ hút nhụy hoa']] },
    { topic: 'An toàn giao thông', pairs: [['Đèn đỏ', 'dừng lại'], ['Đèn xanh', 'được phép đi'], ['Đèn vàng', 'đi chậm lại']] },
    { topic: 'Thói quen tốt', pairs: [['Trước khi ăn', 'rửa tay sạch sẽ'], ['Sau khi ăn', 'súc miệng nước sạch'], ['Học bài xong', 'xếp sách vở gọn gàng']] },
    { topic: 'Cặp từ đối lập đơn giản', pairs: [['Cao', 'Thấp'], ['To', 'Nhỏ'], ['Ngày', 'Đêm']] },
  ];
  pairSets.forEach((ps, idx) => {
    const pairs = ps.pairs.map((p, i) => ({ id: `p${i + 1}`, left: p[0], right: p[1] }));
    const correctMap: Record<string, string> = {};
    pairs.forEach((p) => {
      correctMap[p.id] = p.right;
    });
    push({
      subject: 'tieng_viet',
      grade: 1,
      topic: 'Nối câu và từ',
      lesson: ps.topic,
      difficulty: idx < 10 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'match_pairs',
      prompt: `Nối mỗi nội dung ở cột trái với ý phù hợp ở cột phải (${ps.topic}):`,
      options: { pairs },
      correct_answer: correctMap,
      explanation: `Các cặp nối đúng là: ${pairs.map((p) => `"${p.left}" → "${p.right}"`).join('; ')}.`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 6: Sắp xếp từ thành câu (order_words - 25 câu)
  const sentencesG1: string[][] = [
    ['Bé', 'đi', 'học'],
    ['Mẹ', 'yêu', 'bé'],
    ['Em', 'yêu', 'mái', 'trường'],
    ['Cô', 'giáo', 'dạy', 'em', 'đọc'],
    ['Đàn', 'cá', 'bơi', 'lội'],
    ['Chim', 'hót', 'trên', 'cành', 'cây'],
    ['Bông', 'hoa', 'nở', 'rất', 'đẹp'],
    ['Bố', 'trồng', 'cây', 'trong', 'vườn'],
    ['Nam', 'và', 'Lan', 'là', 'đôi', 'bạn'],
    ['Trời', 'hôm', 'nay', 'nắng', 'ấm'],
    ['Bé', 'giúp', 'mẹ', 'quét', 'nhà'],
    ['Chú', 'mèo', 'con', 'rất', 'ngoan'],
    ['Chúng', 'em', 'vui', 'chơi', 'cùng', 'nhau'],
    ['Bà', 'kể', 'chuyện', 'cổ', 'tích'],
    ['Em', 'giữ', 'sách', 'vở', 'sạch', 'đẹp'],
    ['Gà', 'trống', 'gáy', 'sáng', 'sớm'],
    ['Lá', 'cây', 'xanh', 'mướt'],
    ['Mặt', 'trời', 'mọc', 'đằng', 'đông'],
    ['Cả', 'lớp', 'chăm', 'chú', 'nghe', 'giảng'],
    ['Bé', 'biết', 'lễ', 'phép', 'với', 'ông', 'bà'],
    ['Quả', 'cam', 'chín', 'vàng', 'ươm'],
    ['Đám', 'mây', 'trắng', 'trôi', 'nhẹ'],
    ['Em', 'tập', 'viết', 'chữ', 'đẹp'],
    ['Bác', 'nông', 'dân', 'làm', 'ruộng'],
    ['Sân', 'trường', 'em', 'rất', 'rộng'],
  ];
  sentencesG1.forEach((words, idx) => {
    const shuffled = [...words].sort((a, b) => ((a.length * 7 + idx) % 5) - ((b.length * 3 + idx) % 5));
    if (shuffled.join(' ') === words.join(' ')) {
      shuffled.reverse();
    }
    push({
      subject: 'tieng_viet',
      grade: 1,
      topic: 'Sắp xếp câu',
      lesson: 'Ghép từ thành câu',
      difficulty: idx < 12 ? 'thong_hieu' : 'van_dung',
      question_type: 'order_words',
      prompt: `Sắp xếp các từ sau thành câu hoàn chỉnh có nghĩa (nhấn theo đúng thứ tự):`,
      options: { words: shuffled },
      correct_answer: words,
      explanation: `Câu hoàn chỉnh là: "${words.join(' ')}."`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 7: Tìm từ khác nhóm (odd_one_out - 28 câu)
  const oddGroupsG1: Array<{ group: [string, string, string]; odd: string; reason: string }> = [
    { group: ['bút chì', 'thước kẻ', 'quyển vở'], odd: 'con mèo', reason: 'Ba từ kia là đồ dùng học tập, "con mèo" là con vật.' },
    { group: ['con gà', 'con vịt', 'con ngỗng'], odd: 'cái bàn', reason: '"cái bàn" là đồ vật, không phải con vật.' },
    { group: ['quả cam', 'quả táo', 'quả xoài'], odd: 'cái ghế', reason: '"cái ghế" là đồ vật, các từ kia là các loại quả.' },
    { group: ['đọc', 'viết', 'vẽ'], odd: 'sách', reason: '"sách" là từ chỉ sự vật; đọc, viết, vẽ là hoạt động.' },
    { group: ['ông', 'bà', 'mẹ'], odd: 'cái cặp', reason: 'Ông, bà, mẹ là người thân trong gia đình.' },
    { group: ['hoa hồng', 'hoa cúc', 'hoa sen'], odd: 'cây bút', reason: 'Ba từ kia là các loài hoa.' },
    { group: ['đỏ', 'xanh', 'vàng'], odd: 'chạy', reason: 'Đỏ, xanh, vàng là màu sắc; "chạy" là hoạt động.' },
    { group: ['bát', 'đĩa', 'thìa'], odd: 'con cá', reason: 'Bát, đĩa, thìa là đồ dùng ăn uống.' },
    { group: ['chạy', 'nhảy', 'bơi'], odd: 'bông hoa', reason: 'Chạy, nhảy, bơi là từ chỉ hoạt động.' },
    { group: ['mắt', 'mũi', 'tai'], odd: 'quyển sách', reason: 'Mắt, mũi, tai là bộ phận trên khuôn mặt.' },
    { group: ['bàn', 'ghế', 'tủ'], odd: 'mùa xuân', reason: 'Bàn, ghế, tủ là đồ gỗ trong nhà.' },
    { group: ['xe đạp', 'ô tô', 'tàu hỏa'], odd: 'con thỏ', reason: 'Ba từ kia là phương tiện giao thông.' },
    { group: ['cá chép', 'cá vàng', 'cá rô'], odd: 'chim sẻ', reason: 'Chim sẻ sống trên cạn và biết bay, không phải loài cá.' },
    { group: ['nắng', 'mưa', 'gió'], odd: 'cái bảng', reason: 'Nắng, mưa, gió là hiện tượng thời tiết.' },
    { group: ['áo', 'quần', 'mũ'], odd: 'củ cà rốt', reason: 'Áo, quần, mũ là trang phục mặc hàng ngày.' },
    { group: ['cô giáo', 'thầy giáo', 'học sinh'], odd: 'quả bưởi', reason: 'Ba từ kia chỉ người ở trường học.' },
    { group: ['hoa mai', 'hoa đào', 'hoa lan'], odd: 'con trâu', reason: 'Ba từ kia là tên các loài hoa.' },
    { group: ['tập đọc', 'học toán', 'tập viết'], odd: 'quả na', reason: 'Ba từ kia là hoạt động học tập.' },
    { group: ['ngoan', 'chăm', 'giỏi'], odd: 'cái thước', reason: 'Ngoan, chăm, giỏi là từ chỉ phẩm chất tốt.' },
    { group: ['trăng', 'sao', 'mây'], odd: 'cái thìa', reason: 'Trăng, sao, mây thuộc bầu trời.' },
    { group: ['gấu', 'hổ', 'voi'], odd: 'bánh mì', reason: 'Gấu, hổ, voi là động vật trong rừng.' },
    { group: ['cơm', 'cháo', 'phở'], odd: 'cục tẩy', reason: 'Cơm, cháo, phở là món ăn.' },
    { group: ['cười', 'nói', 'hát'], odd: 'ngôi nhà', reason: 'Cười, nói, hát là từ chỉ hoạt động.' },
    { group: ['sông', 'hồ', 'suối'], odd: 'bút mực', reason: 'Sông, hồ, suối đều có nước tự nhiên.' },
    { group: ['chuối', 'nho', 'dưa hấu'], odd: 'cửa sổ', reason: 'Ba từ kia là trái cây.' },
    { group: ['chổi', 'khăn lau', 'thùng rác'], odd: 'quả lê', reason: 'Ba từ kia là đồ dùng dọn dẹp vệ sinh.' },
    { group: ['tròn', 'vuông', 'tam giác'], odd: 'ngọt', reason: 'Tròn, vuông, tam giác là hình dạng.' },
    { group: ['ngọt', 'chua', 'mặn'], odd: 'xanh lá', reason: 'Ngọt, chua, mặn là vị giác; xanh lá là màu sắc.' },
  ];
  oddGroupsG1.forEach((g, idx) => {
    push({
      subject: 'tieng_viet',
      grade: 1,
      topic: 'Phân loại từ ngữ',
      lesson: 'Tìm từ khác nhóm',
      difficulty: idx < 14 ? 'thong_hieu' : 'van_dung',
      question_type: 'odd_one_out',
      prompt: `Chọn từ KHÔNG cùng nhóm với các từ còn lại:`,
      options: { choices: rotateChoices(g.odd, g.group, idx) },
      correct_answer: g.odd,
      explanation: g.reason,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 8: Đọc đoạn văn và trả lời câu hỏi (reading_comp - 28 câu từ 10 đoạn văn ngắn)
  const passagesG1: Array<{
    title: string;
    passage: string;
    questions: Array<{ q: string; ans: string; dist: [string, string, string]; exp: string }>;
  }> = [
    {
      title: 'Khu vườn của bà',
      passage: 'Sau nhà bà có một khu vườn nhỏ. Trong vườn trồng nhiều hoa cúc vàng và cây ổi sai quả. Sáng nào bà cũng ra vườn tưới cây. Bé Na rất thích theo bà ra vườn nghe chim hót.',
      questions: [
        { q: 'Khu vườn của bà ở đâu?', ans: 'Sau nhà bà', dist: ['Trước sân trường', 'Bên bờ sông', 'Trên tầng thượng'], exp: 'Câu đầu tiên viết: "Sau nhà bà có một khu vườn nhỏ."' },
        { q: 'Trong vườn bà trồng những cây gì?', ans: 'Hoa cúc vàng và cây ổi', dist: ['Hoa hồng và cây cam', 'Hoa sen và cây dừa', 'Hoa mai và cây mít'], exp: 'Đoạn văn nêu rõ: "Trong vườn trồng nhiều hoa cúc vàng và cây ổi sai quả."' },
        { q: 'Buổi sáng bà thường làm gì ở vườn?', ans: 'Tưới cây', dist: ['Đọc báo', 'Quét sân', 'Nấu cơm'], exp: 'Câu thứ ba viết: "Sáng nào bà cũng ra vườn tưới cây."' },
      ],
    },
    {
      title: 'Chú mèo mướp',
      passage: 'Nhà Minh có một chú mèo mướp lông vằn xám. Đôi mắt chú tròn xoe như hai hòn bi ve. Ban ngày mèo nằm sưởi nắng ngoài hiên. Ban đêm chú đi rình bắt chuột rất giỏi.',
      questions: [
        { q: 'Bộ lông của chú mèo mướp có màu gì?', ans: 'Vằn xám', dist: ['Trắng muốt', 'Đen tuyền', 'Vàng cam'], exp: 'Đoạn văn viết: "một chú mèo mướp lông vằn xám."' },
        { q: 'Đôi mắt chú mèo được ví như cái gì?', ans: 'Hai hòn bi ve', dist: ['Hai chiếc lá', 'Hai ngôi sao', 'Hai hạt đỗ'], exp: 'Câu thứ hai viết: "Đôi mắt chú tròn xoe như hai hòn bi ve."' },
        { q: 'Ban đêm chú mèo làm gì?', ans: 'Rình bắt chuột', dist: ['Nằm sưởi nắng', 'Chơi bóng', 'Trèo cây cao'], exp: 'Câu cuối viết: "Ban đêm chú đi rình bắt chuột rất giỏi."' },
      ],
    },
    {
      title: 'Giờ ra chơi',
      passage: 'Tùng! Tùng! Tùng! Tiếng trống báo giờ ra chơi đã điểm. Các bạn học sinh ùa ra sân trường. Nhóm bạn nữ nhảy dây dưới gốc cây bàng. Nhóm bạn nam đá cầu thật vui vẻ.',
      questions: [
        { q: 'Âm thanh nào báo hiệu giờ ra chơi?', ans: 'Tiếng trống trường', dist: ['Tiếng còi xe', 'Tiếng mưa rơi', 'Tiếng gió thổi'], exp: 'Đoạn văn có: "Tùng! Tùng! Tùng! Tiếng trống báo giờ ra chơi đã điểm."' },
        { q: 'Nhóm bạn nữ chơi trò gì dưới gốc cây bàng?', ans: 'Nhảy dây', dist: ['Đá cầu', 'Bắn bi', 'Đuổi bắt'], exp: 'Đoạn văn viết: "Nhóm bạn nữ nhảy dây dưới gốc cây bàng."' },
        { q: 'Các bạn nam chơi trò gì trong giờ ra chơi?', ans: 'Đá cầu', dist: ['Nhảy dây', 'Đọc sách', 'Vẽ tranh'], exp: 'Câu cuối viết: "Nhóm bạn nam đá cầu thật vui vẻ."' },
      ],
    },
    {
      title: 'Bé tập trồng hoa',
      passage: 'Chủ nhật, bố mua về một chậu đất nhỏ và gói hạt hoa mười giờ. Bố hướng dẫn bé Bo gieo hạt xuống đất rồi tưới chút nước mát. Vài tuần sau, những bông hoa nhỏ xinh nở rộ hồng tươi trước hiên nhà.',
      questions: [
        { q: 'Bố mua cho bé Bo hạt giống hoa gì?', ans: 'Hoa mười giờ', dist: ['Hoa hướng dương', 'Hoa cúc', 'Hoa hồng'], exp: 'Câu đầu nêu: "gói hạt hoa mười giờ."' },
        { q: 'Sau khi gieo hạt, bé Bo làm gì?', ans: 'Tưới chút nước mát', dist: ['Nhổ cây lên', 'Đặt vào tủ tối', 'Hái hoa ngay'], exp: 'Đoạn văn viết: "gieo hạt xuống đất rồi tưới chút nước mát."' },
        { q: 'Bông hoa nở có màu gì?', ans: 'Hồng tươi', dist: ['Tím than', 'Trắng tinh', 'Xanh lam'], exp: 'Câu cuối viết: "nở rộ hồng tươi trước hiên nhà."' },
      ],
    },
    {
      title: 'Cây bút chì của Lan',
      passage: 'Lan có một cây bút chì màu vàng rất đẹp. Đầu bút có cục tẩy nhỏ màu hồng. Lan luôn gọt bút cẩn thận và cất vào hộp bút sau khi học xong. Nhờ giữ gìn cẩn thận, cây bút lúc nào cũng như mới.',
      questions: [
        { q: 'Cây bút chì của Lan có màu gì?', ans: 'Màu vàng', dist: ['Màu xanh', 'Màu đỏ', 'Màu tím'], exp: 'Câu đầu viết: "một cây bút chì màu vàng rất đẹp."' },
        { q: 'Đầu cây bút chì có gắn vật gì?', ans: 'Cục tẩy nhỏ màu hồng', dist: ['Chiếc nơ xanh', 'Quả chuông nhỏ', 'Ngôi sao vàng'], exp: 'Câu thứ hai viết: "Đầu bút có cục tẩy nhỏ màu hồng."' },
        { q: 'Sau khi học xong, Lan làm gì với cây bút?', ans: 'Cất vào hộp bút', dist: ['Để trên bàn ăn', 'Cho vào túi áo', 'Quên ngoài sân'], exp: 'Lan luôn cất bút cẩn thận vào hộp bút sau khi học xong.' },
      ],
    },
    {
      title: 'Buổi sáng mùa thu',
      passage: 'Sáng mùa thu, bầu trời cao và trong xanh. Gió thổi hiu hiu mát rượi. Trên đường đến trường, lá vàng rơi nhẹ xuống vỉa hè. Hàng cây bên đường như đang vẫy tay chào các bạn nhỏ.',
      questions: [
        { q: 'Đoạn văn tả cảnh vào mùa nào?', ans: 'Mùa thu', dist: ['Mùa hạ', 'Mùa đông', 'Mùa xuân'], exp: 'Ngay câu đầu tiên: "Sáng mùa thu, bầu trời cao và trong xanh."' },
        { q: 'Gió mùa thu thổi như thế nào?', ans: 'Hiu hiu mát rượi', dist: ['Rất mạnh và rét buốt', 'Nóng bức khó chịu', 'Ào ào như bão'], exp: 'Câu thứ hai: "Gió thổi hiu hiu mát rượi."' },
        { q: 'Trên đường đi học, điều gì rơi nhẹ xuống vỉa hè?', ans: 'Lá vàng', dist: ['Hạt mưa', 'Hoa trắng', 'Tuyết trắng'], exp: 'Câu thứ ba viết: "lá vàng rơi nhẹ xuống vỉa hè."' },
      ],
    },
    {
      title: 'Đôi bạn cùng tiến',
      passage: 'Hùng và Tuấn ngồi cùng bàn trong lớp 1/2. Hùng học giỏi môn Toán, còn Tuấn đọc chữ rất to và rõ ràng. Giờ ra chơi, hai bạn thường giúp nhau ôn bài. Cô giáo rất khen ngợi tình bạn của Hùng và Tuấn.',
      questions: [
        { q: 'Hùng và Tuấn học lớp nào?', ans: 'Lớp 1/2', dist: ['Lớp 1A', 'Lớp 2/1', 'Lớp 2B'], exp: 'Câu đầu viết: "Hùng và Tuấn ngồi cùng bàn trong lớp 1/2."' },
        { q: 'Bạn Hùng học giỏi môn nào?', ans: 'Môn Toán', dist: ['Môn Vẽ', 'Môn Hát', 'Môn Thể dục'], exp: 'Đoạn văn nêu: "Hùng học giỏi môn Toán."' },
        { q: 'Vì sao cô giáo khen ngợi hai bạn?', ans: 'Vì hai bạn thường giúp nhau ôn bài', dist: ['Vì hai bạn chạy rất nhanh', 'Vì hai bạn hát rất hay', 'Vì hai bạn vẽ tranh đẹp'], exp: 'Hai bạn thường giúp nhau ôn bài nên cô giáo rất khen ngợi.' },
      ],
    },
    {
      title: 'Con đường đến trường',
      passage: 'Con đường từ nhà An đến trường dài khoảng hai trăm mét. Hai bên đường trồng nhiều hàng cây xà cừ tỏa bóng mát. Mỗi sáng, An đi bộ cùng mẹ qua vạch kẻ đường an toàn để vào cổng trường.',
      questions: [
        { q: 'An đi đến trường cùng ai?', ans: 'Cùng mẹ', dist: ['Cùng anh trai', 'Cùng chú chó', 'Đi một mình'], exp: 'Câu cuối viết: "An đi bộ cùng mẹ..."' },
        { q: 'Hai bên đường trồng cây gì?', ans: 'Cây xà cừ', dist: ['Cây dừa', 'Cây thông', 'Cây chuối'], exp: 'Đoạn văn viết: "trồng nhiều hàng cây xà cừ tỏa bóng mát."' },
        { q: 'An qua đường ở đâu để đảm bảo an toàn?', ans: 'Qua vạch kẻ đường', dist: ['Chạy băng qua ngã tư', 'Leo qua dải phân cách', 'Đi giữa lòng đường'], exp: 'An đi qua vạch kẻ đường an toàn để vào cổng trường.' },
      ],
    },
    {
      title: 'Chú gà con tìm mẹ',
      passage: 'Chú gà con lông vàng óng mải mổ sâu nên bị lạc mẹ. Chú kêu chiếp chiếp gọi mẹ khắp góc sân. Nghe tiếng con, gà mẹ vội chạy lại giang đôi cánh ấm áp ôm lấy gà con vào lòng.',
      questions: [
        { q: 'Vì sao chú gà con bị lạc mẹ?', ans: 'Vì mải mổ sâu', dist: ['Vì ngủ quên', 'Vì đuổi theo bướm', 'Vì trời tối'], exp: 'Câu đầu viết: "mải mổ sâu nên bị lạc mẹ."' },
        { q: 'Khi bị lạc, gà con kêu như thế nào?', ans: 'Chiếp chiếp', dist: ['Meo meo', 'Ò ó o', 'Gâu gâu'], exp: 'Gà con kêu chiếp chiếp gọi mẹ.' },
      ],
    },
    {
      title: 'Quyển lịch treo tường',
      passage: 'Trên tường phòng khách nhà bé có treo một quyển lịch mới. Mỗi ngày, bé đều tự tay xé một tờ lịch cũ. Nhờ vậy, bé biết hôm nay là thứ mấy và sắp đến ngày cuối tuần đi thăm ông bà chưa.',
      questions: [
        { q: 'Quyển lịch được treo ở đâu?', ans: 'Trên tường phòng khách', dist: ['Trong phòng ngủ', 'Ngoài sân vườn', 'Trên bàn học'], exp: 'Câu đầu viết: "Trên tường phòng khách nhà bé có treo một quyển lịch mới."' },
        { q: 'Xem lịch giúp bé biết điều gì?', ans: 'Biết hôm nay là thứ mấy', dist: ['Biết thời tiết nắng mưa', 'Biết giờ đi ngủ', 'Biết tên các loài hoa'], exp: 'Nhờ xé lịch mỗi ngày, bé biết hôm nay là thứ mấy.' },
      ],
    },
  ];
  passagesG1.forEach((p) => {
    p.questions.forEach((item, idx) => {
      push({
        subject: 'tieng_viet',
        grade: 1,
        topic: 'Đọc hiểu đoạn văn',
        lesson: p.title,
        difficulty: idx === 0 ? 'nhan_biet' : 'thong_hieu',
        question_type: 'reading_comp',
        passage: p.passage,
        prompt: item.q,
        audio_text: `${p.passage} Câu hỏi: ${item.q}`,
        options: { choices: rotateChoices(item.ans, item.dist, idx) },
        correct_answer: item.ans,
        explanation: item.exp,
        points: 10,
        status: 'approved',
        source: 'seed',
      });
    });
  });

  // Thêm câu hỏi chính tả phân biệt ch/tr, s/x, r/d/gi, dấu hỏi/ngã (mcq - 30 câu)
  const spellingG1: Array<[string, string, [string, string, string], string]> = [
    ['Từ nào viết đúng chính tả: "con trâu" hay "con châu"?', 'con trâu', ['con châu', 'con sâu', 'con giâu'], '"con trâu" viết với âm đầu "tr".'],
    ['Từ nào viết đúng chính tả chỉ đồ dùng quét nhà?', 'cái chổi', ['cái trổi', 'cái sổi', 'cái xổi'], '"cái chổi" viết với âm đầu "ch".'],
    ['Từ nào viết đúng chính tả chỉ quả có vị chua?', 'quả chanh', ['quả tranh', 'quả sanh', 'quả xanh'], '"quả chanh" viết âm đầu "ch".'],
    ['Từ nào viết đúng chính tả chỉ bức tranh vẽ?', 'bức tranh', ['bức chanh', 'bức xanh', 'bức sanh'], '"bức tranh" viết âm đầu "tr".'],
    ['Từ nào viết đúng chính tả: "ngôi sao" hay "ngôi xao"?', 'ngôi sao', ['ngôi xao', 'ngôi dao', 'ngôi rao'], '"ngôi sao" viết âm đầu "s".'],
    ['Từ nào viết đúng chính tả chỉ màu sắc của lá cây?', 'xanh tươi', ['sanh tươi', 'chanh tươi', 'tranh tươi'], '"xanh tươi" viết âm đầu "x".'],
    ['Từ nào viết đúng chính tả chỉ phương tiện đi lại có hai bàn đạp?', 'xe đạp', ['se đạp', 'che đạp', 'tre đạp'], '"xe đạp" viết âm đầu "x".'],
    ['Từ nào viết đúng chính tả: "quyển sách" hay "quyển xách"?', 'quyển sách', ['quyển xách', 'quyển chách', 'quyển trách'], '"quyển sách" viết âm đầu "s".'],
    ['Từ nào viết đúng chính tả chỉ hành động giữ sạch bàn tay?', 'rửa tay', ['dửa tay', 'giửa tay', 'rữa tay'], '"rửa tay" viết âm đầu "r" và thanh hỏi.'],
    ['Từ nào viết đúng chính tả chỉ người dạy học?', 'cô giáo', ['cô dáo', 'cô ráo', 'cô giảo'], '"cô giáo" viết âm đầu "gi".'],
    ['Từ nào viết đúng chính tả: "gia đình" hay "da đình"?', 'gia đình', ['da đình', 'ra đình', 'già đình'], '"gia đình" viết với âm đầu "gi".'],
    ['Từ nào viết đúng chính tả: "dòng sông" hay "giòng sông"?', 'dòng sông', ['giòng sông', 'ròng sông', 'dòng xông'], '"dòng sông" viết với âm đầu "d" và "s".'],
    ['Từ nào viết đúng chính tả chỉ việc học sinh lắng nghe cô nói?', 'chú ý', ['trú ý', 'chủ ý', 'trủ ý'], '"chú ý" viết với âm đầu "ch".'],
    ['Từ nào viết đúng chính tả chỉ buổi sáng mặt trời mọc?', 'bình minh', ['bình mih', 'bình mưng', 'bìn minh'], '"bình minh" viết đúng chính tả với vần "inh".'],
    ['Từ nào viết đúng chính tả chỉ người viết chữ ngay ngắn?', 'nắn nót', ['nắng nót', 'nắn lót', 'nắng lót'], '"nắn nót" là từ láy âm đầu n.'],
    ['Từ nào viết đúng chính tả: "ngã tư" hay "ngả tư"?', 'ngã tư', ['ngả tư', 'ngã từ', 'ngà tư'], '"ngã tư" viết với dấu ngã (~).'],
    ['Từ nào viết đúng chính tả: "nghỉ ngơi" hay "nghĩ ngơi"?', 'nghỉ ngơi', ['nghĩ ngơi', 'ngỉ ngơi', 'ngĩ ngơi'], '"nghỉ ngơi" viết với "ngh" và thanh hỏi.'],
    ['Từ nào viết đúng chính tả: "suy nghĩ" hay "suy nghỉ"?', 'suy nghĩ', ['suy nghỉ', 'xuy nghĩ', 'xuy nghỉ'], '"suy nghĩ" viết với "s" và thanh ngã (~).'],
    ['Từ nào viết đúng chính tả chỉ con vật có vòi dài?', 'con voi', ['con doi', 'con roi', 'con gioi'], '"con voi" viết với âm đầu "v".'],
    ['Từ nào viết đúng chính tả chỉ loài chim báo mùa xuân?', 'chim én', ['chim ến', 'chim em', 'chim ên'], '"chim én" viết với vần "en" và thanh sắc.'],
    ['Từ nào viết đúng chính tả chỉ việc xếp hàng vào lớp?', 'xếp hàng', ['sếp hàng', 'xép hàng', 'sép hàng'], '"xếp hàng" viết với âm đầu "x".'],
    ['Từ nào viết đúng chính tả chỉ hạt nước rơi từ trời?', 'giọt mưa', ['dọt mưa', 'rọt mưa', 'giọt mư'], '"giọt mưa" viết với âm đầu "gi".'],
    ['Từ nào viết đúng chính tả: "cây tre" hay "cây che"?', 'cây tre', ['cây che', 'cây se', 'cây xe'], '"cây tre" viết với âm đầu "tr".'],
    ['Từ nào viết đúng chính tả: "che nắng" hay "tre nắng"?', 'che nắng', ['tre nắng', 'che lắng', 'tre lắng'], '"che nắng" viết với âm đầu "ch" và "n".'],
    ['Từ nào viết đúng chính tả chỉ bàn tay sạch sẽ?', 'sạch sẽ', ['xạch sẽ', 'sạch xẽ', 'xạch xẽ'], '"sạch sẽ" viết đúng với âm "s" và thanh ngã ở "sẽ".'],
    ['Từ nào viết đúng chính tả chỉ mùa cây cối đâm chồi?', 'mùa xuân', ['mùa suân', 'mùa xuôn', 'mùa suôn'], '"mùa xuân" viết với âm "x" và vần "uân".'],
    ['Từ nào viết đúng chính tả chỉ đồ chơi quay tròn?', 'chong chóng', ['trong tróng', 'chong tróng', 'trong chóng'], '"chong chóng" viết với âm đầu "ch".'],
    ['Từ nào viết đúng chính tả chỉ việc nói lời cảm ơn?', 'lễ phép', ['lể phép', 'lễ phét', 'lể phét'], '"lễ phép" viết thanh ngã (~) ở tiếng "lễ".'],
    ['Từ nào viết đúng chính tả: "quyển vở" hay "quyển vỡ"?', 'quyển vở', ['quyển vỡ', 'cuyển vở', 'quyển vỏ'], '"quyển vở" viết với dấu hỏi (?) trên "ơ".'],
    ['Từ nào viết đúng chính tả chỉ tiếng nước suối?', 'róc rách', ['dóc dách', 'gióc giách', 'róc dách'], '"róc rách" viết với âm đầu "r".'],
  ];
  spellingG1.forEach(([prompt, ans, dist, exp], idx) => {
    push({
      subject: 'tieng_viet',
      grade: 1,
      topic: 'Chính tả và dấu thanh',
      lesson: 'Phân biệt âm vần dễ nhầm',
      difficulty: idx < 15 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'mcq',
      prompt,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  return list;
}

// ============================================================================
// 2. TIẾNG VIỆT LỚP 2 (>= 220 câu hỏi chuẩn chương trình Lớp 2)
// ============================================================================
function buildVietnameseGrade2(): SeedQuestionRecord[] {
  const list: SeedQuestionRecord[] = [];
  const seenKeys = new Set<string>();
  const push = (q: SeedQuestionRecord) => {
    const key = `${q.question_type}::${q.prompt}::${q.passage ?? ''}::${JSON.stringify(q.options ?? {})}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    list.push(q);
  };

  // Dạng 1: Từ chỉ sự vật, hoạt động, đặc điểm, mẫu câu, dấu câu (mcq - 45 câu)
  const g2Mcq: Array<[string, string, [string, string, string], string, string]> = [
    ['Trong câu "Em là học sinh lớp 2.", từ nào chỉ sự vật?', 'học sinh', ['là', 'mới', 'rất'], '"học sinh" là từ chỉ người (sự vật).', 'Từ chỉ sự vật'],
    ['Trong câu "Đàn chim én bay lượn trên bầu trời.", từ nào chỉ hoạt động?', 'bay lượn', ['đàn chim én', 'bầu trời', 'trên'], '"bay lượn" là từ chỉ hoạt động của đàn chim.', 'Từ chỉ hoạt động'],
    ['Trong câu "Bông hoa hồng tỏa hương thơm ngát.", từ nào chỉ đặc điểm?', 'thơm ngát', ['bông hoa', 'tỏa hương', 'hoa hồng'], '"thơm ngát" miêu tả đặc điểm mùi hương.', 'Từ chỉ đặc điểm'],
    ['Câu "Bạn Lan đang tưới hoa ngoài vườn." thuộc mẫu câu nào?', 'Ai làm gì?', ['Ai là gì?', 'Ai thế nào?', 'Câu hỏi'], 'Bộ phận trả lời câu hỏi "làm gì?" là "đang tưới hoa ngoài vườn".', 'Mẫu câu'],
    ['Câu "Bố em là kỹ sư xây dựng." thuộc mẫu câu nào?', 'Ai là gì?', ['Ai làm gì?', 'Ai thế nào?', 'Câu cảm'], 'Mẫu câu "Ai là gì?" dùng để giới thiệu hoặc nêu nghề nghiệp.', 'Mẫu câu'],
    ['Câu "Mặt nước hồ Gươm xanh biếc." thuộc mẫu câu nào?', 'Ai thế nào?', ['Ai là gì?', 'Ai làm gì?', 'Câu khiến'], '"xanh biếc" trả lời cho câu hỏi "thế nào?".', 'Mẫu câu'],
    ['Cuối câu kể (ví dụ: "Hôm nay trời nắng đẹp") ta dùng dấu câu nào?', 'Dấu chấm (.)', ['Dấu chấm hỏi (?)', 'Dấu chấm than (!)', 'Dấu phẩy (,)'], 'Kết thúc câu kể dùng dấu chấm (.).', 'Dấu câu'],
    ['Cuối câu hỏi "Cậu đã làm xong bài tập chưa" cần điền dấu gì?', 'Dấu chấm hỏi (?)', ['Dấu chấm (.)', 'Dấu phẩy (,)', 'Dấu hai chấm (:)'], 'Câu hỏi kết thúc bằng dấu chấm hỏi (?).', 'Dấu câu'],
    ['Cuối câu bộc lộ cảm xúc "Ôi, bức tranh đẹp quá" nên dùng dấu gì?', 'Dấu chấm than (!)', ['Dấu chấm hỏi (?)', 'Dấu phẩy (,)', 'Dấu gạch ngang (-)'], 'Câu bộc lộ cảm xúc mạnh thường kết thúc bằng dấu chấm than (!).', 'Dấu câu'],
    ['Từ nào sau đây trái nghĩa với từ "siêng năng"?', 'lười biếng', ['chăm chỉ', 'cần cù', 'chịu khó'], '"lười biếng" trái nghĩa với "siêng năng".', 'Từ trái nghĩa'],
    ['Từ nào sau đây trái nghĩa với từ "cao"?', 'thấp', ['dài', 'lớn', 'rộng'], 'Cặp từ trái nghĩa: cao – thấp.', 'Từ trái nghĩa'],
    ['Từ nào sau đây đồng nghĩa (cùng nghĩa) với từ "dũng cảm"?', 'can đảm', ['nhút nhát', 'sợ hãi', 'yếu đuối'], '"dũng cảm" và "can đảm" đều chỉ người không sợ gian khó.', 'Từ đồng nghĩa'],
    ['Từ nào đồng nghĩa với từ "hiền lành"?', 'hiền hậu', ['hung dữ', 'nóng nảy', 'khó tính'], '"hiền lành" và "hiền hậu" đều chỉ tính nết tốt bụng, dịu dàng.', 'Từ đồng nghĩa'],
    ['Trong các từ sau, từ nào chỉ tình cảm gia đình?', 'yêu thương', ['bút mực', 'trường học', 'ghế đá'], '"yêu thương" là từ ngữ thể hiện tình cảm gia đình.', 'Vốn từ gia đình'],
    ['Bộ phận trả lời câu hỏi "Khi nào?" trong câu "Sáng sớm, bé tập thể dục." là:', 'Sáng sớm', ['bé', 'tập thể dục', 'thể dục'], '"Sáng sớm" chỉ thời gian, trả lời cho câu hỏi "Khi nào?".', 'Bộ phận câu'],
    ['Bộ phận trả lời câu hỏi "Ở đâu?" trong câu "Các bạn học sinh đang đọc sách trong thư viện." là:', 'trong thư viện', ['các bạn học sinh', 'đang đọc sách', 'đọc sách'], '"trong thư viện" chỉ địa điểm, trả lời câu hỏi "Ở đâu?".', 'Bộ phận câu'],
    ['Từ nào viết hoa đúng quy tắc tên riêng người Việt Nam?', 'Nguyễn Minh Anh', ['nguyễn Minh anh', 'Nguyễn minh Anh', 'nguyễn minh anh'], 'Tên riêng người Việt Nam viết hoa chữ cái đầu của tất cả các tiếng.', 'Quy tắc viết hoa'],
    ['Từ nào chỉ đồ vật quen thuộc trong lớp học?', 'bảng đen', ['cánh đồng', 'dòng sông', 'ngọn núi'], '"bảng đen" là đồ vật gắn liền với lớp học.', 'Vốn từ trường học'],
    ['Dòng nào chỉ gồm các từ chỉ hoạt động học tập?', 'đọc bài, viết chữ, làm toán', ['sách giáo khoa, thước kẻ, bút chì', 'chăm chỉ, ngoan ngoãn, lễ phép', 'bàn ghế, bảng đen, phấn trắng'], 'Đọc bài, viết chữ, làm toán đều là từ chỉ hoạt động.', 'Từ chỉ hoạt động'],
    ['Dòng nào chỉ gồm các từ chỉ đặc điểm của cây cối?', 'xanh tốt, sum suê, cao lớn', ['tưới cây, trồng hoa, nhổ cỏ', 'cây bàng, cây phượng, cây xoài', 'lá cây, cành cây, rễ cây'], 'Xanh tốt, sum suê, cao lớn là các từ miêu tả đặc điểm.', 'Từ chỉ đặc điểm'],
  ];
  g2Mcq.forEach(([prompt, ans, dist, exp, topic], idx) => {
    push({
      subject: 'tieng_viet',
      grade: 2,
      topic,
      lesson: topic,
      difficulty: idx < 10 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'mcq',
      prompt,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Thêm 25 cặp từ trái nghĩa / đồng nghĩa / phân loại từ (mcq)
  const oppPairs: Array<[string, string, [string, string, string]]> = [
    ['nhanh nhẹn', 'chậm chạp', ['vội vàng', 'linh hoạt', 'khéo léo']],
    ['sạch sẽ', 'bẩn thỉu', ['gọn gàng', 'ngăn nắp', 'tinh tươm']],
    ['ấm áp', 'lạnh lẽo', ['nóng nực', 'dịu dàng', 'êm ái']],
    ['vui vẻ', 'buồn bã', ['hớn hở', 'phấn khởi', 'tươi cười']],
    ['cứng', 'mềm', ['chắc', 'nặng', 'dày']],
    ['sáng', 'tối', ['rõ', 'đỏ', 'xanh']],
    ['rộng', 'hẹp', ['lớn', 'dài', 'cao']],
    ['nặng', 'nhẹ', ['to', 'dày', 'khó']],
    ['mới', 'cũ', ['đẹp', 'sạch', 'tốt']],
    ['gần', 'xa', ['sát', 'bên', 'ngay']],
    ['đúng', 'sai', ['hay', 'tốt', 'chuẩn']],
    ['ngọt', 'đắng', ['thơm', 'béo', 'ngậy']],
    ['đông đúc', 'vắng vẻ', ['nhộn nhịp', 'tấp nập', 'ồn ào']],
    ['khỏe mạnh', 'yếu ớt', ['cứng cáp', 'dẻo dai', 'tươi tỉnh']],
    ['thật thà', 'dối trá', ['trung thực', 'ngay thẳng', 'chân thành']],
    ['gọn gàng', 'bừa bộn', ['ngăn nắp', 'sạch đẹp', 'ngay ngắn']],
    ['dễ dàng', 'khó khăn', ['thuận lợi', 'đơn giản', 'nhẹ nhàng']],
    ['bắt đầu', 'kết thúc', ['khởi đầu', 'mở màn', 'tiếp tục']],
    ['đoàn kết', 'chia rẽ', ['gắn bó', 'thương yêu', 'hòa thuận']],
    ['im lặng', 'ồn ào', ['yên tĩnh', 'lặng lẽ', 'êm đềm']],
    ['kiên nhẫn', 'nóng vội', ['bình tĩnh', 'chịu khó', 'bền bỉ']],
    ['khiêm tốn', 'kiêu căng', ['lễ phép', 'nhã nhặn', 'giản dị']],
    ['tươi tốt', 'héo úa', ['xanh mướt', 'rực rỡ', 'mơn mởn']],
    ['khô ráo', 'ẩm ướt', ['thoáng mát', 'sạch bóng', 'nắng ráo']],
    ['an toàn', 'nguy hiểm', ['bình yên', 'vững chắc', 'ổn định']],
  ];
  oppPairs.forEach(([word, opp, dist], idx) => {
    push({
      subject: 'tieng_viet',
      grade: 2,
      topic: 'Từ đồng nghĩa, trái nghĩa',
      lesson: 'Từ trái nghĩa',
      difficulty: idx < 13 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'mcq',
      prompt: `Tìm từ trái nghĩa với từ "${word}":`,
      options: { choices: rotateChoices(opp, dist, idx) },
      correct_answer: opp,
      explanation: `Cặp từ trái nghĩa là "${word}" và "${opp}".`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 2: Điền chữ cái / âm / vần còn thiếu (fill_phonics - 26 câu chính tả lớp 2: l/n, ch/tr, s/x, r/d/gi, dấu hỏi/ngã, iêu/yêu)
  const g2Phonics: Array<{ masked: string; ans: string; dist: [string, string, string]; full: string }> = [
    { masked: '___àm việc (l hay n?)', ans: 'l', dist: ['n', 'd', 'r'], full: 'làm việc' },
    { masked: '___ấu cơm (n hay l?)', ans: 'n', dist: ['l', 'nh', 'ng'], full: 'nấu cơm' },
    { masked: 'cánh ___ồng (đ hay d?)', ans: 'đ', dist: ['d', 'r', 'gi'], full: 'cánh đồng' },
    { masked: '___ân trường (s hay x?)', ans: 's', dist: ['x', 'ch', 'tr'], full: 'sân trường' },
    { masked: 'hoa ___uyến chi (x hay s?)', ans: 'x', dist: ['s', 'ch', 'tr'], full: 'hoa xuyến chi' },
    { masked: '___iêng năng (s hay x?)', ans: 's', dist: ['x', 'ch', 'tr'], full: 'siêng năng' },
    { masked: '___ân ái (th hay t?)', ans: 'th', dist: ['t', 'tr', 'ch'], full: 'thân ái' },
    { masked: 'tình ___ương (th hay t?)', ans: 'th', dist: ['t', 'tr', 'ch'], full: 'tình thương' },
    { masked: '___ăm chỉ (ch hay tr?)', ans: 'ch', dist: ['tr', 'x', 's'], full: 'chăm chỉ' },
    { masked: '___ồng cây (tr hay ch?)', ans: 'tr', dist: ['ch', 's', 'x'], full: 'trồng cây' },
    { masked: '___úp đỡ (gi hay d?)', ans: 'gi', dist: ['d', 'r', 'v'], full: 'giúp đỡ' },
    { masked: '___ạy học (d hay gi?)', ans: 'd', dist: ['gi', 'r', 'đ'], full: 'dạy học' },
    { masked: '___ực rỡ (r hay d?)', ans: 'r', dist: ['d', 'gi', 'l'], full: 'rực rỡ' },
    { masked: 'kỷ ___iệm (n hay l?)', ans: 'n', dist: ['l', 'nh', 'm'], full: 'kỷ niệm' },
    { masked: '___ịch sử (l hay n?)', ans: 'l', dist: ['n', 'r', 'd'], full: 'lịch sử' },
    { masked: '___ũng cảm (d hay gi?)', ans: 'd', dist: ['gi', 'r', 'đ'], full: 'dũng cảm' },
    { masked: '___ữ gìn (gi hay d?)', ans: 'gi', dist: ['d', 'r', 'ch'], full: 'giữ gìn' },
    { masked: '___òng sông (d hay r?)', ans: 'd', dist: ['r', 'gi', 'đ'], full: 'dòng sông' },
    { masked: '___éo léo (kh hay h?)', ans: 'kh', dist: ['h', 'k', 'gh'], full: 'khéo léo' },
    { masked: '___iểm tra (k hay c?)', ans: 'k', dist: ['c', 'q', 'g'], full: 'kiểm tra' },
    { masked: '___inh nghiệm (k hay c?)', ans: 'k', dist: ['c', 'q', 'kh'], full: 'kinh nghiệm' },
    { masked: '___ến trúc (k hay c?)', ans: 'k', dist: ['c', 'g', 't'], full: 'kiến trúc' },
    { masked: '___iều quý (y hay i?)', ans: 'i', dist: ['y', 'u', 'e'], full: 'điều quý (điều)' },
    { masked: '___êu quý (y hay i?)', ans: 'y', dist: ['i', 'u', 'ê'], full: 'yêu quý' },
    { masked: 's___ nghĩ (uy hay ui?)', ans: 'uy', dist: ['ui', 'ơi', 'ai'], full: 'suy nghĩ' },
    { masked: 'kể ch___ (uyện hay uyên?)', ans: 'uyện', dist: ['uyên', 'iến', 'iện'], full: 'kể chuyện' },
  ];
  g2Phonics.forEach((p, idx) => {
    push({
      subject: 'tieng_viet',
      grade: 2,
      topic: 'Chính tả lớp 2',
      lesson: 'Chính tả âm vần',
      difficulty: idx < 13 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'fill_phonics',
      prompt: `Điền âm hoặc vần đúng chính tả vào chỗ trống: ${p.masked}`,
      options: { choices: rotateChoices(p.ans, p.dist, idx) },
      correct_answer: p.ans,
      explanation: `Viết đúng chính tả là "${p.full}" (điền "${p.ans}").`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 3: Điền từ thích hợp vào chỗ trống (fill_word - 28 câu)
  const g2FillWord: Array<[string, string, [string, string, string]]> = [
    ['Mùa xuân về, cây cối ___ chồi nảy lộc.', 'đâm', ['rụng', 'khô', 'ngủ']],
    ['Thầy giáo giảng bài rất dễ ___ giúp cả lớp mau tiến bộ.', 'hiểu', ['quên', 'ngủ', 'buồn']],
    ['Bầu trời đêm đầy ___ lấp lánh như ngàn viên ngọc.', 'sao', ['nắng', 'mưa', 'lá']],
    ['Các bạn học sinh xếp hàng ___ ngắn vào lớp.', 'ngay', ['xiên', 'chậm', 'buồn']],
    ['Ông bà luôn ___ bảo con cháu phải sống thật thà.', 'dạy', ['hỏi', 'mắng', 'quên']],
    ['Cơn mưa rào làm không khí trở nên ___ mẻ.', 'mát', ['nóng', 'bụi', 'khô']],
    ['Dòng sông quê em hiền hòa uốn ___ qua cánh đồng.', 'lượn', ['đứng', 'ngồi', 'bay']],
    ['Hoa sen trong đầm tỏa hương ___ dịu nhẹ.', 'thơm', ['chua', 'mặn', 'cay']],
    ['Em luôn ___ trọng và biết ơn công lao thầy cô.', 'kính', ['nhìn', 'chờ', 'gọi']],
    ['Bé giúp mẹ ___ gọn đồ chơi sau khi chơi xong.', 'xếp', ['vứt', 'xé', 'ném']],
    ['Tiếng trống trường rộn rã báo hiệu năm học mới bắt ___.', 'đầu', ['cuối', 'sau', 'trước']],
    ['Chú bồ câu trắng tung cánh ___ lên bầu trời hòa bình.', 'bay', ['bơi', 'bò', 'chạy']],
    ['Cả gia đình em quây ___ bên mâm cơm ấm cúng.', 'quần', ['áo', 'bàn', 'ghế']],
    ['Bạn Hoa có giọng hát trong ___ như tiếng họa mi.', 'trẻo', ['đục', 'trầm', 'khàn']],
    ['Những tia nắng ban mai chiếu ___ qua khe cửa sổ.', 'rọi', ['tắt', 'chìm', 'trốn']],
    ['Em cần giữ gìn vệ sinh chung để trường lớp luôn ___ đẹp.', 'xanh', ['bẩn', 'tối', 'cũ']],
    ['Con đường làng rợp ___ tre xanh mát rượi.', 'bóng', ['nắng', 'mưa', 'lửa']],
    ['Bác sĩ tận tình ___ bệnh cho các em nhỏ.', 'chữa', ['học', 'vẽ', 'đọc']],
    ['Chúng em thi đua học ___ để xứng đáng là con ngoan trò giỏi.', 'tốt', ['kém', 'chậm', 'lười']],
    ['Mỗi ngày đến trường là một ngày ___.', 'vui', ['buồn', 'mệt', 'chán']],
    ['Chú ong chăm chỉ đi ___ mật từ sáng sớm.', 'tìm', ['ngủ', 'chơi', 'trốn']],
    ['Bờ biển quê hương có bãi cát trắng ___ trải dài.', 'mịn', ['đen', 'cứng', 'nhọn']],
    ['Mẹ khâu lại chiếc cúc áo bị ___ cho em.', 'đứt', ['mới', 'đẹp', 'sáng']],
    ['Khi qua đường, em phải nhìn ___ nhìn phải cẩn thận.', 'trái', ['lên', 'xuống', 'sau']],
    ['Sách là người ___ tốt giúp ta mở mang kiến thức.', 'bạn', ['cây', 'nhà', 'đèn']],
    ['Gió thu thổi nhẹ làm mặt hồ gợn ___ lăn tăn.', 'sóng', ['núi', 'đá', 'cây']],
    ['Em nhớ mang áo ___ khi trời chuyển lạnh.', 'ấm', ['mỏng', 'ngắn', 'cũ']],
    ['Đoàn kết là sức mạnh giúp tập thể lớp ___ bộ.', 'tiến', ['lùi', 'đứng', 'dừng']],
  ];
  g2FillWord.forEach(([prompt, ans, dist], idx) => {
    push({
      subject: 'tieng_viet',
      grade: 2,
      topic: 'Luyện từ và câu',
      lesson: 'Điền từ vào đoạn câu',
      difficulty: idx < 14 ? 'thong_hieu' : 'van_dung',
      question_type: 'fill_word',
      prompt: `Điền từ thích hợp nhất vào chỗ trống: "${prompt}"`,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: `Điền từ "${ans}" tạo nên câu văn giàu hình ảnh và đúng nghĩa.`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 4: Ghép tiếng/từ với hình ảnh (match_image - 20 câu)
  const g2Images: Array<{ key: string; label: string; dist: [string, string, string]; desc: string }> = [
    { key: 'clock', label: 'đồng hồ chỉ giờ', dist: ['la bàn', 'cái cân', 'nhiệt kế'], desc: 'Dụng cụ đo thời gian' },
    { key: 'ruler', label: 'thước đo độ dài', dist: ['cái compa', 'cục tẩy', 'bút sáp'], desc: 'Thước có vạch chia xăng-ti-mét' },
    { key: 'flower', label: 'đóa hoa rực rỡ', dist: ['nhánh cây khô', 'đám cỏ dại', 'hòn sỏi'], desc: 'Đóa hoa tươi khoe sắc' },
    { key: 'boat', label: 'thuyền buồm ra khơi', dist: ['xe buýt', 'xe cứu hỏa', 'máy kéo'], desc: 'Thuyền căng buồm trên biển' },
    { key: 'book', label: 'cuốn sách tri thức', dist: ['tờ lịch', 'bức thư', 'tấm thiệp'], desc: 'Sách mở sẵn trang chữ' },
    { key: 'sun', label: 'vầng thái dương', dist: ['vầng trăng', 'ngọn đèn', 'ngọn nến'], desc: 'Mặt trời rực rỡ ánh vàng' },
    { key: 'tree', label: 'cây xanh bóng mát', dist: ['cột điện', 'tòa nhà', 'ngọn tháp'], desc: 'Cây cổ thụ tán lá xanh' },
    { key: 'house', label: 'mái ấm gia đình', dist: ['công viên', 'siêu thị', 'bến xe'], desc: 'Ngôi nhà thân thương' },
    { key: 'bird', label: 'chim nhỏ hót vang', dist: ['chú ếch', 'chú rùa', 'chú ốc'], desc: 'Chim non tung cánh' },
    { key: 'pencil', label: 'bút chì tập viết', dist: ['cái kéo', 'hồ dán', 'bút lông'], desc: 'Bút chì nhọn đầu' },
    { key: 'apple', label: 'trái cây bổ dưỡng', dist: ['viên kẹo', 'cái bánh', 'ly kem'], desc: 'Quả táo đỏ chín mọng' },
    { key: 'fish', label: 'cá bơi dưới hồ', dist: ['chim bay trên trời', 'thỏ chạy trong rừng', 'ong tìm hoa'], desc: 'Cá bơi lội tung tăng' },
    { key: 'star', label: 'ngôi sao lấp lánh', dist: ['hạt mưa', 'cầu vồng', 'tia chớp'], desc: 'Ngôi sao năm cánh' },
    { key: 'moon', label: 'trăng lưỡi liềm', dist: ['trăng rằm tròn', 'mặt trời', 'đám mây'], desc: 'Vầng trăng khuyết ban đêm' },
    { key: 'bicycle', label: 'xe đạp đến trường', dist: ['xe máy', 'tàu hỏa', 'ca nô'], desc: 'Phương tiện thân thiện môi trường' },
    { key: 'bag', label: 'hành trang đến lớp', dist: ['vali du lịch', 'túi đi chợ', 'hộp quà'], desc: 'Cặp sách học sinh' },
    { key: 'leaf', label: 'chiếc lá xanh biếc', dist: ['cánh hoa', 'quả chín', 'rễ cây'], desc: 'Chiếc lá tươi trên cành' },
    { key: 'cloud', label: 'đám mây trắng muốt', dist: ['ngọn núi', 'bãi biển', 'cánh đồng'], desc: 'Mây trôi nhẹ trên bầu trời' },
    { key: 'cat', label: 'mèo con tinh nghịch', dist: ['cún con', 'gà con', 'vịt con'], desc: 'Chú mèo nhỏ dễ thương' },
    { key: 'banana', label: 'quả chuối chín vàng', dist: ['quả bưởi', 'quả na', 'quả mận'], desc: 'Chuối vàng thơm ngọt' },
  ];
  g2Images.forEach((item, idx) => {
    push({
      subject: 'tieng_viet',
      grade: 2,
      topic: 'Từ ngữ và hình ảnh',
      lesson: 'Liên kết từ ngữ',
      difficulty: 'nhan_biet',
      question_type: 'match_image',
      prompt: `Quan sát hình ảnh và chọn cụm từ miêu tả phù hợp nhất:`,
      image_svg: item.key,
      options: {
        choices: rotateChoices(item.label, item.dist, idx),
        visualData: { kind: 'image_word', imageKey: item.key, caption: item.desc },
      },
      correct_answer: item.label,
      explanation: `Hình ảnh tương ứng với cụm từ "${item.label}".`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 5: Nối câu hỏi với câu trả lời / Nối cặp từ (match_pairs - 22 câu)
  const g2PairSets: Array<{ title: string; pairs: Array<[string, string]> }> = [
    { title: 'Mẫu câu Ai là gì? - Ai làm gì? - Ai thế nào?', pairs: [['Bố em là bác sĩ.', 'Ai là gì?'], ['Mẹ đang nấu cơm.', 'Ai làm gì?'], ['Bầu trời xanh ngắt.', 'Ai thế nào?']] },
    { title: 'Nối từ với nhóm từ phù hợp', pairs: [['giáo viên, học sinh', 'Từ chỉ người'], ['giảng bài, chép bài', 'Từ chỉ hoạt động'], ['chăm chỉ, lễ phép', 'Từ chỉ đặc điểm']] },
    { title: 'Nối cặp từ trái nghĩa', pairs: [['siêng năng', 'lười biếng'], ['dũng cảm', 'nhút nhát'], ['đoàn kết', 'chia rẽ']] },
    { title: 'Nối cặp từ đồng nghĩa', pairs: [['ba má', 'bố mẹ'], ['trung thực', 'thật thà'], ['nhân hậu', 'hiền lành']] },
    { title: 'Nối dấu câu với công dụng', pairs: [['Dấu chấm (.)', 'Kết thúc câu kể'], ['Dấu chấm hỏi (?)', 'Kết thúc câu hỏi'], ['Dấu chấm than (!)', 'Kết thúc câu bộc lộ cảm xúc']] },
    { title: 'Nối câu hỏi với câu trả lời đúng', pairs: [['Khi nào hoa phượng nở?', 'Vào mùa hè'], ['Ai chăm sóc bệnh nhân?', 'Bác sĩ'], ['Học sinh đến trường để làm gì?', 'Để học tập và rèn luyện']] },
    { title: 'Nối thành ngữ dân gian quen thuộc', pairs: [['Học thầy không tày', 'học bạn'], ['Có công mài sắt', 'có ngày nên kim'], ['Ăn quả nhớ', 'kẻ trồng cây']] },
    { title: 'Nối nghề nghiệp với công việc', pairs: [['Bác nông dân', 'trồng lúa, trồng rau'], ['Chú công nhân', 'xây dựng nhà cửa'], ['Cô giáo', 'dạy dỗ học sinh']] },
    { title: 'Nối con vật với đặc điểm nổi bật', pairs: [['Chú sóc', 'leo trèo nhanh thoăn thoắt'], ['Chú rùa', 'bò chậm chạp'], ['Chú công', 'có bộ lông sặc sỡ']] },
    { title: 'Nối bộ phận câu trả lời câu hỏi', pairs: [['Sáng nay', 'Khi nào?'], ['Ngoài sân trường', 'Ở đâu?'], ['Bằng chiếc bút mực', 'Bằng gì?']] },
    { title: 'Nối cặp từ chỉ hoạt động ở trường', pairs: [['Đọc', 'sách giáo khoa'], ['Viết', 'vào vở ô li'], ['Nghe', 'cô giáo giảng bài']] },
    { title: 'Nối sự vật thiên nhiên với âm thanh', pairs: [['Tiếng gió', 'vi vu'], ['Tiếng suối', 'róc rách'], ['Tiếng sấm', 'ì ầm']] },
    { title: 'Nối lời chúc phù hợp với dịp lễ', pairs: [['Ngày Nhà giáo 20/11', 'Kính chúc thầy cô mạnh khỏe!'], ['Ngày Tết Nguyên đán', 'Chúc ông bà sống lâu trăm tuổi!'], ['Sinh nhật bạn', 'Chúc bạn thêm tuổi mới học giỏi!']] },
    { title: 'Nối tên địa danh hoặc mùa với đặc trưng', pairs: [['Mùa xuân', 'tết trồng cây'], ['Mùa thu', 'ngày khai trường'], ['Mùa đông', 'gió bấc se lạnh']] },
    { title: 'Nối biện pháp giữ gìn sức khỏe', pairs: [['Đánh răng', 'sáng và tối mỗi ngày'], ['Tập thể dục', 'giúp cơ thể dẻo dai'], ['Ăn nhiều rau xanh', 'bổ sung vitamin']] },
    { title: 'Nối từ chỉ màu sắc với sự vật', pairs: [['Xanh ngắt', 'bầu trời'], ['Vàng óng', 'cánh đồng lúa chín'], ['Đỏ thắm', 'cánh hoa phượng']] },
    { title: 'Nối hành động với đức tính tốt', pairs: [['Nhặt được của rơi trả người mất', 'Trung thực'], ['Giúp đỡ bạn khi bạn ốm', 'Nhân ái'], ['Tự giác làm hết bài tập', 'Chăm chỉ']] },
    { title: 'Nối từ chỉ đồ dùng với công dụng', pairs: [['Quyển từ điển', 'tra nghĩa của từ'], ['Thời khóa biểu', 'xem lịch học các môn'], ['Thẻ thư viện', 'dùng để mượn sách']] },
    { title: 'Nối câu chuyện với bài học ý nghĩa', pairs: [['Rùa và Thỏ', 'Không được chủ quan, kiêu ngạo'], ['Cây khế', 'Sống hiền lành, không tham lam'], ['Tấm Cám', 'Ở hiền gặp lành']] },
    { title: 'Nối bộ phận cây với vai trò', pairs: [['Rễ cây', 'hút nước và chất dinh dưỡng'], ['Lá cây', 'quang hợp tạo bóng mát'], ['Hoa', 'kết thành quả và hạt']] },
    { title: 'Nối phép lịch sự khi giao tiếp', pairs: [['Khi muốn hỏi bài cô giáo', 'Em giơ tay xin phép'], ['Khi nhận quà từ người lớn', 'Em nhận bằng hai tay và cảm ơn'], ['Khi đến muộn', 'Em gõ cửa xin phép vào lớp']] },
    { title: 'Nối cặp từ mở rộng vốn từ biển cả', pairs: [['Sóng biển', 'vỗ rì rào'], ['Hải âu', 'chao liệng trên mặt nước'], ['San hô', 'nằm dưới đáy biển']] },
  ];
  g2PairSets.forEach((ps, idx) => {
    const pairs = ps.pairs.map((p, i) => ({ id: `p${i + 1}`, left: p[0], right: p[1] }));
    const correctMap: Record<string, string> = {};
    pairs.forEach((p) => {
      correctMap[p.id] = p.right;
    });
    push({
      subject: 'tieng_viet',
      grade: 2,
      topic: 'Nối câu và mở rộng vốn từ',
      lesson: ps.title,
      difficulty: idx < 11 ? 'thong_hieu' : 'van_dung',
      question_type: 'match_pairs',
      prompt: `Nối mỗi ý ở cột trái với nội dung tương ứng ở cột phải (${ps.title}):`,
      options: { pairs },
      correct_answer: correctMap,
      explanation: `Đáp án đúng: ${pairs.map((p) => `"${p.left}" → "${p.right}"`).join('; ')}.`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 6: Sắp xếp từ thành câu hoàn chỉnh (order_words - 26 câu)
  const sentencesG2: string[][] = [
    ['Chúng', 'em', 'là', 'học', 'sinh', 'lớp', 'hai'],
    ['Mỗi', 'sáng', 'ông', 'em', 'thường', 'tập', 'thể', 'dục'],
    ['Cô', 'giáo', 'em', 'rất', 'dịu', 'dàng', 'và', 'tận', 'tụy'],
    ['Mùa', 'thu', 'lá', 'vàng', 'rơi', 'khắp', 'sân', 'trường'],
    ['Em', 'rất', 'thích', 'đọc', 'sách', 'trong', 'thư', 'viện'],
    ['Những', 'chú', 'ong', 'chăm', 'chỉ', 'đi', 'tìm', 'mật'],
    ['Cánh', 'đồng', 'lúa', 'chín', 'vàng', 'óng', 'ả'],
    ['Bạn', 'Minh', 'luôn', 'giúp', 'đỡ', 'bạn', 'bè'],
    ['Gia', 'đình', 'em', 'sống', 'rất', 'hòa', 'thuận'],
    ['Bầu', 'trời', 'sau', 'cơn', 'mưa', 'trong', 'xanh', 'trở', 'lại'],
    ['Em', 'cần', 'giữ', 'gìn', 'môi', 'trường', 'xanh', 'sạch', 'đẹp'],
    ['Tiếng', 'chim', 'hót', 'vang', 'lên', 'trong', 'vườn', 'cây'],
    ['Bố', 'dẫn', 'em', 'đi', 'thăm', 'vườn', 'bách', 'thú'],
    ['Học', 'tốt', 'mỗi', 'ngày', 'là', 'niềm', 'vui', 'của', 'em'],
    ['Hoa', 'sen', 'nở', 'rộ', 'tỏa', 'hương', 'thơm', 'ngát'],
    ['Các', 'bạn', 'nhỏ', 'tung', 'tăng', 'cắp', 'sách', 'tới', 'trường'],
    ['Bé', 'biết', 'nói', 'lời', 'cảm', 'ơn', 'khi', 'nhận', 'quà'],
    ['Dòng', 'sông', 'quê', 'hương', 'hiền', 'hòa', 'uốn', 'quanh'],
    ['Mẹ', 'luôn', 'khuyên', 'em', 'phải', 'sống', 'trung', 'thực'],
    ['Trên', 'cành', 'cao', 'bầy', 'chim', 'sâu', 'ríu', 'rít'],
    ['Chiều', 'chủ', 'nhật', 'cả', 'nhà', 'cùng', 'dọn', 'dẹp', 'vườn'],
    ['Em', 'kính', 'chúc', 'thầy', 'cô', 'luôn', 'mạnh', 'khỏe'],
    ['Ánh', 'nắng', 'ban', 'mai', 'ấm', 'áp', 'chan', 'hòa'],
    ['Đàn', 'bướm', 'nhiều', 'màu', 'sắc', 'bay', 'lượn', 'quanh', 'hoa'],
    ['Thư', 'viện', 'trường', 'em', 'có', 'rất', 'nhiều', 'sách', 'hay'],
    ['Cả', 'lớp', 'hăng', 'hái', 'giơ', 'tay', 'phát', 'biểu'],
  ];
  sentencesG2.forEach((words, idx) => {
    const shuffled = [...words].sort((a, b) => ((a.length * 11 + idx) % 7) - ((b.length * 5 + idx) % 7));
    if (shuffled.join(' ') === words.join(' ')) shuffled.reverse();
    push({
      subject: 'tieng_viet',
      grade: 2,
      topic: 'Sắp xếp câu',
      lesson: 'Xếp từ thành câu đúng ngữ pháp',
      difficulty: idx < 13 ? 'thong_hieu' : 'van_dung',
      question_type: 'order_words',
      prompt: `Sắp xếp các từ sau thành câu hoàn chỉnh:`,
      options: { words: shuffled },
      correct_answer: words,
      explanation: `Câu hoàn chỉnh là: "${words.join(' ')}."`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 7: Tìm từ khác nhóm (odd_one_out - 26 câu)
  const oddG2: Array<{ group: [string, string, string]; odd: string; reason: string }> = [
    { group: ['bác sĩ', 'giáo viên', 'kỹ sư'], odd: 'bệnh viện', reason: 'Ba từ kia chỉ nghề nghiệp; "bệnh viện" chỉ địa điểm.' },
    { group: ['chăm chỉ', 'siêng năng', 'cần cù'], odd: 'lười biếng', reason: 'Ba từ kia chỉ đức tính tốt; "lười biếng" mang nghĩa trái ngược.' },
    { group: ['thư viện', 'phòng học', 'sân trường'], odd: 'bài tập', reason: 'Ba từ kia chỉ nơi chốn ở trường học.' },
    { group: ['hoa hồng', 'hoa cúc', 'hoa phượng'], odd: 'cây bàng', reason: 'Ba từ kia là tên loài hoa; cây bàng là cây bóng mát.' },
    { group: ['bút mực', 'thước kẻ', 'ê ke'], odd: 'đọc sách', reason: 'Ba từ kia là từ chỉ sự vật; "đọc sách" là hoạt động.' },
    { group: ['nói năng lễ phép', 'chào hỏi người lớn', 'nhường chỗ cho em nhỏ'], odd: 'ngắt lời người khác', reason: 'Ba cụm từ kia thể hiện phép lịch sự.' },
    { group: ['rộng lớn', 'bao la', 'mênh mông'], odd: 'nhỏ bé', reason: 'Rộng lớn, bao la, mênh mông là các từ cùng nghĩa.' },
    { group: ['sông Hồng', 'sông Cửu Long', 'sông Hương'], odd: 'núi Ba Vì', reason: 'Ba từ kia là tên các dòng sông.' },
    { group: ['xuân', 'hạ', 'thu'], odd: 'nắng', reason: 'Xuân, hạ, thu là tên các mùa trong năm.' },
    { group: ['bơi lội', 'nhảy dây', 'đá cầu'], odd: 'quả bóng', reason: 'Ba từ kia là hoạt động thể thao.' },
    { group: ['ông bà', 'cha mẹ', 'anh chị'], odd: 'hàng xóm', reason: 'Ba từ kia chỉ người thân ruột thịt trong gia đình.' },
    { group: ['tươi cười', 'vui vẻ', 'hớn hở'], odd: 'ủ rũ', reason: 'Ba từ kia chỉ tâm trạng vui.' },
    { group: ['chim bồ câu', 'chim họa mi', 'chim sẻ'], odd: 'cá heo', reason: 'Ba từ kia là các loài chim.' },
    { group: ['cà chua', 'su hào', 'bắp cải'], odd: 'con tôm', reason: 'Ba từ kia là các loại rau củ.' },
    { group: ['học tập', 'luyện viết', 'làm toán'], odd: 'sạch sẽ', reason: 'Ba từ kia chỉ hoạt động học tập.' },
    { group: ['dũng cảm', 'gan dạ', 'can đảm'], odd: 'rụt rè', reason: 'Ba từ kia đồng nghĩa với nhau.' },
    { group: ['xanh biếc', 'đỏ thắm', 'vàng tươi'], odd: 'thơm ngát', reason: 'Ba từ kia chỉ màu sắc; "thơm ngát" chỉ mùi hương.' },
    { group: ['lúa', 'ngô', 'khoai'], odd: 'bàn học', reason: 'Ba từ kia là cây lương thực.' },
    { group: ['sách giáo khoa', 'truyện cổ tích', 'tập đọc'], odd: 'cái bảng', reason: 'Ba từ kia là các loại sách.' },
    { group: ['hỏi thăm', 'chia sẻ', 'giúp đỡ'], odd: 'tranh giành', reason: 'Ba từ kia là hành động đẹp với bạn bè.' },
    { group: ['tròn trịa', 'vuông vức', 'ngay ngắn'], odd: 'chạy nhảy', reason: 'Ba từ kia là từ chỉ đặc điểm.' },
    { group: ['biển cả', 'đại dương', 'hồ nước'], odd: 'sa mạc', reason: 'Ba từ kia chỉ vùng có nhiều nước.' },
    { group: ['bếp ga', 'nồi cơm', 'cái chảo'], odd: 'giường ngủ', reason: 'Ba từ kia là đồ dùng nhà bếp.' },
    { group: ['tiếng Việt', 'môn Toán', 'Tự nhiên và Xã hội'], odd: 'sân chơi', reason: 'Ba từ kia là tên các môn học.' },
    { group: ['hiền hậu', 'tốt bụng', 'nhân ái'], odd: 'ích kỷ', reason: 'Ba từ kia chỉ lòng tốt.' },
    { group: ['lấp lánh', 'lung linh', 'óng ánh'], odd: 'im ắng', reason: 'Ba từ kia miêu tả ánh sáng; "im ắng" miêu tả âm thanh.' },
  ];
  oddG2.forEach((g, idx) => {
    push({
      subject: 'tieng_viet',
      grade: 2,
      topic: 'Phân loại vốn từ',
      lesson: 'Tìm từ khác nhóm',
      difficulty: idx < 13 ? 'thong_hieu' : 'van_dung',
      question_type: 'odd_one_out',
      prompt: `Chọn từ hoặc cụm từ KHÔNG cùng nhóm với các từ còn lại:`,
      options: { choices: rotateChoices(g.odd, g.group, idx) },
      correct_answer: g.odd,
      explanation: g.reason,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 8: Đọc hiểu văn bản và câu chuyện (reading_comp - 30 câu từ 10 bài đọc lớp 2)
  const passagesG2: Array<{
    title: string;
    passage: string;
    questions: Array<{ q: string; ans: string; dist: [string, string, string]; exp: string }>;
  }> = [
    {
      title: 'Cây bàng sân trường',
      passage: 'Giữa sân trường em sừng sững một cây bàng già. Mùa xuân, cây đâm chồi nảy lộc xanh mơn mởn. Mùa hè, tán lá xòe rộng như chiếc ô xanh khổng lồ che mát cho chúng em vui chơi. Mùa thu, lá bàng chuyển sang màu đỏ tía rồi rụng dần khi đông sang. Dù qua bốn mùa đổi thay, cây bàng vẫn là người bạn thân thiết của học sinh.',
      questions: [
        { q: 'Vào mùa hè, tán lá cây bàng được so sánh với hình ảnh nào?', ans: 'Chiếc ô xanh khổng lồ', dist: ['Đám mây trắng', 'Ngọn lửa hồng', 'Cánh buồm lớn'], exp: 'Đoạn văn viết: "tán lá xòe rộng như chiếc ô xanh khổng lồ".' },
        { q: 'Lá bàng chuyển sang màu đỏ tía vào mùa nào?', ans: 'Mùa thu', dist: ['Mùa xuân', 'Mùa hè', 'Mùa đông'], exp: 'Câu văn nêu: "Mùa thu, lá bàng chuyển sang màu đỏ tía".' },
        { q: 'Ý nghĩa chính của đoạn văn là gì?', ans: 'Ca ngợi vẻ đẹp bốn mùa và sự gắn bó của cây bàng với học sinh', dist: ['Hướng dẫn cách trồng cây bàng', 'Kể về một buổi lao động trồng cây', 'Tả các trò chơi trong giờ ra chơi'], exp: 'Đoạn văn tả vẻ đẹp cây bàng qua bốn mùa và tình cảm gắn bó với học sinh.' },
      ],
    },
    {
      title: 'Chiếc đồng hồ báo thức',
      passage: 'Sinh nhật lên bảy, bố tặng cho Hải một chiếc đồng hồ báo thức hình chú gà trống màu vàng. Sáng nào đúng sáu giờ, đồng hồ cũng reo vang: "Ò ó o... dậy đi học thôi!". Nhờ người bạn nhỏ chăm chỉ này, Hải không bao giờ đi học muộn và luôn chuẩn bị sách vở chu đáo trước giờ lên lớp.',
      questions: [
        { q: 'Ai tặng cho Hải chiếc đồng hồ báo thức?', ans: 'Bố của Hải', dist: ['Mẹ của Hải', 'Ông nội', 'Cô giáo'], exp: 'Câu đầu viết: "bố tặng cho Hải một chiếc đồng hồ báo thức".' },
        { q: 'Chiếc đồng hồ có hình dáng gì?', ans: 'Hình chú gà trống màu vàng', dist: ['Hình chú mèo trắng', 'Hình ngôi sao xanh', 'Hình bông hoa đỏ'], exp: 'Đoạn văn miêu tả: "hình chú gà trống màu vàng".' },
        { q: 'Chiếc đồng hồ giúp ích gì cho Hải?', ans: 'Giúp Hải dậy đúng giờ và không bao giờ đi học muộn', dist: ['Giúp Hải giải bài tập toán nhanh hơn', 'Giúp Hải hát hay hơn', 'Giúp Hải viết chữ đẹp hơn'], exp: 'Nhờ đồng hồ, Hải luôn dậy đúng giờ và chuẩn bị bài chu đáo.' },
      ],
    },
    {
      title: 'Hai chú kiến và hạt gạo',
      passage: 'Một chú kiến nhỏ tìm thấy một hạt gạo trắng ngần nhưng hạt gạo quá nặng, một mình chú không sao vác về tổ được. Đang loay hoay thì một người bạn kiến khác chạy tới. Hai chú cùng hợp sức nâng hạt gạo lên vai và nhẹ nhàng đưa về tổ trước khi trời đổ mưa. Kiến nhỏ mỉm cười nhận ra sức mạnh kỳ diệu của tinh thần đoàn kết.',
      questions: [
        { q: 'Vì sao ban đầu chú kiến không đưa được hạt gạo về tổ?', ans: 'Vì hạt gạo quá nặng đối với một chú kiến', dist: ['Vì hạt gạo bị ướt nước mưa', 'Vì chú kiến quên đường về tổ', 'Vì có chú chim giành mất'], exp: 'Hạt gạo quá nặng nên một mình chú kiến không vác nổi.' },
        { q: 'Nhờ đâu hai chú kiến mang được hạt gạo về tổ?', ans: 'Nhờ cùng hợp sức, đoàn kết giúp đỡ nhau', dist: ['Nhờ có gió thổi giúp', 'Nhờ gặp bác nông dân', 'Nhờ chia hạt gạo thành mười phần'], exp: 'Hai chú cùng hợp sức nâng hạt gạo đưa về tổ.' },
        { q: 'Câu chuyện muốn nhắn nhủ chúng ta bài học gì?', ans: 'Biết đoàn kết, hợp tác sẽ vượt qua khó khăn', dist: ['Không nên ra ngoài khi trời nắng', 'Phải chạy thật nhanh khi tìm thức ăn', 'Chỉ làm việc một mình mới giỏi'], exp: 'Câu cuối nhấn mạnh sức mạnh kỳ diệu của tinh thần đoàn kết.' },
      ],
    },
    {
      title: 'Thư viện xanh của lớp',
      passage: 'Ở góc cuối lớp 2A có một tủ sách nhỏ mang tên "Thư viện xanh". Trong tủ có hàng chục cuốn truyện tranh, sách khoa học thiếu nhi và báo Nhi đồng do các bạn cùng nhau đóng góp. Giờ ra chơi, các bạn thay phiên nhau mượn sách đọc và giữ gìn sách rất cẩn thận, không làm quăn mép hay rách trang.',
      questions: [
        { q: '"Thư viện xanh" được đặt ở đâu?', ans: 'Ở góc cuối lớp 2A', dist: ['Ở ngoài cổng trường', 'Ở phòng hiệu trưởng', 'Ở nhà ăn bán trú'], exp: 'Câu đầu viết: "Ở góc cuối lớp 2A có một tủ sách nhỏ".' },
        { q: 'Sách trong thư viện từ đâu mà có?', ans: 'Do các bạn học sinh cùng nhau đóng góp', dist: ['Do cửa hàng sách cho mượn', 'Do chú bảo vệ mua tặng', 'Chỉ có duy nhất một quyển'], exp: 'Sách do các bạn cùng nhau đóng góp xây dựng.' },
        { q: 'Các bạn giữ gìn sách như thế nào?', ans: 'Đọc cẩn thận, không làm quăn mép hay rách trang', dist: ['Vẽ thêm hình vào trang sách', 'Xé tranh mang về nhà', 'Bỏ sách ở ngoài sân'], exp: 'Các bạn giữ gìn sách rất cẩn thận, không làm quăn mép hay rách trang.' },
      ],
    },
    {
      title: 'Bàn tay mẹ',
      passage: 'Bàn tay mẹ gầy gầy xương xương nhưng làm biết bao nhiêu việc. Sáng sớm, bàn tay mẹ khéo léo nấu bữa cơm nóng hổi cho cả nhà. Trưa về, mẹ lại chăm chút vườn rau xanh tốt. Tối đến, bàn tay ấm áp của mẹ xoa đầu, vỗ về em vào giấc ngủ say. Em yêu và biết ơn bàn tay mẹ vô cùng.',
      questions: [
        { q: 'Buổi sáng, bàn tay mẹ làm công việc gì?', ans: 'Nấu bữa cơm nóng hổi cho cả nhà', dist: ['Đi chợ mua hoa', 'Tưới vườn rau', 'May áo mới'], exp: 'Đoạn văn viết: "Sáng sớm, bàn tay mẹ khéo léo nấu bữa cơm nóng hổi".' },
        { q: 'Buổi tối, mẹ làm gì cho em?', ans: 'Xoa đầu, vỗ về em vào giấc ngủ say', dist: ['Kể chuyện về chú mèo', 'Dạy em học đàn', 'Cùng em đá bóng'], exp: 'Câu gần cuối viết: "Tối đến, bàn tay ấm áp của mẹ xoa đầu, vỗ về em vào giấc ngủ say."' },
        { q: 'Tình cảm của bạn nhỏ đối với mẹ như thế nào?', ans: 'Rất yêu thương và biết ơn mẹ', dist: ['Thờ ơ không quan tâm', 'Sợ hãi khi mẹ nhắc nhở', 'Chỉ thích nhận quà'], exp: 'Câu cuối bày tỏ: "Em yêu và biết ơn bàn tay mẹ vô cùng."' },
      ],
    },
    {
      title: 'Đêm trăng trên biển',
      passage: 'Đêm nay biển lặng và êm đềm lạ thường. Vầng trăng tròn vành vạnh nhô lên từ đường chân trời, rải ánh sáng bạc lấp lánh xuống mặt nước. Từng con sóng nhỏ vỗ nhẹ vào bờ cát trắng như khúc hát ru. Xa xa, những ngọn đèn trên thuyền đánh cá nhấp nháy tựa như những ngôi sao rơi xuống biển.',
      questions: [
        { q: 'Ánh trăng chiếu xuống mặt nước trông như thế nào?', ans: 'Rải ánh sáng bạc lấp lánh', dist: ['Đỏ rực như lửa', 'Tối đen mịt mù', 'Xanh ngắt một màu'], exp: 'Vầng trăng rải ánh sáng bạc lấp lánh xuống mặt nước.' },
        { q: 'Ngọn đèn trên thuyền đánh cá ở xa được ví với gì?', ans: 'Những ngôi sao rơi xuống biển', dist: ['Những chiếc đèn lồng đỏ', 'Những con đom đóm bay', 'Những ngọn nến vàng'], exp: 'Câu cuối viết: "nhấp nháy tựa như những ngôi sao rơi xuống biển."' },
        { q: 'Cảnh biển đêm trong bài đọc mang vẻ đẹp như thế nào?', ans: 'Êm đềm, thơ mộng và lung linh', dist: ['Dữ dội và ồn ào', 'Buồn bã và lạnh lẽo', 'Bụi bặm và náo nhiệt'], exp: 'Biển lặng êm đềm, sóng vỗ nhẹ và ánh trăng lấp lánh.' },
      ],
    },
    {
      title: 'Lời xin lỗi chân thành',
      passage: 'Trong giờ ra chơi, chạy vội nên Tuấn lỡ tay làm rơi hộp bút của Hà xuống đất. Mấy cây bút chì lăn ra sàn lớp. Tuấn vội vàng cúi xuống nhặt hết bút bỏ lại ngay ngắn vào hộp rồi nói: "Mình xin lỗi Hà nhé, lần sau mình sẽ đi chậm hơn!". Hà mỉm cười gật đầu: "Không sao đâu Tuấn ạ!".',
      questions: [
        { q: 'Vì sao hộp bút của Hà bị rơi xuống đất?', ans: 'Vì Tuấn chạy vội nên lỡ tay làm rơi', dist: ['Vì gió thổi mạnh qua cửa sổ', 'Vì bàn học bị nghiêng', 'Vì Hà tự đánh rơi'], exp: 'Câu đầu viết: "chạy vội nên Tuấn lỡ tay làm rơi hộp bút của Hà".' },
        { q: 'Sau khi làm rơi hộp bút, Tuấn đã làm gì?', ans: 'Nhặt lại ngay ngắn và nói lời xin lỗi chân thành', dist: ['Chạy biến ra sân chơi', 'Đổ lỗi cho bạn khác', 'Đứng im không nói gì'], exp: 'Tuấn nhặt hết bút xếp ngay ngắn và xin lỗi Hà.' },
        { q: 'Thái độ của Hà trước lời xin lỗi của Tuấn ra sao?', ans: 'Mỉm cười vui vẻ bỏ qua cho bạn', dist: ['Giận dỗi không nói chuyện', 'Khóc òa lên', 'MáCH cô giáo phạt Tuấn'], exp: 'Hà mỉm cười gật đầu và nói: "Không sao đâu Tuấn ạ!"' },
      ],
    },
    {
      title: 'Chú chuồn chuồn nước',
      passage: 'Ôi! Một chú chuồn chuồn nước mới đẹp làm sao! Màu vàng trên lưng chú lấp lánh dưới nắng trưa. Bốn cái cánh mỏng như giấy bóng. Cái đầu tròn và hai con mắt long lanh như thủy tinh. Thân chú nhỏ và thon vàng như màu vàng của nắng mùa thu.',
      questions: [
        { q: 'Bốn cái cánh của chú chuồn chuồn được so sánh với gì?', ans: 'Giấy bóng mỏng', dist: ['Chiếc lá khô', 'Tờ giấy bìa cứng', 'Mảnh vải dày'], exp: 'Đoạn văn viết: "Bốn cái cánh mỏng như giấy bóng."' },
        { q: 'Hai con mắt của chú chuồn chuồn trông như thế nào?', ans: 'Long lanh như thủy tinh', dist: ['Đen láy như hạt nhãn', 'Tròn như quả bóng', 'Nhỏ xíu như hạt cát'], exp: 'Đoạn văn viết: "hai con mắt long lanh như thủy tinh."' },
        { q: 'Màu vàng trên thân chú giống với màu nắng mùa nào?', ans: 'Nắng mùa thu', dist: ['Nắng mùa xuân', 'Nắng mùa hạ', 'Nắng ban đêm'], exp: 'Câu cuối viết: "như màu vàng của nắng mùa thu."' },
      ],
    },
    {
      title: 'Cây xanh lá phổi của thành phố',
      passage: 'Cây xanh có vai trò vô cùng quan trọng đối với đời sống con người. Cây tỏa bóng mát dịu trong những ngày hè oi bức, lọc sạch bụi bẩn và mang lại bầu không khí trong lành. Vì thế, mỗi bạn nhỏ hãy chung tay chăm sóc và bảo vệ cây xanh quanh trường và khu phố mình ở.',
      questions: [
        { q: 'Cây xanh mang lại lợi ích gì cho không khí?', ans: 'Lọc sạch bụi bẩn và mang lại không khí trong lành', dist: ['Tạo ra tiếng ồn lớn', 'Làm đường phố nóng hơn', 'Che khuất ánh sáng ban đêm'], exp: 'Cây giúp lọc bụi bẩn và tạo không khí trong lành.' },
        { q: 'Học sinh cần làm gì để bảo vệ môi trường?', ans: 'Chăm sóc và bảo vệ cây xanh', dist: ['Bẻ cành cây làm đồ chơi', 'Giẫm lên bãi cỏ công viên', 'Vứt rác bừa bãi gốc cây'], exp: 'Đoạn văn khuyên mỗi bạn nhỏ chăm sóc và bảo vệ cây xanh.' },
        { q: 'Tiêu đề bài đọc ví cây xanh như bộ phận nào?', ans: 'Lá phổi của thành phố', dist: ['Trái tim của rừng núi', 'Đôi mắt của bầu trời', 'Cánh tay của dòng sông'], exp: 'Tiêu đề của bài là "Cây xanh lá phổi của thành phố".' },
      ],
    },
    {
      title: 'Ngày hội đọc sách',
      passage: 'Sáng thứ Sáu tuần này, Trường Tiểu học Phạm Phi Hùng tổ chức "Ngày hội đọc sách". Sân trường rực rỡ cờ hoa với những gian trưng bày sách thiếu nhi đầy màu sắc. Các bạn nhỏ hào hứng kể lại câu chuyện mình yêu thích nhất và trao đổi sách hay cùng bạn bè.',
      questions: [
        { q: 'Ngày hội đọc sách diễn ra vào ngày nào?', ans: 'Sáng thứ Sáu', dist: ['Chiều Chủ nhật', 'Sáng thứ Hai', 'Tối thứ Bảy'], exp: 'Ngay câu đầu: "Sáng thứ Sáu tuần này...".' },
        { q: 'Các bạn nhỏ làm gì trong ngày hội?', ans: 'Kể chuyện yêu thích và trao đổi sách hay với bạn', dist: ['Thi chạy việt dã', 'Thi nấu ăn', 'Ngồi yên không trò chuyện'], exp: 'Các bạn hào hứng kể lại câu chuyện yêu thích và trao đổi sách hay.' },
        { q: 'Sự kiện được tổ chức ở trường nào?', ans: 'Trường Tiểu học Phạm Phi Hùng', dist: ['Trường Mầm non Hoa Hồng', 'Trường Trung học cơ sở', 'Nhà văn hóa quận'], exp: 'Tên trường được nêu rõ ở câu đầu là Trường Tiểu học Phạm Phi Hùng.' },
      ],
    },
  ];
  passagesG2.forEach((p) => {
    p.questions.forEach((item, idx) => {
      push({
        subject: 'tieng_viet',
        grade: 2,
        topic: 'Đọc hiểu văn bản',
        lesson: p.title,
        difficulty: idx === 0 ? 'nhan_biet' : idx === 1 ? 'thong_hieu' : 'van_dung',
        question_type: 'reading_comp',
        passage: p.passage,
        prompt: item.q,
        audio_text: `${p.passage} Câu hỏi: ${item.q}`,
        options: { choices: rotateChoices(item.ans, item.dist, idx) },
        correct_answer: item.ans,
        explanation: item.exp,
        points: 10,
        status: 'approved',
        source: 'seed',
      });
    });
  });

  // Thêm 25 câu luyện mẫu câu & mở rộng vốn từ (mcq)
  const extraG2Mcq: Array<[string, string, [string, string, string], string]> = [
    ['Trong câu "Chú bộ đội canh giữ biên cương.", bộ phận trả lời câu hỏi "Ai?" là:', 'Chú bộ đội', ['canh giữ', 'biên cương', 'canh giữ biên cương'], 'Bộ phận "Ai?" chỉ người thực hiện hành động: Chú bộ đội.'],
    ['Trong câu "Mùa xuân, hoa đào nở rộ.", bộ phận trả lời câu hỏi "Làm gì?" / "Thế nào?" của hoa đào là:', 'nở rộ', ['Mùa xuân', 'hoa đào', 'Mùa xuân, hoa đào'], '"nở rộ" nêu hoạt động/trạng thái của hoa đào.'],
    ['Dấu phẩy trong câu "Em thích ăn táo, cam, nho và chuối." có tác dụng gì?', 'Ngăn cách các từ chỉ loại quả cùng loại', ['Kết thúc câu hỏi', 'Báo hiệu lời nói trực tiếp', 'Bộc lộ cảm xúc ngạc nhiên'], 'Dấu phẩy dùng để ngăn cách các bộ phận cùng chức năng liệt kê trong câu.'],
    ['Từ nào sau đây KHÔNG phải là từ chỉ đặc điểm?', 'viết bài', ['xinh xắn', 'ngoan ngoãn', 'cao lớn'], '"viết bài" là từ chỉ hoạt động, không phải đặc điểm.'],
    ['Từ nào sau đây là từ chỉ sự vật?', 'chiếc cặp sách', ['chạy nhanh', 'học tập', 'rực rỡ'], '"chiếc cặp sách" là đồ vật (từ chỉ sự vật).'],
    ['Từ nào chỉ tình cảm bạn bè thân thiết?', 'chia sẻ', ['tranh giành', 'giận dỗi', 'bỏ mặc'], '"chia sẻ" thể hiện tình cảm bạn bè đẹp.'],
    ['Câu nào sử dụng đúng dấu chấm hỏi?', 'Bạn đi học bằng gì?', ['Hôm nay trời nắng đẹp?', 'Ôi, bông hoa đẹp quá?', 'Em tên là Minh Anh?'], 'Câu "Bạn đi học bằng gì?" là câu hỏi thực sự nên dùng dấu chấm hỏi.'],
    ['Từ "chăm chỉ" gần nghĩa với từ nào nhất?', 'cần cù', ['thông minh', 'nhanh nhẹn', 'vui tính'], '"chăm chỉ" và "cần cù" đều chỉ sự chịu khó làm việc, học tập.'],
    ['Trong câu "Em tặng bà một bó hoa tươi thắm.", từ "tặng" là từ chỉ gì?', 'Hoạt động', ['Sự vật', 'Đặc điểm', 'Màu sắc'], '"tặng" là hành động trao gửi tình cảm.'],
    ['Câu nào dưới đây thuộc mẫu câu "Ai thế nào?"?', 'Nước suối trong vắt.', ['Bé đang đọc truyện.', 'Bố em là thầy giáo.', 'Chim đang hót trên cây.'], '"trong vắt" trả lời cho câu hỏi "thế nào?".'],
    ['Tên tháng nào sau đây có 28 hoặc 29 ngày?', 'Tháng Hai', ['Tháng Một', 'Tháng Bảy', 'Tháng Mười'], 'Tháng Hai có 28 ngày (năm nhuận có 29 ngày).'],
    ['Khi muốn nhờ bạn giúp đỡ, em nói thế nào cho lịch sự?', 'Bạn giúp mình việc này với nhé, cảm ơn bạn!', ['Làm hộ đi!', 'Đưa đây nhanh lên!', 'Sao không làm giúp mình?'], 'Lời nói lịch sự có chủ ngữ, lời nhờ nhã nhặn và cảm ơn.'],
    ['Từ nào viết đúng chính tả?', 'trân trọng', ['chân trọng', 'trân chọng', 'chân chọng'], '"trân trọng" viết với cả hai âm đầu "tr".'],
    ['Từ nào viết đúng chính tả?', 'xinh xắn', ['sinh xắn', 'xinh sắn', 'sinh sắn'], '"xinh xắn" là từ láy viết bằng âm đầu "x".'],
    ['Từ nào viết đúng chính tả?', 'sẵn sàng', ['xẵn xàng', 'sẵn xàng', 'xẵn sàng'], '"sẵn sàng" viết với âm đầu "s" và thanh ngã ở "sẵn".'],
    ['Trong câu "Ngoài vườn, đàn gà đang mổ thóc.", cụm từ "Ngoài vườn" trả lời câu hỏi nào?', 'Ở đâu?', ['Khi nào?', 'Vì sao?', 'Như thế nào?'], '"Ngoài vườn" chỉ địa điểm nên trả lời câu hỏi "Ở đâu?".'],
    ['Trong câu "Vì chăm chỉ ôn bài, Nam đạt điểm cao.", cụm từ "Vì chăm chỉ ôn bài" trả lời câu hỏi nào?', 'Vì sao?', ['Khi nào?', 'Ở đâu?', 'Ai?'], 'Cụm từ bắt đầu bằng "Vì..." trả lời câu hỏi nguyên nhân "Vì sao?".'],
    ['Dòng nào gồm toàn từ chỉ đồ dùng trong nhà?', 'cái tủ, chiếc giường, cái quạt', ['con trâu, con bò, con lợn', 'cây xoài, cây mít, cây ổi', 'học sinh, thầy giáo, cô giáo'], 'Cái tủ, chiếc giường, cái quạt là đồ dùng gia đình.'],
    ['Từ nào trái nghĩa với "thành công"?', 'thất bại', ['chiến thắng', 'tiến bộ', 'vui mừng'], 'Thành công trái nghĩa với thất bại.'],
    ['Từ nào đồng nghĩa với "phấn khởi"?', 'vui mừng', ['buồn rầu', 'lo lắng', 'tức giận'], 'Phấn khởi và vui mừng đều chỉ tâm trạng vui vẻ, hào hứng.'],
    ['Từ nào chỉ âm thanh của tiếng mưa rơi nặng hạt?', 'ào ào', ['thì thầm', 'líu lo', 'vi vu'], 'Mưa rơi mạnh thường phát ra tiếng "ào ào".'],
    ['Câu "Ôi, cầu vồng bảy sắc đẹp tuyệt vời!" bày tỏ cảm xúc gì?', 'Ngạc nhiên, thích thú', ['Buồn bã', 'Lo lắng', 'Giận dữ'], 'Từ cảm thán "Ôi" và "đẹp tuyệt vời" thể hiện sự thích thú, ngạc nhiên.'],
    ['Chọn cặp từ cùng chỉ đặc điểm hình dáng:', 'tròn xoe, vuông vức', ['xanh biếc, đỏ rực', 'chạy nhảy, ca hát', 'bàn ghế, bảng đen'], 'Tròn xoe, vuông vức miêu tả hình dáng.'],
    ['Để tả đôi mắt sáng đẹp của em bé, từ nào phù hợp nhất?', 'long lanh', ['khàn đặc', 'nặng trĩu', 'nhăn nheo'], '"long lanh" thường dùng để tả đôi mắt sáng trong.'],
    ['Từ nào chỉ hoạt động bảo vệ môi trường?', 'trồng cây gây rừng', ['xả rác xuống sông', 'bẻ cành hái hoa', 'đốt rừng'], 'Trồng cây gây rừng giúp bảo vệ môi trường xanh sạch.'],
  ];
  extraG2Mcq.forEach(([prompt, ans, dist, exp], idx) => {
    push({
      subject: 'tieng_viet',
      grade: 2,
      topic: 'Kiến thức Tiếng Việt tổng hợp',
      lesson: 'Luyện tập tổng hợp',
      difficulty: idx < 12 ? 'thong_hieu' : 'van_dung',
      question_type: 'mcq',
      prompt,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  return list;
}

// ============================================================================
// 3. TOÁN HỌC LỚP 1 (>= 220 câu hỏi chuẩn chương trình Lớp 1)
// ============================================================================
function buildMathGrade1(): SeedQuestionRecord[] {
  const list: SeedQuestionRecord[] = [];
  const seenKeys = new Set<string>();
  const push = (q: SeedQuestionRecord) => {
    const key = `${q.question_type}::${q.prompt}::${q.passage ?? ''}::${JSON.stringify(q.options ?? {})}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    list.push(q);
  };

  // Dạng 1: Chọn đáp án đúng (math_mcq - 30 câu: đọc viết số, cấu tạo số, đơn vị đo)
  const g1Mcq: Array<[string, string, [string, string, string], string, string]> = [
    ['Số "mười lăm" được viết là:', '15', ['51', '105', '5'], 'Mười lăm gồm 1 chục và 5 đơn vị, viết là 15.', 'Đọc viết số'],
    ['Số "bốn mươi hai" viết là:', '42', ['24', '402', '41'], 'Bốn mươi hai gồm 4 chục và 2 đơn vị, viết là 42.', 'Đọc viết số'],
    ['Số 78 đọc là:', 'Bảy mươi tám', ['Tám mươi bảy', 'Bảy tám', 'Bảy mươi bốn'], 'Số 78 gồm 7 chục và 8 đơn vị, đọc là "Bảy mươi tám".', 'Đọc viết số'],
    ['Số gồm 3 chục và 6 đơn vị là số nào?', '36', ['63', '306', '9'], '3 chục = 30, thêm 6 đơn vị là 36.', 'Cấu tạo số'],
    ['Số gồm 8 chục và 0 đơn vị là:', '80', ['8', '18', '88'], '8 chục và 0 đơn vị là số 80.', 'Cấu tạo số'],
    ['Số liền sau của số 19 là số nào?', '20', ['18', '21', '10'], 'Số liền sau của 19 là 19 + 1 = 20.', 'So sánh & Thứ tự số'],
    ['Số liền trước của số 50 là số nào?', '49', ['51', '40', '48'], 'Số liền trước của 50 là 50 - 1 = 49.', 'So sánh & Thứ tự số'],
    ['Trong các số 25, 19, 41, 38, số lớn nhất là:', '41', ['38', '25', '19'], 'So sánh hàng chục: 4 > 3 > 2 > 1 nên 41 lớn nhất.', 'So sánh số'],
    ['Trong các số 64, 59, 72, 48, số bé nhất là:', '48', ['59', '64', '72'], 'Số 48 có hàng chục là 4 bé nhất trong 4 số.', 'So sánh số'],
    ['Số lớn nhất có một chữ số là:', '9', ['10', '8', '99'], 'Các số có 1 chữ số từ 0 đến 9, nên 9 là lớn nhất.', 'Nhận biết số'],
    ['Số bé nhất có hai chữ số là:', '10', ['11', '9', '1'], 'Số có hai chữ số bắt đầu từ 10 đến 99, nên 10 là bé nhất.', 'Nhận biết số'],
    ['Số lớn nhất có hai chữ số là:', '99', ['100', '98', '90'], 'Số lớn nhất có hai chữ số là 99 (vì 100 có ba chữ số).', 'Nhận biết số'],
    ['Đơn vị đo độ dài thường dùng trên thước kẻ học sinh lớp 1 là:', 'xăng-ti-mét (cm)', ['ki-lô-gam (kg)', 'lít (l)', 'giờ'], 'Thước kẻ học sinh chia vạch theo đơn vị xăng-ti-mét (cm).', 'Đo độ dài'],
    ['Một tuần lễ có bao nhiêu ngày?', '7 ngày', ['5 ngày', '6 ngày', '10 ngày'], 'Một tuần lễ có 7 ngày: Thứ Hai đến Chủ nhật.', 'Thời gian'],
    ['Nếu hôm nay là Thứ Tư thì ngày mai là thứ mấy?', 'Thứ Năm', ['Thứ Ba', 'Thứ Sáu', 'Chủ nhật'], 'Sau Thứ Tư là Thứ Năm.', 'Thời gian'],
    ['Hình nào có 3 cạnh và 3 góc nhọn?', 'Hình tam giác', ['Hình vuông', 'Hình tròn', 'Hình chữ nhật'], 'Hình tam giác có 3 cạnh.', 'Hình học'],
    ['Hình nào có 4 cạnh đều bằng nhau?', 'Hình vuông', ['Hình tam giác', 'Hình tròn', 'Hình thang'], 'Hình vuông có 4 cạnh dài bằng nhau.', 'Hình học'],
    ['Chiếc đĩa ăn tròn hoặc mặt đồng hồ treo tường thường có dạng hình gì?', 'Hình tròn', ['Hình vuông', 'Hình tam giác', 'Hình chữ nhật'], 'Mặt đồng hồ tròn có dạng hình tròn.', 'Hình học'],
    ['Số tròn chục liền sau số 60 là:', '70', ['61', '50', '80'], 'Các số tròn chục liên tiếp hơn kém nhau 10: 60 rồi đến 70.', 'Số tròn chục'],
    ['Kết quả của phép tính 10 + 20 + 30 là:', '60', ['50', '70', '40'], '1 chục + 2 chục + 3 chục = 6 chục = 60.', 'Cộng số tròn chục'],
    ['Kết quả của phép tính 90 - 40 là:', '50', ['40', '60', '30'], '9 chục - 4 chục = 5 chục = 50.', 'Trừ số tròn chục'],
    ['Phép tính nào dưới đây có kết quả bằng 10?', '6 + 4', ['5 + 4', '7 + 2', '8 + 3'], '6 + 4 = 10.', 'Cộng trong phạm vi 10'],
    ['Phép tính nào có kết quả bằng 15?', '18 - 3', ['18 - 4', '12 + 4', '19 - 5'], '18 - 3 = 15.', 'Phép tính phạm vi 20'],
    ['Đoạn thẳng AB dài 6 cm, đoạn thẳng BC dài 4 cm. Cả hai đoạn dài bao nhiêu xăng-ti-mét?', '10 cm', ['2 cm', '8 cm', '12 cm'], '6 cm + 4 cm = 10 cm.', 'Đo độ dài'],
    ['Bàn tay phải của em dùng để cầm bút viết ở phía nào của trang vở?', 'Bên phải', ['Bên trái', 'Phía dưới', 'Đằng sau'], 'Tay phải nằm ở bên phải.', 'Định hướng không gian'],
    ['Khi xếp hàng chào cờ, bạn đứng trước mặt em ở vị trí nào?', 'Phía trước', ['Phía sau', 'Bên trái', 'Bên trên'], 'Bạn đứng đối diện hướng nhìn của em là ở phía trước.', 'Định hướng không gian'],
    ['Từ số 11 đến số 15 có bao nhiêu số tự nhiên?', '5 số', ['4 số', '6 số', '3 số'], 'Gồm 5 số: 11, 12, 13, 14, 15.', 'Đếm số'],
    ['Số nào đứng giữa số 34 và số 36?', '35', ['33', '37', '30'], 'Thứ tự là 34, 35, 36 nên số ở giữa là 35.', 'Thứ tự số'],
    ['Trong phép tính 45 + 12 = 57, kết quả 57 có hàng đơn vị là chữ số nào?', '7', ['5', '4', '2'], 'Số 57 gồm 5 chục và 7 đơn vị.', 'Cấu tạo số'],
    ['Hôm nay là ngày 12, hai ngày nữa là ngày bao nhiêu?', 'Ngày 14', ['Ngày 13', 'Ngày 15', 'Ngày 10'], '12 + 2 = 14.', 'Thời gian'],
  ];
  g1Mcq.forEach(([prompt, ans, dist, exp, topic], idx) => {
    push({
      subject: 'toan',
      grade: 1,
      topic,
      lesson: topic,
      difficulty: idx < 15 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_mcq',
      prompt,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 2: Điền kết quả phép tính (math_calc_input - 36 câu: phạm vi 10, 20, 100 không nhớ)
  const calcG1: Array<[string, number, string]> = [
    ['3 + 4 = ?', 7, 'Cộng trong phạm vi 10'],
    ['5 + 5 = ?', 10, 'Cộng trong phạm vi 10'],
    ['9 - 3 = ?', 6, 'Trừ trong phạm vi 10'],
    ['8 - 5 = ?', 3, 'Trừ trong phạm vi 10'],
    ['7 + 2 = ?', 9, 'Cộng trong phạm vi 10'],
    ['10 - 6 = ?', 4, 'Trừ trong phạm vi 10'],
    ['11 + 4 = ?', 15, 'Cộng trong phạm vi 20'],
    ['12 + 7 = ?', 19, 'Cộng trong phạm vi 20'],
    ['17 - 5 = ?', 12, 'Trừ trong phạm vi 20'],
    ['19 - 8 = ?', 11, 'Trừ trong phạm vi 20'],
    ['14 + 5 = ?', 19, 'Cộng trong phạm vi 20'],
    ['16 - 6 = ?', 10, 'Trừ trong phạm vi 20'],
    ['20 + 30 = ?', 50, 'Cộng số tròn chục'],
    ['80 - 30 = ?', 50, 'Trừ số tròn chục'],
    ['24 + 13 = ?', 37, 'Cộng phạm vi 100 không nhớ'],
    ['32 + 25 = ?', 57, 'Cộng phạm vi 100 không nhớ'],
    ['41 + 38 = ?', 79, 'Cộng phạm vi 100 không nhớ'],
    ['53 + 24 = ?', 77, 'Cộng phạm vi 100 không nhớ'],
    ['65 + 14 = ?', 79, 'Cộng phạm vi 100 không nhớ'],
    ['72 + 16 = ?', 88, 'Cộng phạm vi 100 không nhớ'],
    ['48 - 15 = ?', 33, 'Trừ phạm vi 100 không nhớ'],
    ['59 - 24 = ?', 35, 'Trừ phạm vi 100 không nhớ'],
    ['67 - 32 = ?', 35, 'Trừ phạm vi 100 không nhớ'],
    ['86 - 41 = ?', 45, 'Trừ phạm vi 100 không nhớ'],
    ['95 - 53 = ?', 42, 'Trừ phạm vi 100 không nhớ'],
    ['78 - 28 = ?', 50, 'Trừ phạm vi 100 không nhớ'],
    ['3 + 4 + 2 = ?', 9, 'Tính nhẩm 2 phép tính'],
    ['10 - 3 - 2 = ?', 5, 'Tính nhẩm 2 phép tính'],
    ['12 + 3 + 4 = ?', 19, 'Tính nhẩm 2 phép tính'],
    ['18 - 4 - 3 = ?', 11, 'Tính nhẩm 2 phép tính'],
    ['30 + 15 = ?', 45, 'Cộng phạm vi 100 không nhớ'],
    ['64 - 20 = ?', 44, 'Trừ phạm vi 100 không nhớ'],
    ['50 + 27 = ?', 77, 'Cộng phạm vi 100 không nhớ'],
    ['89 - 40 = ?', 49, 'Trừ phạm vi 100 không nhớ'],
    ['42 + 7 = ?', 49, 'Cộng phạm vi 100 không nhớ'],
    ['96 - 5 = ?', 91, 'Trừ phạm vi 100 không nhớ'],
  ];
  calcG1.forEach(([expr, ans, topic], idx) => {
    push({
      subject: 'toan',
      grade: 1,
      topic,
      lesson: topic,
      difficulty: idx < 14 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_calc_input',
      prompt: `Tính kết quả phép tính: ${expr}`,
      options: {},
      correct_answer: String(ans),
      explanation: `Kết quả đúng là ${ans} (${expr.replace('?', String(ans))}).`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 3: Điền số còn thiếu (math_missing_num - 28 câu)
  const missingG1: Array<[string, number, string]> = [
    ['5 + ___ = 9', 4, '5 + 4 = 9'],
    ['___ + 3 = 8', 5, '5 + 3 = 8'],
    ['10 - ___ = 4', 6, '10 - 6 = 4'],
    ['___ - 2 = 6', 8, '8 - 2 = 6'],
    ['12 + ___ = 17', 5, '12 + 5 = 17'],
    ['___ + 6 = 18', 12, '12 + 6 = 18'],
    ['19 - ___ = 11', 8, '19 - 8 = 11'],
    ['___ - 4 = 13', 17, '17 - 4 = 13'],
    ['20 + ___ = 50', 30, '20 + 30 = 50'],
    ['70 - ___ = 40', 30, '70 - 30 = 40'],
    ['23 + ___ = 35', 12, '23 + 12 = 35'],
    ['___ + 14 = 48', 34, '34 + 14 = 48'],
    ['56 - ___ = 32', 24, '56 - 24 = 32'],
    ['___ - 21 = 43', 64, '64 - 21 = 43'],
    ['1, 2, 3, ___, 5', 4, 'Dãy số đếm tăng thêm 1: 1, 2, 3, 4, 5'],
    ['10, 20, ___, 40, 50', 30, 'Dãy số tròn chục tăng dần: 30'],
    ['2, 4, 6, ___, 10', 8, 'Mỗi số cộng thêm 2: 6 + 2 = 8'],
    ['10, 9, 8, ___, 6', 7, 'Đếm lùi 1 đơn vị: 8 - 1 = 7'],
    ['15, 17, 19, ___, 23', 21, 'Mỗi số tăng thêm 2: 19 + 2 = 21'],
    ['5, 10, 15, ___, 25', 20, 'Mỗi số tăng thêm 5: 15 + 5 = 20'],
    ['44 + ___ = 49', 5, '44 + 5 = 49'],
    ['87 - ___ = 80', 7, '87 - 7 = 80'],
    ['___ + 30 = 75', 45, '45 + 30 = 75'],
    ['98 - ___ = 58', 40, '98 - 40 = 58'],
    ['11, 22, 33, ___, 55', 44, 'Số có hai chữ số giống nhau tăng dần: 44'],
    ['30, 25, 20, ___, 10', 15, 'Mỗi số giảm đi 5: 20 - 5 = 15'],
    ['14 + ___ = 14', 0, 'Số nào cộng với 0 cũng bằng chính số đó: 14 + 0 = 14'],
    ['___ - 0 = 26', 26, '26 - 0 = 26'],
  ];
  missingG1.forEach(([prompt, ans, exp], idx) => {
    push({
      subject: 'toan',
      grade: 1,
      topic: 'Tìm số còn thiếu',
      lesson: 'Số còn thiếu trong phép tính và dãy số',
      difficulty: idx < 14 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_missing_num',
      prompt: `Điền số thích hợp vào chỗ trống: ${prompt}`,
      options: {},
      correct_answer: String(ans),
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 4: So sánh hai số / biểu thức bằng dấu >, <, = (math_compare - 24 câu)
  const compareG1: Array<[string, string, '>' | '<' | '=', string]> = [
    ['15', '18', '<', '15 bé hơn 18 nên điền dấu <.'],
    ['29', '24', '>', '29 lớn hơn 24 nên điền dấu >.'],
    ['40', '40', '=', 'Hai số bằng nhau nên điền dấu =.'],
    ['63', '36', '>', '6 chục lớn hơn 3 chục nên 63 > 36.'],
    ['9', '10', '<', 'Số có 1 chữ số bé hơn số có 2 chữ số: 9 < 10.'],
    ['5 + 4', '10', '<', '5 + 4 = 9, mà 9 < 10.'],
    ['12 + 3', '15', '=', '12 + 3 = 15, nên hai vế bằng nhau (=).'],
    ['18 - 5', '11', '>', '18 - 5 = 13, mà 13 > 11.'],
    ['20 + 30', '60', '<', '20 + 30 = 50 < 60.'],
    ['70 - 20', '50', '=', '70 - 20 = 50 = 50.'],
    ['34 + 12', '45', '>', '34 + 12 = 46 > 45.'],
    ['58 - 14', '44', '=', '58 - 14 = 44 = 44.'],
    ['89', '98', '<', '8 chục bé hơn 9 chục nên 89 < 98.'],
    ['75 - 25', '60', '<', '75 - 25 = 50 < 60.'],
    ['41 + 18', '50', '>', '41 + 18 = 59 > 50.'],
    ['19 - 9', '10', '=', '19 - 9 = 10 = 10.'],
    ['6 + 3', '8', '>', '6 + 3 = 9 > 8.'],
    ['14 + 5', '20', '<', '14 + 5 = 19 < 20.'],
    ['80 - 30', '40 + 10', '=', '80 - 30 = 50 và 40 + 10 = 50.'],
    ['22 + 15', '40 - 10', '>', '22 + 15 = 37 > 30.'],
    ['67 - 23', '44', '=', '67 - 23 = 44.'],
    ['91', '90 + 2', '<', '90 + 2 = 92, mà 91 < 92.'],
    ['53 + 21', '75', '<', '53 + 21 = 74 < 75.'],
    ['99 - 11', '80', '>', '99 - 11 = 88 > 80.'],
  ];
  compareG1.forEach(([leftExpr, rightExpr, ans, exp], idx) => {
    push({
      subject: 'toan',
      grade: 1,
      topic: 'So sánh số và phép tính',
      lesson: 'Điền dấu >, <, =',
      difficulty: idx < 10 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_compare',
      prompt: `Chọn dấu thích hợp (>, <, =) để so sánh:`,
      options: { leftExpr, rightExpr, choices: ['>', '<', '='] },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 5: Nối phép tính với kết quả (math_match - 20 câu)
  const mathMatchG1: Array<Array<[string, string]>> = [
    [['3 + 5', '8'], ['9 - 2', '7'], ['4 + 6', '10']],
    [['10 - 3', '7'], ['2 + 7', '9'], ['8 - 5', '3']],
    [['12 + 4', '16'], ['18 - 6', '12'], ['11 + 8', '19']],
    [['15 - 5', '10'], ['13 + 4', '17'], ['19 - 4', '15']],
    [['20 + 10', '30'], ['50 - 10', '40'], ['30 + 30', '60']],
    [['70 - 20', '50'], ['40 + 40', '80'], ['90 - 70', '20']],
    [['24 + 12', '36'], ['45 - 15', '30'], ['31 + 17', '48']],
    [['56 - 23', '33'], ['62 + 15', '77'], ['88 - 34', '54']],
    [['14 + 5', '19'], ['16 - 4', '12'], ['10 + 7', '17']],
    [['8 + 2', '10'], ['9 - 4', '5'], ['3 + 3', '6']],
    [['42 + 25', '67'], ['79 - 31', '48'], ['50 + 29', '79']],
    [['95 - 45', '50'], ['64 + 13', '77'], ['38 - 12', '26']],
    [['7 + 1', '8'], ['10 - 1', '9'], ['4 + 3', '7']],
    [['11 + 5', '16'], ['17 - 3', '14'], ['12 + 6', '18']],
    [['21 + 14', '35'], ['48 - 22', '26'], ['60 + 15', '75']],
    [['84 - 40', '44'], ['33 + 22', '55'], ['99 - 33', '66']],
    [['1 + 9', '10'], ['8 - 4', '4'], ['6 + 2', '8']],
    [['35 + 14', '49'], ['68 - 35', '33'], ['71 + 16', '87']],
    [['15 + 3', '18'], ['19 - 7', '12'], ['14 + 2', '16']],
    [['25 + 24', '49'], ['76 - 21', '55'], ['40 + 50', '90']],
  ];
  mathMatchG1.forEach((ps, idx) => {
    const pairs = ps.map((p, i) => ({ id: `p${i + 1}`, left: p[0], right: p[1] }));
    const correctMap: Record<string, string> = {};
    pairs.forEach((p) => {
      correctMap[p.id] = p.right;
    });
    push({
      subject: 'toan',
      grade: 1,
      topic: 'Nối phép tính',
      lesson: 'Nối phép tính với kết quả đúng',
      difficulty: idx < 10 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_match',
      prompt: `Nối mỗi phép tính ở cột trái với kết quả đúng ở cột phải:`,
      options: { pairs },
      correct_answer: correctMap,
      explanation: `Kết quả nối đúng: ${pairs.map((p) => `${p.left} = ${p.right}`).join(', ')}.`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 6: Sắp xếp các số theo thứ tự (math_order - 20 câu)
  const orderG1: Array<{ nums: number[]; dir: 'asc' | 'desc' }> = [
    { nums: [9, 3, 7, 1], dir: 'asc' },
    { nums: [4, 8, 2, 10], dir: 'desc' },
    { nums: [15, 11, 19, 13], dir: 'asc' },
    { nums: [12, 20, 14, 17], dir: 'desc' },
    { nums: [35, 18, 42, 29], dir: 'asc' },
    { nums: [54, 21, 68, 39], dir: 'desc' },
    { nums: [80, 20, 60, 40], dir: 'asc' },
    { nums: [90, 30, 70, 50], dir: 'desc' },
    { nums: [47, 41, 49, 44], dir: 'asc' },
    { nums: [76, 71, 79, 73], dir: 'desc' },
    { nums: [63, 36, 54, 45], dir: 'asc' },
    { nums: [82, 28, 91, 19], dir: 'desc' },
    { nums: [5, 14, 2, 18], dir: 'asc' },
    { nums: [33, 66, 11, 44], dir: 'desc' },
    { nums: [27, 72, 16, 61], dir: 'asc' },
    { nums: [95, 59, 85, 58], dir: 'desc' },
    { nums: [13, 31, 24, 42], dir: 'asc' },
    { nums: [100, 10, 50, 25], dir: 'desc' },
    { nums: [69, 96, 48, 84], dir: 'asc' },
    { nums: [77, 17, 87, 27], dir: 'desc' },
  ];
  orderG1.forEach((o, idx) => {
    const sorted = [...o.nums].sort((a, b) => (o.dir === 'asc' ? a - b : b - a));
    const dirLabel = o.dir === 'asc' ? 'từ BÉ đến LỚN' : 'từ LỚN đến BÉ';
    push({
      subject: 'toan',
      grade: 1,
      topic: 'Sắp xếp thứ tự số',
      lesson: `Xếp số ${dirLabel}`,
      difficulty: idx < 10 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_order',
      prompt: `Sắp xếp các số sau theo thứ tự ${dirLabel}:`,
      options: { numbers: o.nums, orderDirection: o.dir },
      correct_answer: sorted,
      explanation: `Thứ tự đúng ${dirLabel} là: ${sorted.join(', ')}.`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 7: Quan sát hình ảnh và trả lời (math_visual - 22 câu: đếm hình, nhận biết hình học, xem đồng hồ giờ đúng, đo thước cm)
  const visualG1: Array<{
    prompt: string;
    ans: string;
    dist: [string, string, string];
    visualData: QuestionOptions['visualData'];
    exp: string;
    topic: string;
  }> = [
    { prompt: 'Đếm xem trong hình có tất cả bao nhiêu quả táo?', ans: '6', dist: ['5', '7', '8'], visualData: { kind: 'count_items', item: 'apple', count: 6 }, exp: 'Đếm lần lượt từ trái sang phải có 6 quả táo.', topic: 'Đếm số' },
    { prompt: 'Có bao nhiêu ngôi sao vàng trong hình dưới đây?', ans: '8', dist: ['6', '7', '9'], visualData: { kind: 'count_items', item: 'star', count: 8 }, exp: 'Có tất cả 8 ngôi sao vàng.', topic: 'Đếm số' },
    { prompt: 'Tính tổng số quả táo và ngôi sao trong hình:', ans: '9', dist: ['8', '10', '7'], visualData: { kind: 'count_items', item: 'apple_plus_star', count: 5, secondCount: 4 }, exp: '5 quả táo + 4 ngôi sao = 9.', topic: 'Phép cộng trực quan' },
    { prompt: 'Đếm số bông hoa có trong hình:', ans: '7', dist: ['5', '6', '8'], visualData: { kind: 'count_items', item: 'flower', count: 7 }, exp: 'Có tất cả 7 bông hoa.', topic: 'Đếm số' },
    { prompt: 'Có bao nhiêu chiếc bút chì trong hình?', ans: '9', dist: ['7', '8', '10'], visualData: { kind: 'count_items', item: 'pencil', count: 9 }, exp: 'Đếm đủ có 9 chiếc bút chì.', topic: 'Đếm số' },
    { prompt: 'Quan sát hình dưới đây, đây là hình gì?', ans: 'Hình vuông', dist: ['Hình tròn', 'Hình tam giác', 'Hình chữ nhật'], visualData: { kind: 'shape_identify', shape: 'square' }, exp: 'Hình có 4 cạnh bằng nhau và 4 góc vuông là hình vuông.', topic: 'Hình học' },
    { prompt: 'Quan sát hình dưới đây, đây là hình gì?', ans: 'Hình tròn', dist: ['Hình vuông', 'Hình tam giác', 'Hình chữ nhật'], visualData: { kind: 'shape_identify', shape: 'circle' }, exp: 'Hình không có góc, khép kín tròn đều là hình tròn.', topic: 'Hình học' },
    { prompt: 'Quan sát hình dưới đây, đây là hình gì?', ans: 'Hình tam giác', dist: ['Hình vuông', 'Hình tròn', 'Hình chữ nhật'], visualData: { kind: 'shape_identify', shape: 'triangle' }, exp: 'Hình có 3 cạnh là hình tam giác.', topic: 'Hình học' },
    { prompt: 'Quan sát hình dưới đây, đây là hình gì?', ans: 'Hình chữ nhật', dist: ['Hình vuông', 'Hình tròn', 'Hình tam giác'], visualData: { kind: 'shape_identify', shape: 'rectangle' }, exp: 'Hình có 2 cạnh dài bằng nhau và 2 cạnh ngắn bằng nhau là hình chữ nhật.', topic: 'Hình học' },
    { prompt: 'Quan sát đồng hồ và cho biết đồng hồ đang chỉ mấy giờ?', ans: '3 giờ', dist: ['12 giờ', '6 giờ', '9 giờ'], visualData: { kind: 'clock_read', hour: 3, minute: 0 }, exp: 'Kim ngắn chỉ số 3, kim dài chỉ số 12 là 3 giờ đúng.', topic: 'Xem giờ đúng' },
    { prompt: 'Đồng hồ dưới đây đang chỉ mấy giờ?', ans: '7 giờ', dist: ['12 giờ', '5 giờ', '8 giờ'], visualData: { kind: 'clock_read', hour: 7, minute: 0 }, exp: 'Kim ngắn chỉ số 7, kim dài chỉ số 12 là 7 giờ đúng.', topic: 'Xem giờ đúng' },
    { prompt: 'Đồng hồ dưới đây đang chỉ mấy giờ?', ans: '9 giờ', dist: ['3 giờ', '10 giờ', '12 giờ'], visualData: { kind: 'clock_read', hour: 9, minute: 0 }, exp: 'Kim ngắn chỉ số 9, kim dài chỉ số 12 là 9 giờ đúng.', topic: 'Xem giờ đúng' },
    { prompt: 'Đồng hồ dưới đây đang chỉ mấy giờ?', ans: '6 giờ', dist: ['12 giờ', '5 giờ', '7 giờ'], visualData: { kind: 'clock_read', hour: 6, minute: 0 }, exp: 'Kim ngắn chỉ số 6, kim dài chỉ số 12 là 6 giờ đúng.', topic: 'Xem giờ đúng' },
    { prompt: 'Đồng hồ dưới đây đang chỉ mấy giờ?', ans: '10 giờ', dist: ['2 giờ', '12 giờ', '8 giờ'], visualData: { kind: 'clock_read', hour: 10, minute: 0 }, exp: 'Kim ngắn chỉ số 10, kim dài chỉ số 12 là 10 giờ đúng.', topic: 'Xem giờ đúng' },
    { prompt: 'Quan sát thước kẻ và cho biết cây bút chì dài bao nhiêu xăng-ti-mét?', ans: '7 cm', dist: ['6 cm', '8 cm', '5 cm'], visualData: { kind: 'ruler_measure', cm: 7 }, exp: 'Đầu bút ở vạch 0, đuôi bút ở vạch số 7 nên dài 7 cm.', topic: 'Đo độ dài' },
    { prompt: 'Quan sát thước kẻ, chiếc bút chì này dài bao nhiêu xăng-ti-mét?', ans: '9 cm', dist: ['8 cm', '10 cm', '7 cm'], visualData: { kind: 'ruler_measure', cm: 9 }, exp: 'Đuôi bút thẳng với vạch số 9 trên thước nên dài 9 cm.', topic: 'Đo độ dài' },
    { prompt: 'Quan sát thước kẻ, chiếc bút chì dài mấy xăng-ti-mét?', ans: '5 cm', dist: ['4 cm', '6 cm', '7 cm'], visualData: { kind: 'ruler_measure', cm: 5 }, exp: 'Bút dài từ vạch 0 đến vạch 5 nên dài 5 cm.', topic: 'Đo độ dài' },
    { prompt: 'Quan sát thước kẻ, chiếc bút chì dài mấy xăng-ti-mét?', ans: '10 cm', dist: ['8 cm', '9 cm', '11 cm'], visualData: { kind: 'ruler_measure', cm: 10 }, exp: 'Bút dài từ vạch 0 đến vạch 10 nên dài 10 cm.', topic: 'Đo độ dài' },
    { prompt: 'Đếm số ngôi sao trong hình:', ans: '12', dist: ['10', '11', '13'], visualData: { kind: 'count_items', item: 'star', count: 12 }, exp: 'Có 12 ngôi sao vàng.', topic: 'Đếm số' },
    { prompt: 'Đếm số quả táo đỏ trong hình:', ans: '10', dist: ['8', '9', '11'], visualData: { kind: 'count_items', item: 'apple', count: 10 }, exp: 'Có tất cả 10 quả táo.', topic: 'Đếm số' },
    { prompt: 'Đồng hồ chỉ giờ tan học buổi chiều là mấy giờ?', ans: '4 giờ', dist: ['12 giờ', '2 giờ', '5 giờ'], visualData: { kind: 'clock_read', hour: 4, minute: 0 }, exp: 'Kim ngắn chỉ số 4, kim dài chỉ số 12 là 4 giờ.', topic: 'Xem giờ đúng' },
    { prompt: 'Chiếc bút chì ngắn trong hình dài bao nhiêu cm?', ans: '4 cm', dist: ['3 cm', '5 cm', '6 cm'], visualData: { kind: 'ruler_measure', cm: 4 }, exp: 'Độ dài từ vạch 0 đến vạch 4 là 4 cm.', topic: 'Đo độ dài' },
  ];
  visualG1.forEach((v, idx) => {
    push({
      subject: 'toan',
      grade: 1,
      topic: v.topic,
      lesson: v.topic,
      difficulty: idx < 11 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_visual',
      prompt: v.prompt,
      options: { choices: rotateChoices(v.ans, v.dist, idx), visualData: v.visualData },
      correct_answer: v.ans,
      explanation: v.exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 8: Giải toán có lời văn (math_word_problem - 22 câu)
  const wordProblemsG1: Array<[string, string, [string, string, string], string]> = [
    ['Lan có 5 bông hoa, mẹ cho Lan thêm 4 bông hoa nữa. Hỏi Lan có tất cả bao nhiêu bông hoa?', '9 bông hoa', ['8 bông hoa', '10 bông hoa', '1 bông hoa'], 'Số hoa Lan có tất cả là: 5 + 4 = 9 (bông hoa).'],
    ['Trên cành có 8 con chim, lát sau có 3 con chim bay đi. Hỏi trên cành còn lại mấy con chim?', '5 con chim', ['11 con chim', '6 con chim', '4 con chim'], 'Số chim còn lại là: 8 - 3 = 5 (con chim).'],
    ['Tổ Một có 10 bạn, Tổ Hai có 8 bạn. Hỏi cả hai tổ có tất cả bao nhiêu bạn?', '18 bạn', ['2 bạn', '17 bạn', '19 bạn'], 'Cả hai tổ có: 10 + 8 = 18 (bạn).'],
    ['An có 15 viên bi, An cho Bình 5 viên bi. Hỏi An còn lại bao nhiêu viên bi?', '10 viên bi', ['20 viên bi', '11 viên bi', '9 viên bi'], 'Số viên bi An còn lại: 15 - 5 = 10 (viên bi).'],
    ['Trong hộp có 12 cái kẹo dâu và 7 cái kẹo cam. Hỏi trong hộp có tất cả bao nhiêu cái kẹo?', '19 cái kẹo', ['5 cái kẹo', '18 cái kẹo', '20 cái kẹo'], 'Tổng số kẹo là: 12 + 7 = 19 (cái kẹo).'],
    ['Vườn nhà bà có 25 cây cam và 13 cây bưởi. Hỏi vườn nhà bà có tất cả bao nhiêu cây?', '38 cây', ['12 cây', '37 cây', '39 cây'], 'Tổng số cây trong vườn: 25 + 13 = 38 (cây).'],
    ['Lớp 1/2 có 34 học sinh, trong đó có 14 bạn nữ. Hỏi lớp 1/2 có bao nhiêu bạn nam?', '20 bạn nam', ['48 bạn nam', '21 bạn nam', '19 bạn nam'], 'Số bạn nam là: 34 - 14 = 20 (bạn nam).'],
    ['Băng giấy xanh dài 14 cm, băng giấy đỏ dài 5 cm. Cả hai băng giấy dài bao nhiêu cm?', '19 cm', ['9 cm', '18 cm', '20 cm'], 'Tổng độ dài là: 14 + 5 = 19 (cm).'],
    ['Minh gấp được 16 chiếc thuyền giấy, Minh tặng em 4 chiếc. Minh còn lại bao nhiêu chiếc thuyền?', '12 chiếc thuyền', ['20 chiếc thuyền', '13 chiếc thuyền', '11 chiếc thuyền'], 'Số thuyền còn lại: 16 - 4 = 12 (chiếc).'],
    ['Một cửa hàng có 45 quả bóng, đã bán đi 20 quả bóng. Hỏi cửa hàng còn lại bao nhiêu quả bóng?', '25 quả bóng', ['65 quả bóng', '20 quả bóng', '35 quả bóng'], 'Số bóng còn lại: 45 - 20 = 25 (quả bóng).'],
    ['Buổi sáng cô bán được 30 quyển vở, buổi chiều bán được 20 quyển vở. Cả ngày cô bán được bao nhiêu quyển vở?', '50 quyển vở', ['10 quyển vở', '40 quyển vở', '60 quyển vở'], 'Cả ngày bán được: 30 + 20 = 50 (quyển vở).'],
    ['Hà hái được 11 quả táo, Mai hái được 8 quả táo. Cả hai bạn hái được bao nhiêu quả táo?', '19 quả táo', ['3 quả táo', '18 quả táo', '17 quả táo'], 'Cả hai bạn hái được: 11 + 8 = 19 (quả táo).'],
    ['Xe buýt chở 28 hành khách, đến bến có 8 người xuống xe. Trên xe còn lại bao nhiêu hành khách?', '20 người', ['36 người', '21 người', '18 người'], 'Số hành khách còn lại: 28 - 8 = 20 (người).'],
    ['Đoạn dây thứ nhất dài 32 cm, đoạn dây thứ hai dài 25 cm. Cả hai đoạn dây dài bao nhiêu xăng-ti-mét?', '57 cm', ['7 cm', '56 cm', '58 cm'], 'Tổng độ dài: 32 + 25 = 57 (cm).'],
    ['Mẹ mua 18 quả trứng, mẹ đã dùng 6 quả để làm bánh. Mẹ còn lại mấy quả trứng?', '12 quả trứng', ['24 quả trứng', '11 quả trứng', '13 quả trứng'], 'Số trứng còn lại: 18 - 6 = 12 (quả).'],
    ['Trong ao có 22 con vịt trắng và 15 con vịt vàng. Trong ao có tất cả bao nhiêu con vịt?', '37 con vịt', ['7 con vịt', '36 con vịt', '38 con vịt'], 'Tổng số vịt: 22 + 15 = 37 (con).'],
    ['Thư viện có 68 quyển truyện, các bạn đã mượn 24 quyển. Thư viện còn lại bao nhiêu quyển truyện?', '44 quyển', ['92 quyển', '43 quyển', '45 quyển'], 'Số truyện còn lại: 68 - 24 = 44 (quyển).'],
    ['Hải có 13 chiếc nhãn vở, Hải mua thêm 6 chiếc nữa. Hải có tất cả bao nhiêu nhãn vở?', '19 chiếc', ['7 chiếc', '18 chiếc', '20 chiếc'], '13 + 6 = 19 (chiếc nhãn vở).'],
    ['Đội văn nghệ có 12 bạn hát và 15 bạn múa. Đội văn nghệ có tất cả bao nhiêu bạn?', '27 bạn', ['3 bạn', '26 bạn', '28 bạn'], '12 + 15 = 27 (bạn).'],
    ['Sợi dây dài 48 cm, bố cắt bớt đi 18 cm. Sợi dây còn lại dài bao nhiêu cm?', '30 cm', ['66 cm', '20 cm', '38 cm'], '48 - 18 = 30 (cm).'],
    ['Na có 9 bút màu, Nga có 10 bút màu. Cả hai bạn có tất cả bao nhiêu chiếc bút màu?', '19 chiếc', ['1 chiếc', '18 chiếc', '20 chiếc'], '9 + 10 = 19 (chiếc bút màu).'],
    ['Trên bàn có 17 quyển vở, cô giáo lấy đi 7 quyển để chấm điểm. Trên bàn còn mấy quyển vở?', '10 quyển', ['24 quyển', '11 quyển', '9 quyển'], '17 - 7 = 10 (quyển vở).'],
  ];
  wordProblemsG1.forEach(([prompt, ans, dist, exp], idx) => {
    push({
      subject: 'toan',
      grade: 1,
      topic: 'Giải toán có lời văn',
      lesson: 'Bài toán thêm, bớt',
      difficulty: idx < 11 ? 'thong_hieu' : 'van_dung',
      question_type: 'math_word_problem',
      prompt,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 9: Quy luật và tư duy logic (math_logic - 22 câu)
  const logicG1: Array<[string, string, [string, string, string], string]> = [
    ['Tìm số tiếp theo của dãy số: 1, 3, 5, 7, ...', '9', ['8', '10', '11'], 'Quy luật: mỗi số sau hơn số trước 2 đơn vị (7 + 2 = 9).'],
    ['Tìm số tiếp theo của dãy: 10, 20, 30, 40, ...', '50', ['41', '45', '60'], 'Quy luật tăng thêm 10: 40 + 10 = 50.'],
    ['Tìm số tiếp theo của dãy: 20, 18, 16, 14, ...', '12', ['13', '11', '10'], 'Quy luật giảm đi 2 đơn vị: 14 - 2 = 12.'],
    ['Quy luật hình vẽ: ○ △ ○ △ ○ ... Hình tiếp theo là gì?', '△', ['○', '□', '★'], 'Các hình lặp lại xen kẽ Tròn rồi Tam giác, nên sau Tròn là Tam giác (△).'],
    ['Quy luật: □ □ ★ □ □ ★ □ □ ... Hình tiếp theo là:', '★', ['□', '○', '△'], 'Cụm lặp lại gồm 2 hình vuông và 1 ngôi sao, nên tiếp theo là ★.'],
    ['Tìm số còn thiếu: 100, 90, 80, ___, 60.', '70', ['75', '65', '85'], 'Mỗi số giảm đi 10: 80 - 10 = 70.'],
    ['Nam đứng thứ 3 từ đầu hàng, sau Nam còn 2 bạn nữa. Hỏi hàng đó có tất cả mấy bạn?', '5 bạn', ['4 bạn', '6 bạn', '3 bạn'], 'Gồm 3 bạn (từ đầu đến Nam) + 2 bạn đứng sau = 5 bạn.'],
    ['Trong một hàng dọc, Lan đứng trước Bình và Bình đứng trước Cúc. Ai đứng cuối cùng?', 'Cúc', ['Lan', 'Bình', 'Không xác định'], 'Thứ tự từ trước ra sau là: Lan → Bình → Cúc. Vậy Cúc đứng cuối.'],
    ['Hình vuông có 4 cạnh, 2 hình vuông rời nhau có tất cả bao nhiêu cạnh?', '8 cạnh', ['6 cạnh', '4 cạnh', '10 cạnh'], '4 + 4 = 8 cạnh.'],
    ['Hình tam giác có 3 cạnh, 2 hình tam giác rời nhau có tổng cộng mấy cạnh?', '6 cạnh', ['5 cạnh', '7 cạnh', '8 cạnh'], '3 + 3 = 6 cạnh.'],
    ['Tìm số thích hợp: 2 + 3 + 4 = 4 + 3 + ___', '2', ['3', '4', '5'], 'Hai vế đều cộng các số 2, 3, 4 nên số còn thiếu là 2.'],
    ['Nếu cộng một số với 0 thì kết quả như thế nào?', 'Bằng chính số đó', ['Bằng 0', 'Lớn hơn số đó 1 đơn vị', 'Bé hơn số đó'], 'Mọi số cộng với 0 đều bằng chính nó.'],
    ['Số nào cộng với 5 thì bằng 5 + 4?', '4', ['5', '9', '3'], 'Vì 5 + 4 = 4 + 5 nên số cần tìm là 4.'],
    ['Mẹ chia đều 6 chiếc kẹo cho 2 chị em. Mỗi người được mấy chiếc kẹo?', '3 chiếc', ['2 chiếc', '4 chiếc', '6 chiếc'], '3 + 3 = 6 nên mỗi người được 3 chiếc kẹo.'],
    ['Có 4 đôi tất (vớ) để trên bàn. Hỏi có tất cả bao nhiêu chiếc tất?', '8 chiếc', ['4 chiếc', '6 chiếc', '10 chiếc'], 'Mỗi đôi có 2 chiếc: 2 + 2 + 2 + 2 = 8 chiếc.'],
    ['Minh có 5 viên bi, Tú có nhiều hơn Minh 3 viên bi. Hỏi Tú có mấy viên bi?', '8 viên bi', ['2 viên bi', '7 viên bi', '9 viên bi'], '5 + 3 = 8 viên bi.'],
    ['Tìm số tiếp theo của dãy: 1, 4, 7, 10, ...', '13', ['11', '12', '14'], 'Quy luật: mỗi số cộng thêm 3 (10 + 3 = 13).'],
    ['Tìm số tiếp theo của dãy: 50, 45, 40, 35, ...', '30', ['32', '25', '34'], 'Quy luật: mỗi số trừ đi 5 (35 - 5 = 30).'],
    ['An cao hơn Bình, Cường cao hơn An. Hỏi trong ba bạn ai cao nhất?', 'Cường', ['An', 'Bình', 'Bằng nhau'], 'Bình < An < Cường nên Cường cao nhất.'],
    ['Một con gà có 2 chân. Hỏi 3 con gà có tất cả bao nhiêu chân?', '6 chân', ['4 chân', '5 chân', '8 chân'], '2 + 2 + 2 = 6 chân.'],
    ['Từ 3 chữ số 1, 2, 3, số lớn nhất có hai chữ số khác nhau lập được là:', '32', ['33', '23', '31'], 'Chọn chữ số hàng chục lớn nhất là 3, hàng đơn vị lớn tiếp theo là 2 → 32.'],
    ['Từ 3 chữ số 2, 5, 8, số bé nhất có hai chữ số khác nhau lập được là:', '25', ['22', '52', '28'], 'Hàng chục bé nhất là 2, hàng đơn vị bé tiếp theo là 5 → 25.'],
  ];
  logicG1.forEach(([prompt, ans, dist, exp], idx) => {
    push({
      subject: 'toan',
      grade: 1,
      topic: 'Tư duy logic và quy luật',
      lesson: 'Tìm quy luật & suy luận',
      difficulty: idx < 10 ? 'thong_hieu' : 'van_dung',
      question_type: 'math_logic',
      prompt,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  return list;
}

// ============================================================================
// 4. TOÁN HỌC LỚP 2 (>= 220 câu hỏi chuẩn chương trình Lớp 2)
// ============================================================================
function buildMathGrade2(): SeedQuestionRecord[] {
  const list: SeedQuestionRecord[] = [];
  const seenKeys = new Set<string>();
  const push = (q: SeedQuestionRecord) => {
    const key = `${q.question_type}::${q.prompt}::${q.passage ?? ''}::${JSON.stringify(q.options ?? {})}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    list.push(q);
  };

  // Dạng 1: Trắc nghiệm Toán lớp 2 (math_mcq - 30 câu: số đến 1000, đơn vị dm/m/km/kg/lít, thời gian, hình học)
  const g2Mcq: Array<[string, string, [string, string, string], string, string]> = [
    ['Số "Ba trăm linh năm" được viết là:', '305', ['350', '3005', '35'], '3 trăm, 0 chục, 5 đơn vị viết là 305.', 'Số đến 1000'],
    ['Số 642 đọc là:', 'Sáu trăm bốn mươi hai', ['Sáu bốn hai', 'Sáu trăm hai mươi tư', 'Bốn trăm sáu mươi hai'], '642 gồm 6 trăm, 4 chục, 2 đơn vị.', 'Số đến 1000'],
    ['Số gồm 5 trăm, 8 chục và 4 đơn vị là:', '584', ['548', '854', '485'], 'Viết theo thứ tự trăm - chục - đơn vị: 584.', 'Cấu tạo số'],
    ['Số lớn nhất có ba chữ số là:', '999', ['1000', '990', '909'], 'Số lớn nhất có 3 chữ số là 999.', 'Số đến 1000'],
    ['Số bé nhất có ba chữ số là:', '100', ['101', '99', '111'], 'Số có 3 chữ số bắt đầu từ 100.', 'Số đến 1000'],
    ['1 dm (đề-xi-mét) bằng bao nhiêu xăng-ti-mét?', '10 cm', ['100 cm', '1 cm', '50 cm'], '1 dm = 10 cm.', 'Đo lường'],
    ['1 m (mét) bằng bao nhiêu đề-xi-mét?', '10 dm', ['100 dm', '1 dm', '20 dm'], '1 m = 10 dm = 100 cm.', 'Đo lường'],
    ['1 m (mét) bằng bao nhiêu xăng-ti-mét?', '100 cm', ['10 cm', '1000 cm', '50 cm'], '1 m = 100 cm.', 'Đo lường'],
    ['1 km (ki-lô-mét) bằng bao nhiêu mét?', '1000 m', ['100 m', '10 m', '500 m'], '1 km = 1000 m.', 'Đo lường'],
    ['Đơn vị đo khối lượng quen thuộc là:', 'ki-lô-gam (kg)', ['xăng-ti-mét (cm)', 'lít (l)', 'giờ'], 'kg là đơn vị đo khối lượng (cân nặng).', 'Đo lường'],
    ['Đơn vị đo dung tích chất lỏng là:', 'lít (l)', ['ki-lô-gam (kg)', 'mét (m)', 'đề-xi-mét (dm)'], 'lít (l) dùng để đo lượng nước, sữa, dầu...', 'Đo lường'],
    ['Một ngày có bao nhiêu giờ?', '24 giờ', ['12 giờ', '20 giờ', '60 giờ'], 'Một ngày có 24 giờ (từ 0 giờ đến 24 giờ).', 'Thời gian'],
    ['1 giờ có bao nhiêu phút?', '60 phút', ['30 phút', '100 phút', '24 phút'], '1 giờ = 60 phút.', 'Thời gian'],
    ['14 giờ còn gọi là mấy giờ chiều?', '2 giờ chiều', ['4 giờ chiều', '1 giờ chiều', '3 giờ chiều'], '14 - 12 = 2 giờ chiều.', 'Thời gian'],
    ['19 giờ còn gọi là mấy giờ tối?', '7 giờ tối', ['9 giờ tối', '6 giờ tối', '8 giờ tối'], '19 - 12 = 7 giờ tối.', 'Thời gian'],
    ['Trong phép cộng 28 + 35 = 63, số 28 và 35 được gọi là gì?', 'Số hạng', ['Tổng', 'Số bị trừ', 'Hiệu'], 'Các số cộng lại gọi là số hạng, kết quả gọi là tổng.', 'Thành phần phép tính'],
    ['Trong phép trừ 72 - 28 = 44, số 72 gọi là gì?', 'Số bị trừ', ['Số trừ', 'Hiệu', 'Tổng'], 'Số đứng trước dấu trừ là số bị trừ.', 'Thành phần phép tính'],
    ['Trong phép nhân 2 × 7 = 14, số 14 gọi là gì?', 'Tích', ['Thừa số', 'Tổng', 'Thương'], 'Kết quả của phép nhân gọi là tích.', 'Bảng nhân chia'],
    ['Trong phép chia 20 : 5 = 4, số 4 gọi là gì?', 'Thương', ['Số bị chia', 'Số chia', 'Tích'], 'Kết quả của phép chia gọi là thương.', 'Bảng nhân chia'],
    ['Tổng của 46 và 28 là:', '74', ['64', '72', '84'], '46 + 28 = 74.', 'Cộng có nhớ'],
    ['Hiệu của 82 và 37 là:', '45', ['55', '44', '54'], '82 - 37 = 45.', 'Trừ có nhớ'],
    ['Phép nhân nào tương ứng với tổng 5 + 5 + 5 + 5?', '5 × 4', ['5 + 4', '4 × 4', '5 × 5'], 'Số 5 được lấy 4 lần viết thành 5 × 4.', 'Bảng nhân 5'],
    ['Số liền trước của số 500 là:', '499', ['501', '490', '400'], '500 - 1 = 499.', 'Số đến 1000'],
    ['Số liền sau của số 999 là:', '1000', ['998', '990', '100'], '999 + 1 = 1000.', 'Số đến 1000'],
    ['Hình tứ giác là hình có mấy cạnh?', '4 cạnh', ['3 cạnh', '5 cạnh', '6 cạnh'], 'Hình tứ giác gồm 4 đoạn thẳng khép kín (4 cạnh).', 'Hình học'],
    ['Khối hộp chữ nhật có bao nhiêu mặt?', '6 mặt', ['4 mặt', '8 mặt', '12 mặt'], 'Khối hộp chữ nhật (như hộp phấn, viên gạch) có 6 mặt.', 'Hình khối'],
    ['Độ dài đường gấp khúc gồm 3 đoạn thẳng dài 4 cm, 5 cm, 6 cm là:', '15 cm', ['14 cm', '16 cm', '11 cm'], '4 + 5 + 6 = 15 (cm).', 'Hình học'],
    ['Chu vi hình tam giác có 3 cạnh đều dài 5 cm là:', '15 cm', ['10 cm', '20 cm', '25 cm'], '5 + 5 + 5 = 15 (cm).', 'Hình học'],
    ['Một năm có bao nhiêu tháng?', '12 tháng', ['10 tháng', '7 tháng', '24 tháng'], 'Một năm có 12 tháng, từ tháng 1 đến tháng 12.', 'Thời gian'],
    ['Tháng nào có ngày Quốc tế Thiếu nhi 1/6?', 'Tháng Sáu', ['Tháng Năm', 'Tháng Bảy', 'Tháng Chín'], 'Ngày 1/6 là thuộc tháng Sáu.', 'Thời gian'],
  ];
  g2Mcq.forEach(([prompt, ans, dist, exp, topic], idx) => {
    push({
      subject: 'toan',
      grade: 2,
      topic,
      lesson: topic,
      difficulty: idx < 15 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_mcq',
      prompt,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 2: Điền kết quả phép tính (math_calc_input - 36 câu: cộng trừ có nhớ, nhân chia 2,3,4,5, cộng trừ đến 1000)
  const calcG2: Array<[string, number, string]> = [
    ['28 + 36 = ?', 64, 'Cộng có nhớ phạm vi 100'],
    ['47 + 25 = ?', 72, 'Cộng có nhớ phạm vi 100'],
    ['59 + 34 = ?', 93, 'Cộng có nhớ phạm vi 100'],
    ['68 + 19 = ?', 87, 'Cộng có nhớ phạm vi 100'],
    ['37 + 48 = ?', 85, 'Cộng có nhớ phạm vi 100'],
    ['72 - 28 = ?', 44, 'Trừ có nhớ phạm vi 100'],
    ['81 - 35 = ?', 46, 'Trừ có nhớ phạm vi 100'],
    ['90 - 46 = ?', 44, 'Trừ có nhớ phạm vi 100'],
    ['64 - 29 = ?', 35, 'Trừ có nhớ phạm vi 100'],
    ['100 - 37 = ?', 63, 'Trừ có nhớ phạm vi 100'],
    ['2 × 6 = ?', 12, 'Bảng nhân 2'],
    ['2 × 9 = ?', 18, 'Bảng nhân 2'],
    ['5 × 4 = ?', 20, 'Bảng nhân 5'],
    ['5 × 7 = ?', 35, 'Bảng nhân 5'],
    ['5 × 9 = ?', 45, 'Bảng nhân 5'],
    ['3 × 4 = ?', 12, 'Bảng nhân 3'],
    ['4 × 5 = ?', 20, 'Bảng nhân 4'],
    ['16 : 2 = ?', 8, 'Bảng chia 2'],
    ['18 : 2 = ?', 9, 'Bảng chia 2'],
    ['30 : 5 = ?', 6, 'Bảng chia 5'],
    ['40 : 5 = ?', 8, 'Bảng chia 5'],
    ['25 : 5 = ?', 5, 'Bảng chia 5'],
    ['240 + 350 = ?', 590, 'Cộng số có ba chữ số'],
    ['425 + 163 = ?', 588, 'Cộng số có ba chữ số'],
    ['678 - 245 = ?', 433, 'Trừ số có ba chữ số'],
    ['890 - 340 = ?', 550, 'Trừ số có ba chữ số'],
    ['356 + 128 = ?', 484, 'Cộng có nhớ phạm vi 1000'],
    ['542 - 218 = ?', 324, 'Trừ có nhớ phạm vi 1000'],
    ['2 × 5 + 15 = ?', 25, 'Tính giá trị biểu thức'],
    ['5 × 6 - 12 = ?', 18, 'Tính giá trị biểu thức'],
    ['20 : 2 + 34 = ?', 44, 'Tính giá trị biểu thức'],
    ['45 : 5 + 21 = ?', 30, 'Tính giá trị biểu thức'],
    ['19 + 25 + 31 = ?', 75, 'Tính nhanh'],
    ['100 - 25 - 15 = ?', 60, 'Tính nhẩm'],
    ['365 + 235 = ?', 600, 'Cộng có nhớ phạm vi 1000'],
    ['700 - 250 = ?', 450, 'Trừ phạm vi 1000'],
  ];
  calcG2.forEach(([expr, ans, topic], idx) => {
    push({
      subject: 'toan',
      grade: 2,
      topic,
      lesson: topic,
      difficulty: idx < 14 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_calc_input',
      prompt: `Tính kết quả: ${expr}`,
      options: {},
      correct_answer: String(ans),
      explanation: `Kết quả đúng là ${ans}.`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 3: Tìm thành phần chưa biết & điền số thích hợp (math_missing_num - 28 câu)
  const missingG2: Array<[string, number, string]> = [
    ['x + 28 = 63. Tìm x:', 35, 'Muốn tìm số hạng chưa biết, lấy tổng trừ số hạng đã biết: 63 - 28 = 35.'],
    ['45 + x = 82. Tìm x:', 37, 'x = 82 - 45 = 37.'],
    ['x - 24 = 38. Tìm x:', 62, 'Muốn tìm số bị trừ, lấy hiệu cộng số trừ: 38 + 24 = 62.'],
    ['71 - x = 29. Tìm x:', 42, 'Muốn tìm số trừ, lấy số bị trừ trừ hiệu: 71 - 29 = 42.'],
    ['2 × ___ = 14', 7, '2 × 7 = 14.'],
    ['5 × ___ = 40', 8, '5 × 8 = 40.'],
    ['___ : 2 = 6', 12, '12 : 2 = 6.'],
    ['___ : 5 = 7', 35, '35 : 5 = 7.'],
    ['3 dm = ___ cm', 30, '1 dm = 10 cm nên 3 dm = 30 cm.'],
    ['50 cm = ___ dm', 5, '10 cm = 1 dm nên 50 cm = 5 dm.'],
    ['4 m = ___ dm', 40, '1 m = 10 dm nên 4 m = 40 dm.'],
    ['2 m = ___ cm', 200, '1 m = 100 cm nên 2 m = 200 cm.'],
    ['100, 200, 300, ___, 500', 400, 'Các số tròn trăm tăng dần: 400.'],
    ['205, 210, 215, ___, 225', 220, 'Mỗi số tăng thêm 5: 215 + 5 = 220.'],
    ['x + 120 = 350. Tìm x:', 230, 'x = 350 - 120 = 230.'],
    ['560 - x = 210. Tìm x:', 350, 'x = 560 - 210 = 350.'],
    ['x - 145 = 255. Tìm x:', 400, 'x = 255 + 145 = 400.'],
    ['2 × 8 = ___ + 6', 10, '2 × 8 = 16; 16 - 6 = 10.'],
    ['5 × 5 = 30 - ___', 5, '5 × 5 = 25; 30 - 5 = 25.'],
    ['18 : 2 = ___ + 4', 5, '18 : 2 = 9; 9 - 4 = 5.'],
    ['45 : 5 = 15 - ___', 6, '45 : 5 = 9; 15 - 6 = 9.'],
    ['38 + ___ = 100', 62, '100 - 38 = 62.'],
    ['100 - ___ = 45', 55, '100 - 45 = 55.'],
    ['2 kg + 8 kg = ___ kg', 10, '2 + 8 = 10 kg.'],
    ['50 l - 15 l = ___ l', 35, '50 - 15 = 35 lít.'],
    ['140, 142, 144, ___, 148', 146, 'Các số chẵn tăng thêm 2: 144 + 2 = 146.'],
    ['900, 800, 700, ___, 500', 600, 'Các số tròn trăm giảm dần: 600.'],
    ['2 × ___ = 10 + 10', 10, '10 + 10 = 20; 2 × 10 = 20.'],
  ];
  missingG2.forEach(([prompt, ans, exp], idx) => {
    push({
      subject: 'toan',
      grade: 2,
      topic: 'Tìm thành phần chưa biết',
      lesson: 'Tìm x và đổi đơn vị đo',
      difficulty: idx < 12 ? 'thong_hieu' : 'van_dung',
      question_type: 'math_missing_num',
      prompt: `Điền số thích hợp vào chỗ trống (hoặc tìm x): ${prompt}`,
      options: {},
      correct_answer: String(ans),
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 4: So sánh hai số / biểu thức (math_compare - 24 câu)
  const compareG2: Array<[string, string, '>' | '<' | '=', string]> = [
    ['345', '354', '<', 'Cùng hàng trăm 3, so sánh hàng chục: 4 < 5 nên 345 < 354.'],
    ['609', '599', '>', '6 trăm lớn hơn 5 trăm nên 609 > 599.'],
    ['450', '400 + 50', '=', '400 + 50 = 450.'],
    ['28 + 37', '64', '>', '28 + 37 = 65 > 64.'],
    ['82 - 39', '43', '=', '82 - 39 = 43.'],
    ['2 × 8', '15', '>', '2 × 8 = 16 > 15.'],
    ['5 × 6', '35', '<', '5 × 6 = 30 < 35.'],
    ['20 : 2', '5 × 2', '=', '20 : 2 = 10 và 5 × 2 = 10.'],
    ['35 : 5', '14 : 2', '=', '35 : 5 = 7 và 14 : 2 = 7.'],
    ['3 dm', '28 cm', '>', '3 dm = 30 cm > 28 cm.'],
    ['1 m', '95 cm', '>', '1 m = 100 cm > 95 cm.'],
    ['50 cm', '5 dm', '=', '5 dm = 50 cm.'],
    ['420 + 180', '600', '=', '420 + 180 = 600.'],
    ['750 - 230', '500', '>', '750 - 230 = 520 > 500.'],
    ['100 - 48', '55', '<', '100 - 48 = 52 < 55.'],
    ['5 × 9', '50 - 5', '=', '5 × 9 = 45 và 50 - 5 = 45.'],
    ['2 × 7', '20 - 5', '<', '2 × 7 = 14 < 15.'],
    ['899', '900', '<', '899 đứng liền trước 900 nên 899 < 900.'],
    ['1000', '999', '>', 'Số có 4 chữ số lớn hơn số có 3 chữ số.'],
    ['45 : 5', '16 : 2', '>', '45 : 5 = 9 > 8 (16 : 2 = 8).'],
    ['24 kg + 18 kg', '40 kg', '>', '24 + 18 = 42 kg > 40 kg.'],
    ['1 ngày', '20 giờ', '>', '1 ngày = 24 giờ > 20 giờ.'],
    ['1 giờ', '60 phút', '=', '1 giờ = 60 phút.'],
    ['326 + 142', '470', '<', '326 + 142 = 468 < 470.'],
  ];
  compareG2.forEach(([leftExpr, rightExpr, ans, exp], idx) => {
    push({
      subject: 'toan',
      grade: 2,
      topic: 'So sánh số và biểu thức',
      lesson: 'Điền dấu >, <, =',
      difficulty: idx < 10 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_compare',
      prompt: `Chọn dấu >, < hoặc = thích hợp vào chỗ trống:`,
      options: { leftExpr, rightExpr, choices: ['>', '<', '='] },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 5: Nối phép tính với kết quả (math_match - 20 câu)
  const mathMatchG2: Array<Array<[string, string]>> = [
    [['2 × 7', '14'], ['5 × 6', '30'], ['18 : 2', '9']],
    [['2 × 9', '18'], ['5 × 8', '40'], ['35 : 5', '7']],
    [['28 + 34', '62'], ['73 - 28', '45'], ['49 + 27', '76']],
    [['92 - 36', '56'], ['37 + 45', '82'], ['100 - 42', '58']],
    [['5 × 3', '15'], ['16 : 2', '8'], ['45 : 5', '9']],
    [['2 × 4', '8'], ['5 × 5', '25'], ['30 : 5', '6']],
    [['240 + 130', '370'], ['680 - 250', '430'], ['510 + 290', '800']],
    [['900 - 450', '450'], ['320 + 240', '560'], ['770 - 150', '620']],
    [['3 dm', '30 cm'], ['5 m', '50 dm'], ['2 m', '200 cm']],
    [['14 giờ', '2 giờ chiều'], ['17 giờ', '5 giờ chiều'], ['20 giờ', '8 giờ tối']],
    [['5 × 7', '35'], ['20 : 2', '10'], ['2 × 8', '16']],
    [['54 + 29', '83'], ['81 - 37', '44'], ['66 + 18', '84']],
    [['75 - 48', '27'], ['39 + 52', '91'], ['90 - 26', '64']],
    [['12 : 2', '6'], ['40 : 5', '8'], ['5 × 9', '45']],
    [['312 + 245', '557'], ['864 - 421', '443'], ['150 + 350', '500']],
    [['1 ngày', '24 giờ'], ['1 giờ', '60 phút'], ['1 tuần', '7 ngày']],
    [['2 × 5', '10'], ['5 × 4', '20'], ['14 : 2', '7']],
    [['63 + 28', '91'], ['74 - 39', '35'], ['46 + 38', '84']],
    [['25 : 5', '5'], ['2 × 6', '12'], ['50 : 5', '10']],
    [['435 + 123', '558'], ['789 - 345', '444'], ['600 + 250', '850']],
  ];
  mathMatchG2.forEach((ps, idx) => {
    const pairs = ps.map((p, i) => ({ id: `p${i + 1}`, left: p[0], right: p[1] }));
    const correctMap: Record<string, string> = {};
    pairs.forEach((p) => {
      correctMap[p.id] = p.right;
    });
    push({
      subject: 'toan',
      grade: 2,
      topic: 'Nối phép tính và đơn vị',
      lesson: 'Nối cặp tương ứng',
      difficulty: idx < 10 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_match',
      prompt: `Nối mỗi nội dung ở cột trái với giá trị đúng ở cột phải:`,
      options: { pairs },
      correct_answer: correctMap,
      explanation: `Kết quả nối đúng: ${pairs.map((p) => `${p.left} = ${p.right}`).join(', ')}.`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 6: Sắp xếp các số (math_order - 20 câu)
  const orderG2: Array<{ nums: number[]; dir: 'asc' | 'desc' }> = [
    { nums: [345, 289, 412, 198], dir: 'asc' },
    { nums: [560, 490, 720, 610], dir: 'desc' },
    { nums: [805, 850, 508, 580], dir: 'asc' },
    { nums: [912, 921, 192, 291], dir: 'desc' },
    { nums: [431, 413, 341, 314], dir: 'asc' },
    { nums: [777, 707, 770, 700], dir: 'desc' },
    { nums: [125, 251, 152, 215], dir: 'asc' },
    { nums: [648, 684, 468, 486], dir: 'desc' },
    { nums: [99, 105, 100, 150], dir: 'asc' },
    { nums: [999, 1000, 899, 990], dir: 'desc' },
    { nums: [302, 320, 203, 230], dir: 'asc' },
    { nums: [514, 541, 451, 415], dir: 'desc' },
    { nums: [67, 76, 167, 176], dir: 'asc' },
    { nums: [824, 842, 482, 428], dir: 'desc' },
    { nums: [250, 520, 205, 502], dir: 'asc' },
    { nums: [739, 793, 937, 973], dir: 'desc' },
    { nums: [111, 101, 110, 100], dir: 'asc' },
    { nums: [655, 565, 556, 665], dir: 'desc' },
    { nums: [389, 398, 839, 893], dir: 'asc' },
    { nums: [404, 440, 444, 400], dir: 'desc' },
  ];
  orderG2.forEach((o, idx) => {
    const sorted = [...o.nums].sort((a, b) => (o.dir === 'asc' ? a - b : b - a));
    const dirLabel = o.dir === 'asc' ? 'từ BÉ đến LỚN' : 'từ LỚN đến BÉ';
    push({
      subject: 'toan',
      grade: 2,
      topic: 'Sắp xếp số có ba chữ số',
      lesson: `Xếp số ${dirLabel}`,
      difficulty: idx < 10 ? 'nhan_biet' : 'thong_hieu',
      question_type: 'math_order',
      prompt: `Sắp xếp các số sau theo thứ tự ${dirLabel}:`,
      options: { numbers: o.nums, orderDirection: o.dir },
      correct_answer: sorted,
      explanation: `Thứ tự đúng ${dirLabel} là: ${sorted.join(', ')}.`,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 7: Quan sát hình ảnh và trả lời (math_visual - 22 câu: đồng hồ rưỡi/15 phút, hình học, thước cm)
  const visualG2: Array<{
    prompt: string;
    ans: string;
    dist: [string, string, string];
    visualData: QuestionOptions['visualData'];
    exp: string;
    topic: string;
  }> = [
    { prompt: 'Đồng hồ dưới đây đang chỉ mấy giờ mấy phút?', ans: '8 giờ 30 phút', dist: ['8 giờ 15 phút', '6 giờ 40 phút', '9 giờ 30 phút'], visualData: { kind: 'clock_read', hour: 8, minute: 30 }, exp: 'Kim ngắn ở giữa 8 và 9, kim dài chỉ số 6 là 8 giờ 30 phút (8 giờ rưỡi).', topic: 'Xem đồng hồ' },
    { prompt: 'Quan sát đồng hồ và cho biết mấy giờ?', ans: '2 giờ 15 phút', dist: ['2 giờ 30 phút', '3 giờ 15 phút', '12 giờ 10 phút'], visualData: { kind: 'clock_read', hour: 2, minute: 15 }, exp: 'Kim ngắn chỉ qua số 2 một chút, kim dài chỉ số 3 là 2 giờ 15 phút.', topic: 'Xem đồng hồ' },
    { prompt: 'Đồng hồ đang chỉ mấy giờ?', ans: '10 giờ 30 phút', dist: ['10 giờ 15 phút', '6 giờ 50 phút', '11 giờ 30 phút'], visualData: { kind: 'clock_read', hour: 10, minute: 30 }, exp: 'Kim ngắn giữa 10 và 11, kim dài chỉ số 6 là 10 giờ 30 phút.', topic: 'Xem đồng hồ' },
    { prompt: 'Đồng hồ đang chỉ mấy giờ?', ans: '4 giờ 15 phút', dist: ['3 giờ 20 phút', '4 giờ 30 phút', '5 giờ 15 phút'], visualData: { kind: 'clock_read', hour: 4, minute: 15 }, exp: 'Kim ngắn qua số 4, kim dài chỉ số 3 là 4 giờ 15 phút.', topic: 'Xem đồng hồ' },
    { prompt: 'Đồng hồ đang chỉ mấy giờ?', ans: '7 giờ 30 phút', dist: ['7 giờ 15 phút', '6 giờ 35 phút', '8 giờ 30 phút'], visualData: { kind: 'clock_read', hour: 7, minute: 30 }, exp: 'Kim ngắn giữa 7 và 8, kim dài chỉ số 6 là 7 giờ 30 phút.', topic: 'Xem đồng hồ' },
    { prompt: 'Đồng hồ đang chỉ mấy giờ?', ans: '11 giờ 15 phút', dist: ['11 giờ 30 phút', '3 giờ 55 phút', '12 giờ 15 phút'], visualData: { kind: 'clock_read', hour: 11, minute: 15 }, exp: 'Kim ngắn chỉ số 11, kim dài chỉ số 3 là 11 giờ 15 phút.', topic: 'Xem đồng hồ' },
    { prompt: 'Quan sát thước kẻ, chiếc bút chì dài bao nhiêu xăng-ti-mét? (Đổi ra mi-li-mét nếu 1 cm = 10 mm? Không, hỏi số cm!)', ans: '11 cm', dist: ['10 cm', '12 cm', '9 cm'], visualData: { kind: 'ruler_measure', cm: 11 }, exp: 'Bút dài từ vạch 0 đến vạch 11 nên dài 11 cm.', topic: 'Đo độ dài' },
    { prompt: 'Chiếc bút chì trong hình dài 12 cm, tức là dài hơn 1 dm bao nhiêu cm?', ans: '2 cm', dist: ['1 cm', '3 cm', '10 cm'], visualData: { kind: 'ruler_measure', cm: 12 }, exp: '1 dm = 10 cm. Bút dài 12 cm nên dài hơn 1 dm là 12 - 10 = 2 cm.', topic: 'Đo độ dài' },
    { prompt: 'Chiếc bút chì trong hình dài bao nhiêu đề-xi-mét?', ans: '1 dm', dist: ['10 dm', '2 dm', '5 dm'], visualData: { kind: 'ruler_measure', cm: 10 }, exp: 'Bút dài 10 cm, mà 10 cm = 1 dm.', topic: 'Đo độ dài' },
    { prompt: 'Hình bên là hình vuông có cạnh 5 cm. Chu vi hình vuông đó là:', ans: '20 cm', dist: ['10 cm', '15 cm', '25 cm'], visualData: { kind: 'shape_identify', shape: 'square' }, exp: 'Chu vi hình vuông = 5 + 5 + 5 + 5 = 20 cm.', topic: 'Hình học' },
    { prompt: 'Hình chữ nhật có chiều dài 8 cm, chiều rộng 4 cm. Tổng độ dài 4 cạnh là:', ans: '24 cm', dist: ['12 cm', '16 cm', '20 cm'], visualData: { kind: 'shape_identify', shape: 'rectangle' }, exp: '8 + 4 + 8 + 4 = 24 cm.', topic: 'Hình học' },
    { prompt: 'Hình tam giác có 3 cạnh dài lần lượt là 6 cm, 7 cm, 8 cm. Chu vi hình tam giác là:', ans: '21 cm', dist: ['13 cm', '15 cm', '20 cm'], visualData: { kind: 'shape_identify', shape: 'triangle' }, exp: '6 + 7 + 8 = 21 cm.', topic: 'Hình học' },
    { prompt: 'Có 2 nhóm mỗi nhóm 5 ngôi sao. Phép nhân biểu diễn tổng số ngôi sao là:', ans: '5 × 2 = 10', dist: ['5 + 2 = 7', '2 × 2 = 4', '5 × 5 = 25'], visualData: { kind: 'count_items', item: 'star', count: 10 }, exp: '5 ngôi sao được lấy 2 lần: 5 × 2 = 10.', topic: 'Phép nhân trực quan' },
    { prompt: 'Có 12 quả táo chia đều vào 2 đĩa. Mỗi đĩa có mấy quả táo?', ans: '6 quả', dist: ['5 quả', '4 quả', '10 quả'], visualData: { kind: 'count_items', item: 'apple', count: 12 }, exp: '12 : 2 = 6 quả táo.', topic: 'Phép chia trực quan' },
    { prompt: 'Có 10 bông hoa cắm đều vào 5 lọ. Mỗi lọ có mấy bông hoa?', ans: '2 bông', dist: ['5 bông', '3 bông', '4 bông'], visualData: { kind: 'count_items', item: 'flower', count: 10 }, exp: '10 : 5 = 2 bông hoa.', topic: 'Phép chia trực quan' },
    { prompt: 'Đồng hồ đang chỉ mấy giờ? (giờ ăn trưa)', ans: '12 giờ', dist: ['6 giờ', '1 giờ', '11 giờ'], visualData: { kind: 'clock_read', hour: 12, minute: 0 }, exp: 'Cả kim ngắn và kim dài đều chỉ số 12 là 12 giờ.', topic: 'Xem đồng hồ' },
    { prompt: 'Đồng hồ đang chỉ mấy giờ?', ans: '5 giờ 30 phút', dist: ['5 giờ 15 phút', '6 giờ 25 phút', '4 giờ 30 phút'], visualData: { kind: 'clock_read', hour: 5, minute: 30 }, exp: 'Kim ngắn giữa 5 và 6, kim dài chỉ số 6 là 5 giờ 30 phút.', topic: 'Xem đồng hồ' },
    { prompt: 'Đồng hồ đang chỉ mấy giờ?', ans: '1 giờ 15 phút', dist: ['1 giờ 30 phút', '3 giờ 05 phút', '2 giờ 15 phút'], visualData: { kind: 'clock_read', hour: 1, minute: 15 }, exp: 'Kim ngắn chỉ qua số 1, kim dài chỉ số 3 là 1 giờ 15 phút.', topic: 'Xem đồng hồ' },
    { prompt: 'Có 14 chiếc bút chì bó thành 2 bó bằng nhau. Mỗi bó có mấy chiếc?', ans: '7 chiếc', dist: ['6 chiếc', '8 chiếc', '12 chiếc'], visualData: { kind: 'count_items', item: 'pencil', count: 14 }, exp: '14 : 2 = 7 chiếc bút chì.', topic: 'Phép chia trực quan' },
    { prompt: 'Quan sát hình tròn, hình tròn có mấy cạnh thẳng?', ans: '0 cạnh', dist: ['1 cạnh', '2 cạnh', '4 cạnh'], visualData: { kind: 'shape_identify', shape: 'circle' }, exp: 'Đường bao quanh hình tròn là đường cong khép kín, không có cạnh thẳng.', topic: 'Hình học' },
    { prompt: 'Đoạn thước đo bút dài 8 cm. Nếu nối thêm 12 cm nữa thì dài bao nhiêu dm?', ans: '2 dm', dist: ['20 dm', '1 dm', '4 dm'], visualData: { kind: 'ruler_measure', cm: 8 }, exp: '8 cm + 12 cm = 20 cm = 2 dm.', topic: 'Đo độ dài' },
    { prompt: 'Đồng hồ chỉ 9 giờ 30 phút, còn được gọi là:', ans: '9 giờ rưỡi', dist: ['9 giờ kém 30', '10 giờ rưỡi', '8 giờ rưỡi'], visualData: { kind: 'clock_read', hour: 9, minute: 30 }, exp: '30 phút tương ứng với một nửa giờ (rưỡi).', topic: 'Xem đồng hồ' },
  ];
  visualG2.forEach((v, idx) => {
    push({
      subject: 'toan',
      grade: 2,
      topic: v.topic,
      lesson: v.topic,
      difficulty: idx < 11 ? 'thong_hieu' : 'van_dung',
      question_type: 'math_visual',
      prompt: v.prompt,
      options: { choices: rotateChoices(v.ans, v.dist, idx), visualData: v.visualData },
      correct_answer: v.ans,
      explanation: v.exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 8: Giải toán có lời văn lớp 2 (math_word_problem - 24 câu: nhiều hơn/ít hơn, nhân/chia, 3 chữ số)
  const wordProblemsG2: Array<[string, string, [string, string, string], string]> = [
    ['Bao gạo tẻ nặng 38 kg, bao gạo nếp nhẹ hơn bao gạo tẻ 14 kg. Hỏi bao gạo nếp nặng bao nhiêu ki-lô-gam?', '24 kg', ['52 kg', '26 kg', '22 kg'], 'Bao gạo nếp nặng: 38 - 14 = 24 (kg).'],
    ['Lớp 2A trồng được 27 cây xanh, lớp 2B trồng được nhiều hơn lớp 2A 15 cây. Hỏi lớp 2B trồng được bao nhiêu cây?', '42 cây', ['12 cây', '32 cây', '43 cây'], 'Số cây lớp 2B trồng: 27 + 15 = 42 (cây).'],
    ['Mỗi đĩa có 5 quả cam. Hỏi 6 đĩa như thế có tất cả bao nhiêu quả cam?', '30 quả cam', ['11 quả cam', '25 quả cam', '35 quả cam'], 'Số quả cam có tất cả là: 5 × 6 = 30 (quả).'],
    ['Có 18 bông hoa cắm đều vào 2 bình. Hỏi mỗi bình có bao nhiêu bông hoa?', '9 bông hoa', ['16 bông hoa', '8 bông hoa', '10 bông hoa'], 'Mỗi bình có: 18 : 2 = 9 (bông hoa).'],
    ['Cô giáo có 35 quyển vở chia đều cho 5 bạn học sinh giỏi. Hỏi mỗi bạn được mấy quyển vở?', '7 quyển vở', ['30 quyển vở', '6 quyển vở', '8 quyển vở'], 'Mỗi bạn được: 35 : 5 = 7 (quyển vở).'],
    ['Mỗi con gà có 2 chân. Hỏi 8 con gà có tất cả bao nhiêu cái chân?', '16 cái chân', ['10 cái chân', '14 cái chân', '18 cái chân'], 'Số chân của 8 con gà: 2 × 8 = 16 (cái chân).'],
    ['Buổi sáng cửa hàng bán được 145 lít dầu, buổi chiều bán được 234 lít dầu. Cả hai buổi bán được bao nhiêu lít dầu?', '379 lít', ['89 lít', '369 lít', '389 lít'], 'Cả hai buổi bán được: 145 + 234 = 379 (lít).'],
    ['Thùng thứ nhất có 64 lít nước, thùng thứ hai có ít hơn thùng thứ nhất 18 lít. Hỏi thùng thứ hai có bao nhiêu lít nước?', '46 lít', ['82 lít', '44 lít', '56 lít'], 'Số nước ở thùng thứ hai: 64 - 18 = 46 (lít).'],
    ['Một sợi dây dài 8 dm, người ta cắt đi 35 cm. Hỏi sợi dây còn lại dài bao nhiêu xăng-ti-mét?', '45 cm', ['27 cm', '55 cm', '43 cm'], 'Đổi 8 dm = 80 cm. Còn lại: 80 - 35 = 45 (cm).'],
    ['Mỗi hộp bút có 5 chiếc bút chì. Hỏi 9 hộp như thế có tất cả bao nhiêu chiếc bút chì?', '45 chiếc', ['14 chiếc', '40 chiếc', '50 chiếc'], '5 × 9 = 45 (chiếc bút chì).'],
    ['Can to đựng 25 lít nước mắm, can nhỏ đựng ít hơn can to 9 lít. Hỏi cả hai can đựng bao nhiêu lít nước mắm?', '41 lít', ['16 lít', '34 lít', '59 lít'], 'Can nhỏ: 25 - 9 = 16 lít. Cả hai can: 25 + 16 = 41 lít.'],
    ['Quãng đường từ nhà đến trường dài 450 m, Nam đã đi được 220 m. Hỏi Nam còn phải đi bao nhiêu mét nữa?', '230 m', ['670 m', '220 m', '330 m'], '450 - 220 = 230 (m).'],
    ['Có 40 chiếc bánh xếp đều vào các hộp, mỗi hộp 5 chiếc. Hỏi xếp được bao nhiêu hộp bánh?', '8 hộp', ['35 hộp', '7 hộp', '9 hộp'], '40 : 5 = 8 (hộp).'],
    ['Anh cao 135 cm, em thấp hơn anh 23 cm. Hỏi em cao bao nhiêu xăng-ti-mét?', '112 cm', ['158 cm', '113 cm', '122 cm'], '135 - 23 = 112 (cm).'],
    ['Mỗi bàn học có 2 học sinh ngồi. Hỏi 7 bàn như thế có bao nhiêu học sinh?', '14 học sinh', ['9 học sinh', '12 học sinh', '16 học sinh'], '2 × 7 = 14 (học sinh).'],
    ['Một trang trại có 325 con gà và 240 con vịt. Trang trại có tất cả bao nhiêu con gà và vịt?', '565 con', ['85 con', '555 con', '575 con'], '325 + 240 = 565 (con).'],
    ['Bố đi công tác 1 tuần và 3 ngày. Hỏi bố đi công tác tất cả bao nhiêu ngày?', '10 ngày', ['4 ngày', '7 ngày', '11 ngày'], '1 tuần = 7 ngày. Tổng số ngày: 7 + 3 = 10 (ngày).'],
    ['Trên xe buýt có 32 người, đến trạm có 14 người xuống xe và 9 người lên xe. Lúc này trên xe có mấy người?', '27 người', ['18 người', '37 người', '25 người'], '32 - 14 + 9 = 27 (người).'],
    ['Có 16 chiếc tất (vớ). Hỏi có tất cả bao nhiêu đôi tất?', '8 đôi', ['14 đôi', '18 đôi', '4 đôi'], 'Mỗi đôi gồm 2 chiếc: 16 : 2 = 8 (đôi).'],
    ['Trong vườn có 5 hàng cây, mỗi hàng trồng 4 cây bưởi. Hỏi trong vườn có tất cả bao nhiêu cây bưởi?', '20 cây', ['9 cây', '16 cây', '25 cây'], '4 × 5 = 20 (cây).'],
    ['Mẹ mua 2 túi cam, mỗi túi nặng 5 kg. Hỏi mẹ mua tất cả bao nhiêu ki-lô-gam cam?', '10 kg', ['7 kg', '12 kg', '15 kg'], '5 × 2 = 10 (kg).'],
    ['Thư viện trường có 580 quyển sách, học sinh đã mượn 160 quyển. Thư viện còn lại bao nhiêu quyển sách?', '420 quyển', ['740 quyển', '410 quyển', '430 quyển'], '580 - 160 = 420 (quyển).'],
    ['Mỗi ngày bé đọc 5 trang truyện. Hỏi sau 4 ngày bé đọc được bao nhiêu trang truyện?', '20 trang', ['9 trang', '15 trang', '25 trang'], '5 × 4 = 20 (trang).'],
    ['Một đoạn đường dài 1 km, chú công nhân đã sửa được 600 m. Còn lại bao nhiêu mét chưa sửa?', '400 m', ['500 m', '300 m', '1600 m'], '1 km = 1000 m. Còn lại: 1000 - 600 = 400 (m).'],
  ];
  wordProblemsG2.forEach(([prompt, ans, dist, exp], idx) => {
    push({
      subject: 'toan',
      grade: 2,
      topic: 'Giải toán có lời văn lớp 2',
      lesson: 'Bài toán thực tế',
      difficulty: idx < 12 ? 'thong_hieu' : 'van_dung',
      question_type: 'math_word_problem',
      prompt,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  // Dạng 9: Tìm quy luật và giải câu đố tư duy (math_logic - 22 câu)
  const logicG2: Array<[string, string, [string, string, string], string]> = [
    ['Tìm số tiếp theo trong dãy: 2, 4, 8, 16, ...', '32', ['24', '20', '30'], 'Quy luật: mỗi số sau gấp đôi số trước (16 × 2 = 32).'],
    ['Tìm số tiếp theo trong dãy: 1, 2, 4, 7, 11, ...', '16', ['14', '15', '17'], 'Khoảng cách tăng dần +1, +2, +3, +4, +5: 11 + 5 = 16.'],
    ['Tìm số tiếp theo: 5, 10, 15, 20, 25, ...', '30', ['28', '35', '40'], 'Các số trong bảng nhân 5 tăng dần: 25 + 5 = 30.'],
    ['Hiện nay An 7 tuổi, anh của An 12 tuổi. Hỏi 3 năm nữa anh hơn An bao nhiêu tuổi?', '5 tuổi', ['8 tuổi', '2 tuổi', '6 tuổi'], 'Hiệu số tuổi không đổi theo thời gian: 12 - 7 = 5 tuổi.'],
    ['Thứ Hai tuần này là ngày 5. Hỏi Thứ Hai tuần sau là ngày mấy?', 'Ngày 12', ['Ngày 10', 'Ngày 11', 'Ngày 13'], 'Một tuần có 7 ngày nên 5 + 7 = 12.'],
    ['Có 10 cây xanh trồng thành 1 hàng thẳng, khoảng cách giữa hai cây liền nhau là 2 m. Khoảng cách từ cây đầu đến cây cuối là:', '18 m', ['20 m', '16 m', '22 m'], '10 cây có 9 khoảng cách: 2 × 9 = 18 m.'],
    ['Số nhỏ nhất có 3 chữ số khác nhau là:', '102', ['100', '123', '101'], 'Hàng trăm là 1, hàng chục là 0, hàng đơn vị là 2 → 102.'],
    ['Số lớn nhất có 3 chữ số khác nhau là:', '987', ['999', '998', '978'], 'Chọn các chữ số lớn nhất khác nhau: 9, 8, 7 → 987.'],
    ['Tổng của số lớn nhất có 2 chữ số và số bé nhất có 2 chữ số là:', '109', ['100', '99', '110'], '99 + 10 = 109.'],
    ['Hiệu của số lớn nhất có 2 chữ số và số bé nhất có 2 chữ số là:', '89', ['90', '88', '99'], '99 - 10 = 89.'],
    ['Từ 3 chữ số 3, 0, 7 lập được bao nhiêu số có 3 chữ số khác nhau?', '4 số', ['6 số', '3 số', '2 số'], 'Chữ số 0 không đứng đầu nên lập được: 307, 370, 703, 730 (4 số).'],
    ['Trong một phép cộng, nếu giữ nguyên một số hạng và tăng số hạng kia thêm 15 thì tổng thay đổi thế nào?', 'Tăng thêm 15', ['Giảm đi 15', 'Không thay đổi', 'Tăng thêm 30'], 'Số hạng tăng bao nhiêu thì tổng tăng bấy nhiêu.'],
    ['Nếu a × 5 = 35 và b : 2 = 4 thì a + b bằng bao nhiêu?', '15', ['11', '13', '17'], 'a = 35 : 5 = 7; b = 4 × 2 = 8. Vậy a + b = 7 + 8 = 15.'],
    ['Con ngỗng nặng 5 kg, con gà nhẹ hơn con ngỗng 3 kg. Hỏi cả hai con nặng mấy kg?', '7 kg', ['8 kg', '2 kg', '13 kg'], 'Con gà: 5 - 3 = 2 kg. Cả hai con: 5 + 2 = 7 kg.'],
    ['Mỗi chiếc xe đạp có 2 bánh, mỗi chiếc xe ba bánh có 3 bánh. Hỏi 4 xe đạp và 1 xe ba bánh có tất cả mấy bánh?', '11 bánh', ['10 bánh', '12 bánh', '9 bánh'], '2 × 4 + 3 = 8 + 3 = 11 bánh.'],
    ['Bình có 24 nhãn vở, Bình cho Minh 4 nhãn vở thì số nhãn vở của hai bạn bằng nhau. Lúc đầu Minh có mấy nhãn vở?', '16 nhãn vở', ['20 nhãn vở', '18 nhãn vở', '14 nhãn vở'], 'Sau khi cho, Bình còn 24 - 4 = 20. Lúc đầu Minh có 20 - 4 = 16.'],
    ['Số tròn chục lớn nhất nhỏ hơn 85 là:', '80', ['90', '70', '84'], 'Số tròn chục nhỏ hơn 85 và lớn nhất là 80.'],
    ['Tìm số tiếp theo của dãy: 100, 95, 90, 85, ...', '80', ['75', '82', '70'], 'Mỗi số giảm đi 5 đơn vị: 85 - 5 = 80.'],
    ['1 cân (1 kg) bông và 1 kg sắt, cái nào nặng hơn?', 'Nặng bằng nhau', ['1 kg sắt nặng hơn', '1 kg bông nặng hơn', 'Không so sánh được'], 'Cả hai đều có khối lượng là 1 kg nên nặng bằng nhau!'],
    ['Bác thợ mộc cưa một khúc gỗ dài thành 4 đoạn bằng nhau. Bác phải cưa mấy lần?', '3 lần', ['4 lần', '5 lần', '2 lần'], 'Để chia thành 4 đoạn cần thực hiện 3 nhát cưa.'],
    ['Tìm số ở giữa trong dãy 5 số tự nhiên liên tiếp bắt đầu từ 48:', '50', ['49', '51', '52'], '5 số là: 48, 49, 50, 51, 52. Số ở giữa là 50.'],
    ['Số có hai chữ số mà chữ số hàng chục gấp đôi chữ số hàng đơn vị là:', '42', ['24', '36', '15'], 'Trong 42, hàng chục là 4 gấp đôi hàng đơn vị là 2.'],
  ];
  logicG2.forEach(([prompt, ans, dist, exp], idx) => {
    push({
      subject: 'toan',
      grade: 2,
      topic: 'Tư duy logic lớp 2',
      lesson: 'Suy luận & giải đố',
      difficulty: idx < 10 ? 'thong_hieu' : 'van_dung',
      question_type: 'math_logic',
      prompt,
      options: { choices: rotateChoices(ans, dist, idx) },
      correct_answer: ans,
      explanation: exp,
      points: 10,
      status: 'approved',
      source: 'seed',
    });
  });

  return list;
}

export function buildAllSeedQuestions(): SeedQuestionRecord[] {
  return [
    ...buildVietnameseGrade1(),
    ...buildVietnameseGrade2(),
    ...buildMathGrade1(),
    ...buildMathGrade2(),
  ];
}
