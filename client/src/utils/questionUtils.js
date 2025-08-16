// Utilities to extract/parse AI JSON embedded in text and normalize question shape

function replaceSmartQuotes(text) {
  return text
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"');
}

export function extractJsonFromText(text) {
  if (typeof text !== 'string') return null;
  let t = replaceSmartQuotes(text.trim());

  // Strip code fences if present
  if (t.startsWith('```')) {
    const first = t.indexOf('{');
    const last = t.lastIndexOf('}');
    if (first !== -1 && last !== -1 && last > first) {
      const candidate = t.slice(first, last + 1);
      try { return JSON.parse(candidate); } catch {}
    }
  }

  // Direct JSON?
  if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) {
    try { return JSON.parse(t); } catch {}
  }

  // Embedded JSON: take from first { to last }
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    const candidate = t.slice(start, end + 1);
    try { return JSON.parse(candidate); } catch {}
  }

  return null;
}

export function normalizeQuestion(rawQuestion, typeFallback) {
  const base = rawQuestion || {};

  // If server nested question object, unwrap common shape
  const textInput = typeof base.text === 'string' ? base.text : '';
  const parsed = extractJsonFromText(textInput);

  let q = parsed && typeof parsed === 'object' ? parsed : base;

  // Determine display text
  let text = q.text || base.text || '';
  if (!q.text && typeof base.text === 'string' && base.text.includes('{')) {
    // Use the lead-in sentence before JSON as a fallback title
    text = base.text.slice(0, base.text.indexOf('{')).replace(/[:\s]+$/, '').trim();
  }

  const type = q.type || base.type || typeFallback || 'coding';
  const difficulty = q.difficulty || base.difficulty || 'medium';
  const category = q.category || base.category || (type === 'coding' ? 'general' : undefined);
  const constraints = Array.isArray(q.constraints) ? q.constraints : (base.constraints || []);
  const examples = Array.isArray(q.examples) ? q.examples : (base.examples || []);
  const context = q.context || base.context || '';
  const followUpQuestions = Array.isArray(q.followUpQuestions) ? q.followUpQuestions : (base.followUpQuestions || []);
  const tags = Array.isArray(q.tags) ? q.tags : (base.tags || []);

  return { id: base.id || base._id, type, difficulty, category, text, constraints, examples, context, followUpQuestions, tags };
} 