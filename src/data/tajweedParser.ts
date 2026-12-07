export interface TajweedSegment {
  text: string;
  rule: string | null;
}

export interface TajweedRuleInfo {
  label: string;
  lightColor: string;
  darkColor: string;
}

export const TAJWEED_RULES: Record<string, TajweedRuleInfo> = {
  g: { label: 'غنة', lightColor: '#15803d', darkColor: '#4ade80' },
  f: { label: 'إخفاء ومواقع الغنة', lightColor: '#16a34a', darkColor: '#4ade80' },
  c: { label: 'إخفاء شفوي', lightColor: '#16a34a', darkColor: '#4ade80' },
  i: { label: 'إقلاب', lightColor: '#15803d', darkColor: '#4ade80' },
  a: { label: 'إدغام بغنة', lightColor: '#16a34a', darkColor: '#4ade80' },
  w: { label: 'إدغام', lightColor: '#6b7280', darkColor: '#9ca3af' },
  q: { label: 'قلقلة', lightColor: '#0284c7', darkColor: '#38bdf8' },
  n: { label: 'مد حركتان', lightColor: '#ca8a04', darkColor: '#facc15' },
  d: { label: 'مد صلة/بدل', lightColor: '#ea580c', darkColor: '#fb923c' },
  p: { label: 'مد ٢ أو ٤ أو ٦ جوازاً', lightColor: '#ea580c', darkColor: '#fb923c' },
  o: { label: 'مد واجب ٤ أو ٥ حركات', lightColor: '#db2777', darkColor: '#f472b6' },
  m: { label: 'مد ٦ حركات لزوماً', lightColor: '#9f1239', darkColor: '#fb7185' },
  h: { label: 'همزة وصل / ما لا يُلفظ', lightColor: '#9ca3af', darkColor: '#9ca3af' },
  l: { label: 'لام شمسية / لا يُلفظ', lightColor: '#9ca3af', darkColor: '#9ca3af' },
  s: { label: 'حرف صامت', lightColor: '#9ca3af', darkColor: '#9ca3af' },
  u: { label: 'إدغام بلا غنة', lightColor: '#9ca3af', darkColor: '#9ca3af' },
};

export const TAJWEED_LEGEND_ITEMS: Array<{
  code: string;
  title: string;
  lightColor: string;
  darkColor: string;
}> = [
  { code: 'm', title: 'مد ٦ حركات لزوماً', lightColor: '#9f1239', darkColor: '#fb7185' },
  { code: 'o', title: 'مد واجب ٤ أو ٥ حركات', lightColor: '#db2777', darkColor: '#f472b6' },
  { code: 'p', title: 'مد ٢ أو ٤ أو ٦ جوازاً', lightColor: '#ea580c', darkColor: '#fb923c' },
  { code: 'n', title: 'مد حركتان', lightColor: '#ca8a04', darkColor: '#facc15' },
  { code: 'f', title: 'إخفاء، ومواقع الغنة (حركتان)', lightColor: '#16a34a', darkColor: '#4ade80' },
  { code: 'h', title: 'إدغام، وما لا يُلفظ', lightColor: '#9ca3af', darkColor: '#9ca3af' },
  { code: 'q', title: 'قلقلة', lightColor: '#0284c7', darkColor: '#38bdf8' },
];

/**
 * Parses alquran.cloud `quran-tajweed` bracket format like:
 * `بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ`
 * into clean flat text + rule segments without any stray brackets.
 */
export function parseTajweedText(input: string): TajweedSegment[] {
  if (!input) return [];

  const segments: TajweedSegment[] = [];
  const ruleStack: Array<string | null> = [null];
  let buffer = '';
  let i = 0;

  const flush = () => {
    if (buffer.length > 0) {
      const currentRule = ruleStack[ruleStack.length - 1] || null;
      const last = segments[segments.length - 1];
      if (last && last.rule === currentRule) {
        last.text += buffer;
      } else {
        segments.push({ text: buffer, rule: currentRule });
      }
      buffer = '';
    }
  };

  while (i < input.length) {
    const ch = input[i];

    if (ch === '[') {
      // Match `[code` or `[code:digits` followed by `[`
      const slice = input.slice(i);
      const match = slice.match(/^\[([a-z]+)(?::\d+)?\[/);
      if (match) {
        flush();
        ruleStack.push(match[1]);
        i += match[0].length;
        continue;
      }
    }

    if (ch === ']' && ruleStack.length > 1) {
      flush();
      ruleStack.pop();
      i += 1;
      continue;
    }

    buffer += ch;
    i += 1;
  }

  flush();
  return segments;
}
