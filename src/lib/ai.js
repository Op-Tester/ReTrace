import {
  AIError,
  AIErrorCode,
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  Schema,
} from 'firebase/ai';
import {
  getFirebasePublicMeta,
  getFirebaseServices,
  isFirebaseConfigured,
  verifyAppCheckToken,
} from './firebase';

export const GEMINI_MODEL_NAME = 'gemini-4-hydrogen';
export const GEMINI_BACKEND_NAME = 'GoogleAIBackend (Gemini Developer API)';

let aiClientInstance = null;
const modelCache = new Map();

function sanitizeErrorDetails(rawMessage) {
  if (!rawMessage) return '';
  return String(rawMessage)
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[redacted-key]')
    .replace(/Bearer\s+[0-9A-Za-z._-]+/gi, 'Bearer [redacted]')
    .slice(0, 320);
}

export function classifyAIError(error) {
  const code = String(error?.code || '');
  const rawMessage = String(error?.message || '');
  const lower = rawMessage.toLowerCase();
  const status = error?.customErrorData?.status || error?.status || null;
  const technicalDetails = sanitizeErrorDetails(
    [code && `code=${code}`, status && `status=${status}`, rawMessage]
      .filter(Boolean)
      .join(' | ')
  );

  // 1. Firebase or Firebase AI Logic not configured / API not enabled
  if (
    !isFirebaseConfigured() ||
    code === AIErrorCode.NO_API_KEY ||
    code === AIErrorCode.NO_APP_ID ||
    code === AIErrorCode.NO_PROJECT_ID ||
    code === AIErrorCode.API_NOT_ENABLED ||
    lower.includes('firebase configuration is missing') ||
    lower.includes('firebase ai') && lower.includes('not been enabled') ||
    lower.includes('firebasevertexai') && lower.includes('disabled')
  ) {
    return {
      category: 'not-configured',
      code: code || 'ai/not-configured',
      message:
        'Firebase AI Logic is not enabled or configured for this project. Confirm Gemini Developer API is enabled in Firebase AI Logic settings.',
      technicalDetails,
    };
  }

  // 2. App Check token failures (before or during request)
  if (
    code.startsWith('appCheck/') ||
    code.includes('app-check') ||
    lower.includes('app check') ||
    lower.includes('appcheck') ||
    lower.includes('recaptcha')
  ) {
    return {
      category: 'app-check',
      code: code || 'appCheck/token-error',
      message:
        'App Check verification failed with reCAPTCHA Enterprise. Ensure this preview domain is authorized in Google Cloud reCAPTCHA Enterprise and Firebase App Check.',
      technicalDetails,
    };
  }

  // 3. Quota exhaustion or rate limiting (429 / RESOURCE_EXHAUSTED)
  if (
    status === 429 ||
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted') ||
    lower.includes('too many requests')
  ) {
    return {
      category: 'quota-rate-limit',
      code: code || 'ai/quota-exceeded',
      message:
        'Gemini API quota or rate limit was reached for this project. Wait briefly before retrying to stay within free-tier limits.',
      technicalDetails,
    };
  }

  // 4. Unsupported or unavailable model (404 / NO_MODEL / model not found)
  if (
    code === AIErrorCode.NO_MODEL ||
    status === 404 ||
    lower.includes('404') ||
    lower.includes('not found') ||
    lower.includes('unsupported model') ||
    (lower.includes('model') && lower.includes('not supported'))
  ) {
    return {
      category: 'unsupported-model',
      code: code || 'ai/unsupported-model',
      message: `The configured model (${GEMINI_MODEL_NAME}) was rejected or is unavailable on the Gemini Developer API backend.`,
      technicalDetails,
    };
  }

  // 5. Permission or authentication errors (401 / 403 / API key restrictions)
  if (
    status === 401 ||
    status === 403 ||
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('permission') ||
    lower.includes('unauthorized') ||
    lower.includes('forbidden') ||
    lower.includes('api key not valid') ||
    lower.includes('referer')
  ) {
    return {
      category: 'permission-or-auth',
      code: code || 'ai/permission-denied',
      message:
        'Request rejected due to API permissions, App Check enforcement, or HTTP referrer/domain restrictions.',
      technicalDetails,
    };
  }

  // 6. Network / connectivity problems
  if (
    code === AIErrorCode.FETCH_ERROR ||
    lower.includes('network') ||
    lower.includes('failed to fetch') ||
    lower.includes('err_internet_disconnected') ||
    lower.includes('offline') ||
    lower.includes('timeout')
  ) {
    return {
      category: 'network',
      code: code || 'ai/network-error',
      message:
        'Network error while reaching Firebase AI Logic. Check your connection and try again.',
      technicalDetails,
    };
  }

  // 7. Invalid structured JSON response / parsing failure
  if (
    code === AIErrorCode.PARSE_FAILED ||
    code === 'ai/invalid-json' ||
    code === 'ai/empty-response' ||
    lower.includes('json')
  ) {
    return {
      category: 'invalid-json',
      code: code || 'ai/invalid-json',
      message:
        'Gemini responded, but the output was empty or did not match the expected structured JSON format.',
      technicalDetails,
    };
  }

  return {
    category: error instanceof AIError ? 'api-error' : 'unknown',
    code: code || 'ai/unknown-error',
    message: sanitizeErrorDetails(rawMessage) || 'Unexpected Firebase AI Logic error.',
    technicalDetails,
  };
}

/**
 * Initializes and reuses the single Firebase AI Logic client backed by Gemini Developer API.
 * Guarantees App Check is initialized on the existing Firebase app before creating the AI client.
 */
export async function getGeminiAIClient() {
  const { app, appCheck } = await getFirebaseServices();
  if (!appCheck) {
    const err = new Error(
      'App Check is required before calling Firebase AI Logic, but VITE_RECAPTCHA_ENTERPRISE_SITE_KEY is not configured.'
    );
    err.code = 'appCheck/not-configured';
    throw err;
  }

  if (!aiClientInstance) {
    aiClientInstance = getAI(app, { backend: new GoogleAIBackend() });
  }

  return aiClientInstance;
}

/**
 * Returns a cached GenerativeModel instance keyed by model and configuration signature.
 */
export async function getReusableGeminiModel({
  model = GEMINI_MODEL_NAME,
  responseMimeType = 'application/json',
  responseSchema = null,
  systemInstruction = undefined,
} = {}) {
  const ai = await getGeminiAIClient();
  const cacheKey = JSON.stringify({
    model,
    responseMimeType,
    responseSchema: responseSchema || null,
    systemInstruction: systemInstruction || '',
  });

  if (!modelCache.has(cacheKey)) {
    const generationConfig = {};
    if (responseMimeType) {
      generationConfig.responseMimeType = responseMimeType;
    }
    if (responseSchema) {
      generationConfig.responseSchema = responseSchema;
    }

    const modelParams = {
      model,
      generationConfig,
    };
    if (systemInstruction) {
      modelParams.systemInstruction = systemInstruction;
    }

    modelCache.set(cacheKey, getGenerativeModel(ai, modelParams));
  }

  return modelCache.get(cacheKey);
}

/**
 * Sends a single structured-JSON generation request (no automatic retries)
 * after verifying App Check token readiness.
 */
export async function generateStructuredJson({
  prompt,
  responseSchema,
  systemInstruction,
  validate,
  schemaTitle = 'default',
}) {
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return {
      ok: false,
      model: GEMINI_MODEL_NAME,
      category: 'invalid-input',
      code: 'ai/empty-prompt',
      message: 'A non-empty prompt is required.',
      technicalDetails: 'prompt was empty',
    };
  }

  try {
    await verifyAppCheckToken();

    const schemaWithTitle = responseSchema || undefined;
    const model = await getReusableGeminiModel({
      model: GEMINI_MODEL_NAME,
      responseMimeType: 'application/json',
      responseSchema: schemaWithTitle,
      systemInstruction,
    });

    // Attach schemaTitle indirectly via separate model params only when needed
    void schemaTitle;

    const result = await model.generateContent(prompt.trim());
    const rawText = result?.response?.text?.();

    if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
      const emptyErr = new Error('Model returned an empty response payload.');
      emptyErr.code = 'ai/empty-response';
      throw emptyErr;
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (parseErr) {
      const jsonErr = new Error(
        `Response was not valid JSON: ${parseErr?.message || 'parse failure'}`
      );
      jsonErr.code = 'ai/invalid-json';
      throw jsonErr;
    }

    if (!parsed || typeof parsed !== 'object') {
      const shapeErr = new Error('Parsed JSON response is not an object.');
      shapeErr.code = 'ai/invalid-json';
      throw shapeErr;
    }

    if (typeof validate === 'function') {
      const validationMessage = validate(parsed);
      if (validationMessage) {
        const valErr = new Error(validationMessage);
        valErr.code = 'ai/invalid-json';
        throw valErr;
      }
    }

    return {
      ok: true,
      model: GEMINI_MODEL_NAME,
      data: parsed,
    };
  } catch (error) {
    const classified = classifyAIError(error);
    return {
      ok: false,
      model: GEMINI_MODEL_NAME,
      ...classified,
    };
  }
}

const CONNECTION_TEST_SCHEMA = Schema.object({
  title: 'retrace_gemini_connection_test',
  properties: {
    status: Schema.enumString({
      enum: ['success'],
      description: 'Must be the literal string "success".',
    }),
    message: Schema.string({
      description: 'Exact confirmation string: "ReTrace Gemini connection is working".',
    }),
  },
});

/**
 * Controlled single-request diagnostic check with zero personal student data.
 */
export async function runGeminiConnectionTest() {
  const meta = getFirebasePublicMeta();
  const prompt = [
    'Perform a connection health check and return JSON with exactly these fields:',
    '- status: "success"',
    '- message: "ReTrace Gemini connection is working"',
  ].join('\n');

  const response = await generateStructuredJson({
    prompt,
    responseSchema: CONNECTION_TEST_SCHEMA,
    schemaTitle: 'retrace_gemini_connection_test',
    validate: (parsed) => {
      if (parsed.status !== 'success') {
        return `Expected status "success", received "${String(parsed.status)}".`;
      }
      if (typeof parsed.message !== 'string' || !parsed.message.trim()) {
        return 'Expected a non-empty message string in JSON response.';
      }
      return '';
    },
  });

  return {
    ...response,
    projectId: meta.projectId,
    sdkVersion: meta.sdkVersion,
    backend: GEMINI_BACKEND_NAME,
    appCheckActive: meta.appCheckConfigured,
    debugTokenUsed: meta.debugTokenEnabled,
  };
}
