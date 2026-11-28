import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type { Difficulty, Grade, QuestionType, Subject } from '../src/types';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY chưa được cấu hình trong Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface GeneratedQuestionDraft {
  subject: Subject;
  grade: Grade;
  topic: string;
  lesson: string;
  difficulty: Difficulty;
  question_type: QuestionType;
  prompt: string;
  passage?: string;
  options: {
    choices?: string[];
    words?: string[];
    numbers?: number[];
    orderDirection?: 'asc' | 'desc';
    leftExpr?: string;
    rightExpr?: string;
    pairs?: Array<{ id: string; left: string; right: string }>;
  };
  correct_answer: string | string[] | number[] | Record<string, string>;
  explanation: string;
}

export async function generateQuestionsWithAI(params: {
  subject: Subject;
  grade: Grade;
  topic: string;
  questionType: QuestionType;
  difficulty: Difficulty;
  count: number;
  curriculumNotes?: string;
}): Promise<GeneratedQuestionDraft[]> {
  const ai = getGeminiClient();
  const subjectLabel = params.subject === 'tieng_viet' ? 'Tiếng Việt' : 'Toán học';
  const diffLabel =
    params.difficulty === 'nhan_biet'
      ? 'Nhận biết (dễ)'
      : params.difficulty === 'thong_hieu'
        ? 'Thông hiểu (trung bình)'
        : 'Vận dụng (nâng cao phù hợp tiểu học)';

  const typeInstructions: Record<string, string> = {
    mcq: 'Trắc nghiệm 4 lựa chọn A, B, C, D trong options.choices (4 chuỗi). correct_answer là chuỗi khớp chính xác 1 lựa chọn.',
    fill_phonics:
      'Điền chữ cái, âm hoặc vần còn thiếu (có dấu ___ trong prompt). options.choices có 4 gợi ý âm/vần. correct_answer là âm/vần đúng.',
    fill_word:
      'Điền từ thích hợp vào chỗ trống ___ trong câu. options.choices có 4 từ gợi ý. correct_answer là từ đúng.',
    odd_one_out:
      'Tìm từ khác nhóm. options.choices có 4 từ (3 từ cùng nhóm, 1 từ khác nhóm). correct_answer là từ khác nhóm.',
    order_words:
      'Sắp xếp các từ thành câu hoàn chỉnh. options.words là mảng các từ đã xáo trộn. correct_answer là mảng các từ theo đúng thứ tự câu.',
    reading_comp:
      'Đoạn văn ngắn 2-4 câu trong passage, câu hỏi đọc hiểu trong prompt, options.choices gồm 4 đáp án, correct_answer là đáp án đúng.',
    match_pairs:
      'Nối 3 cặp câu hỏi - câu trả lời (hoặc vế câu) trong options.pairs ([{id:"p1",left:"...",right:"..."}]). correct_answer là object {p1: right1, ...}.',
    match_image:
      'Câu hỏi mô tả sự vật quen thuộc, options.choices có 4 tiếng/từ, correct_answer là tiếng/từ đúng.',
    math_mcq:
      'Trắc nghiệm Toán 4 lựa chọn trong options.choices. correct_answer là chuỗi đáp án đúng.',
    math_calc_input:
      'Phép tính điền kết quả số nguyên (không dùng choices, chỉ cần correct_answer là chuỗi số, ví dụ "15").',
    math_missing_num:
      'Điền số còn thiếu vào chỗ ___ trong phép tính hoặc dãy số. correct_answer là chuỗi số đúng.',
    math_compare:
      'So sánh hai biểu thức/số. Đặt leftExpr và rightExpr trong options (ví dụ leftExpr: "12 + 5", rightExpr: "18"). options.choices là [">", "<", "="]. correct_answer là ">", "<", hoặc "=".',
    math_match:
      'Nối 3 cặp phép tính với kết quả trong options.pairs ([{id:"p1",left:"4 + 5",right:"9"},...]). correct_answer là object {p1:"9",...}.',
    math_order:
      'Sắp xếp 4 số trong options.numbers theo thứ tự orderDirection ("asc" hoặc "desc"). correct_answer là mảng số đúng thứ tự.',
    math_visual:
      'Câu hỏi toán quan sát/hình học cơ bản (hình vuông, tròn, tam giác, chữ nhật, đếm vật). options.choices gồm 4 lựa chọn, correct_answer là đáp án đúng.',
    math_word_problem:
      'Bài toán có lời văn ngắn gọn, gần gũi với học sinh lớp 1/2. options.choices gồm 4 đáp án có đơn vị, correct_answer là đáp án đúng.',
    math_logic:
      'Bài toán tìm quy luật dãy số hoặc tư duy logic nhẹ nhàng. options.choices gồm 4 đáp án, correct_answer là đáp án đúng.',
  };

  const systemInstruction = `Bạn là chuyên gia giáo dục tiểu học Việt Nam (Chương trình GDPT 2018).
Nhiệm vụ: Soạn câu hỏi luyện tập chất lượng cao, chính xác tuyệt đối, ngôn ngữ trong sáng, gần gũi cho học sinh Lớp ${params.grade} môn ${subjectLabel}.
Quy tắc bắt buộc:
1. Chỉ sử dụng kiến thức nằm trong phạm vi chương trình Lớp ${params.grade}:
   - Lớp 1 Toán: số đến 100, cộng trừ không nhớ, so sánh số, hình vuông/tròn/tam giác/chữ nhật, đo độ dài cm, xem giờ đúng, giải toán lời văn 1 phép tính. Không đưa phép nhân/chia hoặc số > 100.
   - Lớp 2 Toán: số đến 1000, cộng trừ có nhớ trong phạm vi 100/1000, bảng nhân chia 2 và 5 (và 3, 4 cơ bản), tìm thành phần chưa biết, đơn vị dm/m/km/kg/lít, xem giờ/ngày/tháng, giải toán có lời văn.
   - Lớp 1 Tiếng Việt: âm, vần, ghép tiếng, chính tả (c/k, g/gh, ng/ngh, r/d/gi, ch/tr, s/x), dấu thanh, từ chỉ sự vật/hoạt động, sắp xếp câu đơn giản, đọc hiểu ngắn.
   - Lớp 2 Tiếng Việt: mở rộng vốn từ gia đình/trường học/thiên nhiên, từ chỉ sự vật/hoạt động/đặc điểm, từ đồng nghĩa/trái nghĩa đơn giản, dấu chấm/phẩy/hỏi/chấm than, mẫu câu Ai là gì/Ai làm gì/Ai thế nào, đọc hiểu đoạn văn.
2. Không sao chép hay tự nhận là đề của Trạng nguyên Tiếng Việt hoặc bất kỳ cuộc thi thương mại nào.
3. Mỗi câu hỏi phải có lời giải thích ngắn gọn, ấm áp, dễ hiểu cho học sinh 6-7 tuổi.
4. Dạng câu hỏi yêu cầu: ${params.questionType} — ${typeInstructions[params.questionType] || typeInstructions.mcq}`;

  const userPrompt = `Hãy tạo ${params.count} câu hỏi khác nhau về chủ đề "${params.topic}" cho môn ${subjectLabel} Lớp ${params.grade}, mức độ ${diffLabel}, dạng câu hỏi "${params.questionType}".
${params.curriculumNotes ? `Tài liệu/Ghi chú của giáo viên: ${params.curriculumNotes}` : ''}
Trả về JSON array hợp lệ theo schema.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: userPrompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            lesson: { type: Type.STRING },
            prompt: { type: Type.STRING },
            passage: { type: Type.STRING },
            choices: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            words: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            numbers: {
              type: Type.ARRAY,
              items: { type: Type.INTEGER },
            },
            orderDirection: { type: Type.STRING },
            leftExpr: { type: Type.STRING },
            rightExpr: { type: Type.STRING },
            pairs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  left: { type: Type.STRING },
                  right: { type: Type.STRING },
                },
                required: ['id', 'left', 'right'],
              },
            },
            correctAnswerText: {
              type: Type.STRING,
              description:
                'Đáp án đúng dạng chuỗi. Nếu đáp án là mảng (order_words/math_order) thì phân tách bằng dấu | (ví dụ: "Bé|đi|học"). Nếu là match_pairs thì dạng JSON string {"p1":"..."}.',
            },
            explanation: { type: Type.STRING },
          },
          required: ['topic', 'lesson', 'prompt', 'correctAnswerText', 'explanation'],
        },
      },
    },
  });

  const rawText = (response.text ?? '[]').trim();
  const parsed = JSON.parse(rawText) as Array<{
    topic: string;
    lesson: string;
    prompt: string;
    passage?: string;
    choices?: string[];
    words?: string[];
    numbers?: number[];
    orderDirection?: string;
    leftExpr?: string;
    rightExpr?: string;
    pairs?: Array<{ id: string; left: string; right: string }>;
    correctAnswerText: string;
    explanation: string;
  }>;

  return parsed.map((item) => {
    let correct_answer: GeneratedQuestionDraft['correct_answer'] = item.correctAnswerText;
    if (params.questionType === 'order_words') {
      correct_answer = item.correctAnswerText.includes('|')
        ? item.correctAnswerText.split('|').map((s) => s.trim())
        : item.correctAnswerText.split(' ').map((s) => s.trim());
    } else if (params.questionType === 'math_order') {
      correct_answer = item.correctAnswerText
        .split(/[|,]/)
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n));
    } else if (params.questionType === 'match_pairs' || params.questionType === 'math_match') {
      try {
        correct_answer = JSON.parse(item.correctAnswerText);
      } catch {
        const map: Record<string, string> = {};
        (item.pairs ?? []).forEach((p) => {
          map[p.id] = p.right;
        });
        correct_answer = map;
      }
    }

    return {
      subject: params.subject,
      grade: params.grade,
      topic: item.topic || params.topic,
      lesson: item.lesson || params.topic,
      difficulty: params.difficulty,
      question_type: params.questionType,
      prompt: item.prompt,
      passage: item.passage || undefined,
      options: {
        choices: item.choices,
        words: item.words,
        numbers: item.numbers,
        orderDirection:
          item.orderDirection === 'desc' ? 'desc' : item.orderDirection === 'asc' ? 'asc' : undefined,
        leftExpr: item.leftExpr,
        rightExpr: item.rightExpr,
        pairs: item.pairs,
      },
      correct_answer,
      explanation: item.explanation,
    };
  });
}

export async function analyzeStudentLearningWithAI(input: {
  studentName: string;
  grade: Grade;
  totalAttempts: number;
  avgScore: number;
  weakTopics: Array<{ topic: string; subject: string; accuracy: number; count: number }>;
  strongTopics: Array<{ topic: string; subject: string; accuracy: number; count: number }>;
}): Promise<{
  summary: string;
  encouragement: string;
  recommendations: Array<{ subject: string; topic: string; reason: string; suggestedMode: string }>;
}> {
  const ai = getGeminiClient();

  const prompt = `Phân tích kết quả học tập của học sinh tiểu học:
- Họ tên: ${input.studentName} (Lớp ${input.grade})
- Số lượt luyện tập/thi: ${input.totalAttempts}
- Điểm trung bình (thang 100): ${input.avgScore.toFixed(1)}
- Các chủ đề cần củng cố: ${JSON.stringify(input.weakTopics)}
- Các chủ đề làm tốt: ${JSON.stringify(input.strongTopics)}

Hãy đưa ra nhận xét ấm áp, cụ thể cho giáo viên và phụ huynh, lời động viên cho bé, và 3 gợi ý bài luyện tập tiếp theo phù hợp chương trình Lớp ${input.grade}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          encouragement: { type: Type.STRING },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                subject: { type: Type.STRING },
                topic: { type: Type.STRING },
                reason: { type: Type.STRING },
                suggestedMode: { type: Type.STRING },
              },
              required: ['subject', 'topic', 'reason', 'suggestedMode'],
            },
          },
        },
        required: ['summary', 'encouragement', 'recommendations'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text);
}
