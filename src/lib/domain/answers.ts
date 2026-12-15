// Parse groups at their own nesting level. Limit both depth and expansion
// so an imported answer cannot generate an unbounded list in the UI.
const MAX_FORMS = 256;
const MAX_DEPTH = 24;

export function expandAnswerVariations(answer: string): string[] {
  if (!answer?.trim()) return [];
  let cursor = 0;

  function group(end = '', depth = 0): string[] {
    if (depth > MAX_DEPTH) throw new RangeError();
    const options = new Set<string>();
    let forms = [''];
    let literal = '';
    function finish() {
      for (const prefix of forms) {
        const value = prefix + literal;
        options.add(end === ')' ? value.trim() : value);
        if (options.size > MAX_FORMS) throw new RangeError();
      }
      forms = [''];
      literal = '';
    }

    while (cursor < answer.length) {
      const ch = answer[cursor++];
      if (ch === end) {
        finish();
        return [...options];
      }
      if (ch === ']' || ch === ')') throw new SyntaxError();
      if (ch === '/' && end === ')') {
        finish();
      } else if (ch === '[' || ch === '(') {
        const nested = group(ch === '[' ? ']' : ')', depth + 1);
        if (ch === '[') nested.unshift('');
        const combined = new Set<string>();
        for (const prefix of forms) {
          for (const suffix of nested) {
            combined.add(prefix + literal + suffix);
            if (combined.size > MAX_FORMS) throw new RangeError();
          }
        }
        forms = [...combined];
        literal = '';
      } else {
        literal += ch;
      }
    }
    if (end) throw new SyntaxError();
    finish();
    return [...options];
  }

  try {
    const forms = group().map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    return forms.length ? [...new Set(forms)] : [answer.trim()];
  } catch {
    return [answer.trim()];
  }
}
