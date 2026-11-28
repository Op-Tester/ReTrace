import { Schema } from 'firebase/ai';
import { MISTAKE_CATEGORIES } from '../data/sampleTests';
import { collapseWhitespace, normalizeChapterLabel } from '../utils/chapterUtils';
import {
  MAX_PRACTICE_QUESTION_COUNT,
  MIN_PRACTICE_QUESTION_COUNT,
  normalizeQuestionFormat,
  PRACTICE_DIFFICULTIES,
  PRACTICE_QUESTION_FORMATS,
  validatePracticeQuestionCount,
} from '../utils/practiceAnalytics';
import { GEMINI_MODEL_NAME, generateStructuredJson } from './ai';

const QUESTION_ITEM_SCHEMA = Schema.object({
  properties: {
    id: Schema.string({
      description: 'Unique short question identifier within the session, e.g., Q1, Q2.',
    }),
    subject: Schema.string({
      description: 'Exact CBSE subject name.',
    }),
    chapter: Schema.string({
      description: 'Exact chapter name from the selected chapters list.',
    }),
    format: Schema.enumString({
      enum: PRACTICE_QUESTION_FORMATS,
      description: 'Question format.',
    }),
    difficulty: Schema.enumString({
      enum: PRACTICE_DIFFICULTIES,
      description: 'Difficulty tier: Foundational, Standard, or Challenge.',
    }),
    questionText: Schema.string({
      description: 'Complete, unambiguous CBSE-style question prompt.',
    }),
    caseContext: Schema.string({
      description:
        'Passage, data table, or scenario for Case-Based questions; empty string "" for non-Case-Based questions.',
    }),
    maxMarks: Schema.number({
      description: 'Maximum marks for this question (1 for MCQ; 2 to 5 for other formats).',
    }),
    options: Schema.array({
      description: 'Exactly 4 options (A, B, C, D) for MCQ; empty array [] for non-MCQ.',
      items: Schema.object({
        properties: {
          id: Schema.enumString({ enum: ['A', 'B', 'C', 'D'] }),
          text: Schema.string({ description: 'Option text without repeating A/B/C/D prefix.' }),
        },
      }),
    }),
    correctAnswer: Schema.string({
      description:
        'For MCQ: exact option letter A, B, C, or D. For Numerical: concise final numeric value with unit if needed. For subjective formats: concise complete model answer.',
    }),
    numericAnswerValue: Schema.string({
      description:
        'For Numerical questions: pure numeric value string (e.g., "4.5" or "-2.4e-3"). Empty string "" for non-Numerical.',
    }),
    numericUnit: Schema.string({
      description:
        'For Numerical questions: unit string if applicable (e.g., "cm", "V", "m/s"), or "".',
    }),
    solutionSteps: Schema.array({
      description: 'Ordered step-by-step worked solution or derivation points.',
      items: Schema.string(),
    }),
    explanation: Schema.string({
      description:
        'Clear post-submission explanation highlighting the core concept and common mistake trap.',
    }),
    markingRubric: Schema.array({
      description:
        'Step-wise marking breakdown whose marks sum to maxMarks.',
      items: Schema.object({
        properties: {
          criterion: Schema.string({ description: 'What earns these marks.' }),
          marks: Schema.number({ description: 'Marks for this criterion.' }),
        },
      }),
    }),
    learningObjective: Schema.string({
      description: 'Specific CBSE learning objective tested by this question.',
    }),
    targetMistakeFocus: Schema.string({
      description:
        'Targeted habit or mistake category addressed (e.g., Formula / Sign Slip, Conceptual Gap).',
    }),
  },
});

const QUESTION_GENERATION_SCHEMA = Schema.object({
  title: 'retrace_smart_practice_questions',
  properties: {
    questions: Schema.array({
      description: 'Array of generated CBSE practice questions.',
      items: QUESTION_ITEM_SCHEMA,
    }),
  },
});

const QUALITY_REVIEW_SCHEMA = Schema.object({
  title: 'retrace_smart_practice_quality_review',
  properties: {
    overallApproved: Schema.boolean({
      description:
        'True if every question is clear, syllabus-aligned for the requested CBSE class/subject/chapters, and internally consistent.',
    }),
    summaryNote: Schema.string({
      description:
        'Brief summary of internal review checks performed (do not claim external syllabus verification).',
    }),
    questionChecks: Schema.array({
      items: Schema.object({
        properties: {
          id: Schema.string({ description: 'Question ID matching input.' }),
          isValid: Schema.boolean({
            description: 'True if question, answer key, solution, and rubric are valid and consistent.',
          }),
          issueReason: Schema.string({
            description: 'Description of flaw if invalid or corrected; "" if clean.',
          }),
          needsReplacement: Schema.boolean({
            description: 'True only if question is fundamentally broken or off-syllabus and cannot be repaired.',
          }),
          correctedAnswer: Schema.string({
            description: 'Corrected answer if a minor answer-key discrepancy was caught, else "".',
          }),
          correctedExplanation: Schema.string({
            description: 'Improved explanation if needed, else "".',
          }),
        },
      }),
    }),
  },
});

const ANSWER_EVALUATION_SCHEMA = Schema.object({
  title: 'retrace_answer_evaluation',
  properties: {
    marksAwarded: Schema.number({
      description:
        'Marks awarded from 0 up to maxMarks in 0.5 increments based strictly on the marking rubric.',
    }),
    outcome: Schema.enumString({
      enum: ['correct', 'partial', 'incorrect'],
      description: 'Overall outcome.',
    }),
    feedback: Schema.string({
      description: 'Direct, constructive explanation of why these marks were awarded.',
    }),
    whatWasRight: Schema.string({
      description: 'Specific valid concepts/steps the student got right, or "None yet".',
    }),
    whatNeedsCorrection: Schema.string({
      description: 'Specific missing steps, sign slips, or misconceptions to fix.',
    }),
    identifiedMistakeCategory: Schema.enumString({
      enum: ['None', ...MISTAKE_CATEGORIES],
      description:
        'Most accurate mistake category if marks were lost, or "None" when full marks are earned.',
    }),
  },
});

export function validateGeneratedPracticeQuestions(
  rawQuestions,
  { expectedCount, subject, selectedChapters, allowedFormats }
) {
  if (!Array.isArray(rawQuestions)) {
    return { valid: false, error: 'Model response did not contain a questions array.' };
  }

  if (rawQuestions.length !== expectedCount) {
    return {
      valid: false,
      error: `Expected ${expectedCount} questions, received ${rawQuestions.length}.`,
    };
  }

  const normalizedChapterKeys = new Set(
    selectedChapters.map((c) => collapseWhitespace(c).toLowerCase())
  );
  const seenPrompts = new Set();
  const seenIds = new Set();
  const normalizedList = [];

  for (let i = 0; i < rawQuestions.length; i += 1) {
    const raw = rawQuestions[i];
    if (!raw || typeof raw !== 'object') {
      return { valid: false, error: `Question #${i + 1} is not an object.` };
    }

    const qNum = i + 1;
    let id = collapseWhitespace(raw.id) || `q-${qNum}`;
    if (seenIds.has(id.toLowerCase())) {
      id = `q-${qNum}-${i + 1}`;
    }
    seenIds.add(id.toLowerCase());

    const qText = String(raw.questionText || '').trim();
    if (qText.length < 12) {
      return { valid: false, error: `Question #${qNum} has an incomplete prompt.` };
    }

    const promptFingerprint = collapseWhitespace(qText).toLowerCase();
    if (seenPrompts.has(promptFingerprint)) {
      return {
        valid: false,
        error: `Question #${qNum} duplicates an earlier question in the same session.`,
      };
    }
    seenPrompts.add(promptFingerprint);

    const normalizedChapter = normalizeChapterLabel(
      raw.chapter || selectedChapters[0],
      selectedChapters
    );
    if (!normalizedChapterKeys.has(normalizedChapter.toLowerCase())) {
      return {
        valid: false,
        error: `Question #${qNum} referenced chapter "${raw.chapter}", which is outside the selected chapters.`,
      };
    }

    const format = normalizeQuestionFormat(raw.format);
    if (!allowedFormats.includes(format)) {
      return {
        valid: false,
        error: `Question #${qNum} used unsupported format "${format}" for ${subject}.`,
      };
    }

    const difficulty = PRACTICE_DIFFICULTIES.includes(raw.difficulty)
      ? raw.difficulty
      : 'Standard';

    const maxMarks = Number(raw.maxMarks);
    if (!Number.isFinite(maxMarks) || maxMarks <= 0 || maxMarks > 10) {
      return {
        valid: false,
        error: `Question #${qNum} has invalid maxMarks (${String(raw.maxMarks)}).`,
      };
    }
    const roundedMaxMarks = Math.round(maxMarks * 2) / 2;

    const caseContext = String(raw.caseContext || '').trim();
    if (format === 'Case-Based' && caseContext.length < 20 && qText.length < 120) {
      return {
        valid: false,
        error: `Case-Based Question #${qNum} is missing its case passage or scenario context.`,
      };
    }

    let options = [];
    let correctAnswer = String(raw.correctAnswer || '').trim();

    if (format === 'MCQ') {
      if (!Array.isArray(raw.options) || raw.options.length !== 4) {
        return {
          valid: false,
          error: `MCQ Question #${qNum} must provide exactly 4 options (A, B, C, D).`,
        };
      }
      const optionTexts = new Set();
      options = raw.options.map((opt, optIdx) => {
        const expectedLetter = ['A', 'B', 'C', 'D'][optIdx];
        const optId = ['A', 'B', 'C', 'D'].includes(String(opt?.id || '').toUpperCase())
          ? String(opt.id).toUpperCase()
          : expectedLetter;
        const optText = collapseWhitespace(opt?.text || '')
          .replace(/^[A-D][).:\-]\s+/i, '');
        return { id: optId, text: optText };
      });

      const letters = new Set(options.map((o) => o.id));
      if (letters.size !== 4) {
        return {
          valid: false,
          error: `MCQ Question #${qNum} options do not have distinct A, B, C, D identifiers.`,
        };
      }
      for (const opt of options) {
        if (!opt.text) {
          return {
            valid: false,
            error: `MCQ Question #${qNum} has an empty option (${opt.id}).`,
          };
        }
        if (optionTexts.has(opt.text.toLowerCase())) {
          return {
            valid: false,
            error: `MCQ Question #${qNum} contains duplicate option text.`,
          };
        }
        optionTexts.add(opt.text.toLowerCase());
      }

      const letterMatch = correctAnswer.toUpperCase().match(/^([A-D])(?:\b|[).:])?/);
      if (letterMatch && letters.has(letterMatch[1])) {
        correctAnswer = letterMatch[1];
      } else {
        const matchedOption = options.find(
          (o) => o.text.toLowerCase() === correctAnswer.toLowerCase()
        );
        if (matchedOption) {
          correctAnswer = matchedOption.id;
        } else {
          return {
            valid: false,
            error: `MCQ Question #${qNum} correctAnswer ("${correctAnswer}") does not match options A–D.`,
          };
        }
      }
    } else if (!correctAnswer) {
      return {
        valid: false,
        error: `Question #${qNum} is missing its correct answer.`,
      };
    }

    const solutionSteps = Array.isArray(raw.solutionSteps)
      ? raw.solutionSteps.map((s) => String(s || '').trim()).filter(Boolean)
      : [];
    if (solutionSteps.length === 0) {
      return {
        valid: false,
        error: `Question #${qNum} is missing step-by-step solution details.`,
      };
    }

    const explanation = String(raw.explanation || '').trim();
    if (explanation.length < 10) {
      return {
        valid: false,
        error: `Question #${qNum} is missing an explanation.`,
      };
    }

    const learningObjective = collapseWhitespace(raw.learningObjective || '');
    if (!learningObjective) {
      return {
        valid: false,
        error: `Question #${qNum} is missing a learning objective.`,
      };
    }

    let markingRubric = Array.isArray(raw.markingRubric)
      ? raw.markingRubric
          .map((item) => ({
            criterion: collapseWhitespace(item?.criterion || ''),
            marks: Math.round(Number(item?.marks || 0) * 2) / 2,
          }))
          .filter((item) => item.criterion && Number.isFinite(item.marks) && item.marks > 0)
      : [];

    if (format !== 'MCQ') {
      if (markingRubric.length === 0) {
        return {
          valid: false,
          error: `Question #${qNum} (${format}) must include a marking rubric.`,
        };
      }
      const rubricTotal = markingRubric.reduce((s, r) => s + r.marks, 0);
      if (Math.abs(rubricTotal - roundedMaxMarks) > 0.51) {
        return {
          valid: false,
          error: `Question #${qNum} rubric marks (${rubricTotal}) do not align with maxMarks (${roundedMaxMarks}).`,
        };
      }
    } else if (markingRubric.length === 0) {
      markingRubric = [
        {
          criterion: `Correct option (${correctAnswer}) selected`,
          marks: roundedMaxMarks,
        },
      ];
    }

    normalizedList.push({
      id: `q-${qNum}`,
      subject: collapseWhitespace(subject),
      chapter: normalizedChapter,
      format,
      difficulty,
      questionText: qText,
      caseContext: format === 'Case-Based' ? caseContext : '',
      maxMarks: roundedMaxMarks,
      options,
      correctAnswer,
      numericAnswerValue:
        format === 'Numerical' ? String(raw.numericAnswerValue || '').trim() : '',
      numericUnit: format === 'Numerical' ? String(raw.numericUnit || '').trim() : '',
      solutionSteps,
      explanation,
      markingRubric,
      learningObjective,
      targetMistakeFocus:
        collapseWhitespace(raw.targetMistakeFocus || '') || 'Core Concept',
    });
  }

  return { valid: true, questions: normalizedList };
}

function buildGenerationPrompt({
  classLevel,
  stream,
  board,
  subject,
  chapters,
  questionCount,
  selectedFormats,
  recommendationContext,
  practiceMode,
  regenerationReason = '',
}) {
  const streamText = Number(classLevel) === 10 ? 'Secondary (General)' : stream || 'General';
  const formatInstruction =
    selectedFormats.length === 1
      ? `Generate all ${questionCount} questions in the "${selectedFormats[0]}" format.`
      : `Distribute the ${questionCount} questions across these formats: ${selectedFormats.join(
          ', '
        )}. Include a realistic CBSE exam mix suitable for ${subject}.`;

  const evidenceLines =
    practiceMode !== 'general' && recommendationContext?.length > 0
      ? [
          'PERSONALIZATION EVIDENCE FROM STUDENT TEST RECORDS:',
          ...recommendationContext.map((item) => {
            const notesPart =
              item.recentNotes?.length > 0
                ? ` | Recent student notes: ${item.recentNotes.map((n) => n.note).join('; ')}`
                : '';
            return `- Chapter "${item.chapter}": ${item.reason}${notesPart}`;
          }),
          'Design questions that directly confront these recorded mistake habits (for example sign conventions, condition traps, misreads, or multi-step concepts) without referencing fake prior scores.',
        ]
      : [
          'PRACTICE MODE: General CBSE practice (student has no prior mistake history for these chapters yet). Cover core syllabus concepts cleanly across Foundational and Standard difficulty.',
        ];

  const repairLines = regenerationReason
    ? [
        '',
        'IMPORTANT — PREVIOUS GENERATION FAILED VALIDATION:',
        `Fix this exact issue in your new response: ${regenerationReason}`,
      ]
    : [];

  return [
    `Generate exactly ${questionCount} distinct, high-quality ${board || 'CBSE'} Class ${classLevel} (${streamText}) practice questions for Subject: "${subject}".`,
    `Allowed chapters (assign every question to one of these exact chapter strings): ${chapters
      .map((c) => `"${c}"`)
      .join(', ')}.`,
    formatInstruction,
    '',
    ...evidenceLines,
    '',
    'STRICT CBSE QUALITY & CONSISTENCY RULES:',
    '1. Stay strictly within the CBSE Class ' + classLevel + ' syllabus for ' + subject + '.',
    '2. Respect subject-specific notation, IUPAC/SI units, NCERT/CBSE conventions, and terminology.',
    '3. Do NOT repeat the same question or test the exact same trivial variation twice in this set.',
    '4. For MCQ: provide 4 distinct, plausible options (A, B, C, D) with exactly ONE unambiguously correct option, and set correctAnswer to "A", "B", "C", or "D".',
    '5. For Numerical: provide internally consistent numerical values, clear units, pure numericAnswerValue, numericUnit, and worked calculation steps matching correctAnswer.',
    '6. For Case-Based: write a realistic 3–5 sentence CBSE case/data passage in caseContext and tie the question directly to it.',
    '7. For Short Answer (2–3 marks) and Long Answer/Derivation (4–5 marks): include a clear markingRubric array whose criterion marks sum exactly to maxMarks.',
    '8. Never mention external answer verification sources unless directly part of the problem.',
    questionCount >= 12
      ? `9. Because this set has ${questionCount} questions, keep solutionSteps, explanations, and caseContext crisp and concise while preserving complete accuracy.`
      : '',
    ...repairLines,
  ]
    .filter(Boolean)
    .join('\n');
}

async function runQualityReview({
  classLevel,
  stream,
  board,
  subject,
  chapters,
  questions,
}) {
  const compactPayload = questions.map((q) => ({
    id: q.id,
    chapter: q.chapter,
    format: q.format,
    maxMarks: q.maxMarks,
    caseContext: q.caseContext,
    questionText: q.questionText,
    options: q.options,
    correctAnswer: q.correctAnswer,
    solutionSteps: q.solutionSteps,
    explanation: q.explanation,
    markingRubric: q.markingRubric,
  }));

  const prompt = [
    `Perform an internal quality review of these ${board || 'CBSE'} Class ${classLevel} (${
      stream || 'General'
    }) ${subject} practice questions.`,
    `Selected chapters: ${chapters.join(', ')}.`,
    'Verify for EACH question:',
    '1. Question prompt is complete, unambiguous, and mathematically/factually solvable.',
    '2. Content stays within CBSE Class ' + classLevel + ' ' + subject + ' syllabus for the assigned chapter.',
    '3. For MCQ: only one option is strictly correct and correctAnswer matches solutionSteps.',
    '4. For Numerical: numerical calculation in solutionSteps matches correctAnswer with consistent units.',
    '5. For subjective questions: markingRubric sums to maxMarks and aligns with correctAnswer.',
    '6. Do NOT claim external web/official CBSE verification—summarize only internal model consistency checks.',
    '',
    JSON.stringify({ questions: compactPayload }),
  ].join('\n');

  const reviewRes = await generateStructuredJson({
    prompt,
    responseSchema: QUALITY_REVIEW_SCHEMA,
    schemaTitle: 'retrace_smart_practice_quality_review',
    systemInstruction:
      'You are an exacting CBSE academic reviewer. Check internal mathematical, conceptual, and rubric consistency. Never claim external verification.',
    validate: (parsed) => {
      if (!Array.isArray(parsed?.questionChecks)) {
        return 'Quality review did not return questionChecks array.';
      }
      return '';
    },
  });

  return reviewRes;
}

/**
 * Generates, structurally validates (with at most 1 controlled regeneration),
 * and runs an internal AI quality-review pass on Smart Practice questions.
 */
export async function generateValidatedPracticeSet({
  classLevel,
  stream,
  board = 'CBSE',
  subject,
  chapters,
  questionCount,
  selectedFormats,
  recommendationContext = [],
  practiceMode = 'recommended',
}) {
  const countCheck = validatePracticeQuestionCount(questionCount);
  if (!countCheck.valid) {
    return {
      ok: false,
      model: GEMINI_MODEL_NAME,
      category: 'validation',
      code: 'ai/invalid-question-count',
      message: `Question count must be a whole number between ${MIN_PRACTICE_QUESTION_COUNT} and ${MAX_PRACTICE_QUESTION_COUNT}.`,
    };
  }
  const safeQuestionCount = countCheck.value;

  const allowedFormats =
    Array.isArray(selectedFormats) && selectedFormats.length > 0
      ? selectedFormats
      : ['MCQ', 'Numerical', 'Short Answer', 'Long Answer/Derivation', 'Case-Based'];

  const systemInstruction =
    'You are an experienced CBSE board paper setter and academic coach. Output strictly valid JSON matching the requested schema. Every question, answer key, numerical step, and rubric must be internally accurate.';

  const attemptGeneration = async (regenerationReason = '') => {
    const prompt = buildGenerationPrompt({
      classLevel,
      stream,
      board,
      subject,
      chapters,
      questionCount: safeQuestionCount,
      selectedFormats: allowedFormats,
      recommendationContext,
      practiceMode,
      regenerationReason,
    });

    let lastValidationError = '';
    const genRes = await generateStructuredJson({
      prompt,
      responseSchema: QUESTION_GENERATION_SCHEMA,
      systemInstruction,
      schemaTitle: 'retrace_smart_practice_questions',
      validate: (parsed) => {
        const checked = validateGeneratedPracticeQuestions(parsed?.questions, {
          expectedCount: safeQuestionCount,
          subject,
          selectedChapters: chapters,
          allowedFormats,
        });
        if (!checked.valid) {
          lastValidationError = checked.error;
          return checked.error;
        }
        return '';
      },
    });

    if (!genRes.ok) {
      return {
        ok: false,
        retryableStructureFailure: genRes.category === 'invalid-json',
        validationReason: lastValidationError || genRes.message,
        errorResult: genRes,
      };
    }

    const normalized = validateGeneratedPracticeQuestions(genRes.data.questions, {
      expectedCount: safeQuestionCount,
      subject,
      selectedChapters: chapters,
      allowedFormats,
    });

    if (!normalized.valid) {
      return {
        ok: false,
        retryableStructureFailure: true,
        validationReason: normalized.error,
        errorResult: {
          ok: false,
          category: 'invalid-json',
          code: 'ai/validation-failed',
          message: normalized.error,
        },
      };
    }

    return { ok: true, questions: normalized.questions };
  };

  let regenerationUsed = false;
  let genAttempt = await attemptGeneration('');

  // One controlled regeneration on malformed/invalid structured output
  if (!genAttempt.ok && genAttempt.retryableStructureFailure) {
    regenerationUsed = true;
    genAttempt = await attemptGeneration(genAttempt.validationReason);
  }

  if (!genAttempt.ok) {
    return {
      ok: false,
      model: GEMINI_MODEL_NAME,
      category: genAttempt.errorResult?.category || 'invalid-json',
      code: genAttempt.errorResult?.code || 'ai/generation-failed',
      message:
        genAttempt.errorResult?.message ||
        'Could not generate a valid question set after validation. Please try again.',
      technicalDetails: genAttempt.errorResult?.technicalDetails || '',
    };
  }

  let finalQuestions = genAttempt.questions;

  // AI Quality-Review step
  const reviewRes = await runQualityReview({
    classLevel,
    stream,
    board,
    subject,
    chapters,
    questions: finalQuestions,
  });

  if (!reviewRes.ok) {
    // If App Check / quota / network blocked the review step, surface cleanly
    return {
      ok: false,
      model: GEMINI_MODEL_NAME,
      category: reviewRes.category,
      code: reviewRes.code,
      message:
        reviewRes.message ||
        'Quality review could not complete. Please retry generating this session.',
      technicalDetails: reviewRes.technicalDetails || '',
    };
  }

  const checksById = new Map(
    (reviewRes.data.questionChecks || []).map((c) => [String(c.id), c])
  );

  const replacementIssues = [];
  finalQuestions = finalQuestions.map((q) => {
    const check = checksById.get(q.id);
    if (!check) return q;

    if (check.needsReplacement || !check.isValid) {
      // If reviewer supplied a concrete repair without marking needsReplacement, apply cautiously;
      // otherwise mark for controlled regeneration if not already regenerated.
      if (!check.needsReplacement && check.correctedAnswer && q.format !== 'MCQ') {
        return {
          ...q,
          correctAnswer: check.correctedAnswer.trim(),
          explanation: check.correctedExplanation?.trim() || q.explanation,
        };
      }
      replacementIssues.push(`${q.id}: ${check.issueReason || 'failed quality review'}`);
    }
    return q;
  });

  if (replacementIssues.length > 0 && !regenerationUsed) {
    regenerationUsed = true;
    const regenAttempt = await attemptGeneration(
      `Quality review flagged issues: ${replacementIssues.join('; ')}`
    );
    if (!regenAttempt.ok) {
      return {
        ok: false,
        model: GEMINI_MODEL_NAME,
        category: regenAttempt.errorResult?.category || 'invalid-json',
        code: regenAttempt.errorResult?.code || 'ai/quality-review-failed',
        message:
          'Generated questions did not pass internal quality review and regeneration failed. Please try again.',
        technicalDetails: replacementIssues.join('; '),
      };
    }

    finalQuestions = regenAttempt.questions;
    const secondReview = await runQualityReview({
      classLevel,
      stream,
      board,
      subject,
      chapters,
      questions: finalQuestions,
    });
    if (!secondReview.ok) {
      return {
        ok: false,
        model: GEMINI_MODEL_NAME,
        category: secondReview.category,
        code: secondReview.code,
        message: secondReview.message,
        technicalDetails: secondReview.technicalDetails || '',
      };
    }

    const stillBroken = (secondReview.data.questionChecks || []).filter(
      (c) => c.needsReplacement || !c.isValid
    );
    if (stillBroken.length > 0) {
      return {
        ok: false,
        model: GEMINI_MODEL_NAME,
        category: 'quality-review-rejected',
        code: 'ai/quality-review-rejected',
        message:
          'Generated questions could not be verified as unambiguous and accurate. Please try generating again.',
        technicalDetails: stillBroken.map((c) => `${c.id}: ${c.issueReason}`).join('; '),
      };
    }

    return {
      ok: true,
      model: GEMINI_MODEL_NAME,
      questions: finalQuestions,
      qualityReview: {
        reviewed: true,
        passed: true,
        regeneratedOnce: true,
        note:
          secondReview.data.summaryNote ||
          'Internal AI quality review verified question clarity, CBSE alignment, and answer-solution consistency (no external syllabus source consulted).',
      },
    };
  }

  if (replacementIssues.length > 0) {
    return {
      ok: false,
      model: GEMINI_MODEL_NAME,
      category: 'quality-review-rejected',
      code: 'ai/quality-review-rejected',
      message:
        'Generated questions failed internal quality verification. Please retry.',
      technicalDetails: replacementIssues.join('; '),
    };
  }

  return {
    ok: true,
    model: GEMINI_MODEL_NAME,
    questions: finalQuestions,
    qualityReview: {
      reviewed: true,
      passed: true,
      regeneratedOnce: regenerationUsed,
      note:
        reviewRes.data.summaryNote ||
        'Internal AI quality review verified question clarity, CBSE alignment, and answer-solution consistency (no external syllabus source consulted).',
    },
  };
}

/**
 * Evaluates subjective answers (Short Answer, Long Answer/Derivation, Case-Based)
 * or non-trivial/unit-converted Numerical answers against the answer key and marking rubric.
 */
export async function evaluatePracticeAnswerWithGemini({
  classLevel,
  stream,
  board = 'CBSE',
  subject,
  question,
  studentAnswer,
}) {
  const prompt = [
    `Evaluate a ${board || 'CBSE'} Class ${classLevel} (${stream || 'General'}) ${subject} practice response.`,
    `Chapter: ${question.chapter}`,
    `Format: ${question.format}`,
    `Maximum Marks: ${question.maxMarks}`,
    question.caseContext ? `Case Passage: ${question.caseContext}` : '',
    `Question: ${question.questionText}`,
    `Official Answer Key: ${question.correctAnswer}`,
    `Worked Solution Steps: ${question.solutionSteps.join(' | ')}`,
    `Marking Rubric: ${question.markingRubric
      .map((r) => `${r.criterion} (${r.marks}m)`)
      .join('; ')}`,
    '',
    `STUDENT'S SUBMITTED ANSWER:`,
    `"""${studentAnswer}"""`,
    '',
    'STRICT GRADING RULES:',
    '1. Grade strictly against the Official Answer Key and Marking Rubric.',
    '2. Award partial marks (in 0.5 increments, between 0 and ' +
      question.maxMarks +
      ') ONLY when specific rubric steps or valid physical/mathematical/conceptual reasoning are genuinely demonstrated.',
    '3. Do NOT award marks merely because the student repeated words from the question or listed related keywords without correct reasoning or conclusions.',
    '4. For Numerical answers, accept equivalent numerical formats, fractions, scientific notation, reasonable rounding, and properly converted equivalent units.',
    '5. Set identifiedMistakeCategory to "None" if full marks are awarded; otherwise pick the single best category from: ' +
      MISTAKE_CATEGORIES.join(', ') +
      '.',
  ]
    .filter(Boolean)
    .join('\n');

  const res = await generateStructuredJson({
    prompt,
    responseSchema: ANSWER_EVALUATION_SCHEMA,
    schemaTitle: 'retrace_answer_evaluation',
    systemInstruction:
      'You are a strict yet fair CBSE board examiner. Follow the marking rubric precisely and never award marks for keyword matching alone.',
    validate: (parsed) => {
      if (typeof parsed?.marksAwarded !== 'number' || Number.isNaN(parsed.marksAwarded)) {
        return 'Evaluation response missing numeric marksAwarded.';
      }
      if (!parsed?.feedback || typeof parsed.feedback !== 'string') {
        return 'Evaluation response missing feedback text.';
      }
      return '';
    },
  });

  if (!res.ok) {
    return res;
  }

  const rawMarks = Number(res.data.marksAwarded);
  const clamped = Math.max(0, Math.min(question.maxMarks, Math.round(rawMarks * 2) / 2));

  let outcome = 'incorrect';
  if (clamped >= question.maxMarks) {
    outcome = 'correct';
  } else if (clamped > 0) {
    outcome = 'partial';
  }

  const rawCat = res.data.identifiedMistakeCategory;
  const identifiedMistakeCategory =
    outcome === 'correct'
      ? 'None'
      : MISTAKE_CATEGORIES.includes(rawCat)
        ? rawCat
        : 'Conceptual Gap';

  return {
    ok: true,
    marksAwarded: clamped,
    maxMarks: question.maxMarks,
    isCorrect: outcome === 'correct',
    outcome,
    feedback: String(res.data.feedback).trim(),
    whatWasRight: String(res.data.whatWasRight || '').trim() || 'None identified.',
    whatNeedsCorrection:
      String(res.data.whatNeedsCorrection || '').trim() ||
      (outcome === 'correct' ? 'No corrections needed.' : 'Review the worked solution below.'),
    identifiedMistakeCategory,
    evaluationMethod: 'gemini-rubric',
  };
}
