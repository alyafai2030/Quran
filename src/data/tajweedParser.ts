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

// Dar Al-Ma'rifah 3-primary-color Tajweed palette:
// 1. Red shades (Madd), 2. Green (Ghunnah/Ikhfa), 3. Blue (Qalqalah), plus Gray (Silent)
export const DAR_MARIFAH_RULES: Record<string, TajweedRuleInfo> = {
  m: { label: 'مد لازم ٦ حركات', lightColor: '#991b1b', darkColor: '#f87171' },
  o: { label: 'مد واجب ٤ أو ٥ حركات', lightColor: '#dc2626', darkColor: '#fb7185' },
  p: { label: 'مد جائز ٢ أو ٤ أو ٦ حركات', lightColor: '#ea580c', darkColor: '#fb923c' },
  d: { label: 'مد صلة / بدل', lightColor: '#ea580c', darkColor: '#fb923c' },
  n: { label: 'مد طبيعي حركتان', lightColor: '#d97706', darkColor: '#fbbf24' },
  g: { label: 'غنة حركتان', lightColor: '#15803d', darkColor: '#4ade80' },
  f: { label: 'إخفاء ومواقع الغنة', lightColor: '#15803d', darkColor: '#4ade80' },
  c: { label: 'إخفاء شفوي', lightColor: '#15803d', darkColor: '#4ade80' },
  i: { label: 'إقلاب', lightColor: '#15803d', darkColor: '#4ade80' },
  a: { label: 'إدغام بغنة', lightColor: '#15803d', darkColor: '#4ade80' },
  q: { label: 'قلقلة', lightColor: '#1d4ed8', darkColor: '#60a5fa' },
  w: { label: 'إدغام بلا غنة', lightColor: '#6b7280', darkColor: '#9ca3af' },
  u: { label: 'إدغام بلا غنة', lightColor: '#6b7280', darkColor: '#9ca3af' },
  h: { label: 'همزة وصل / ما لا يُلفظ', lightColor: '#6b7280', darkColor: '#9ca3af' },
  l: { label: 'لام شمسية / لا يُلفظ', lightColor: '#6b7280', darkColor: '#9ca3af' },
  s: { label: 'حرف صامت لا يُلفظ', lightColor: '#6b7280', darkColor: '#9ca3af' },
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

export const DAR_MARIFAH_LEGEND_ITEMS: Array<{
  code: string;
  title: string;
  lightColor: string;
  darkColor: string;
}> = [
  { code: 'm', title: 'الأحمر بتدرجاته: المدود (لازم / واجب / جائز / طبيعي)', lightColor: '#dc2626', darkColor: '#f87171' },
  { code: 'g', title: 'الأخضر: الغنة والإخفاء والإقلاب والإدغام بغنة', lightColor: '#15803d', darkColor: '#4ade80' },
  { code: 'q', title: 'الأزرق: القلقلة', lightColor: '#1d4ed8', darkColor: '#60a5fa' },
  { code: 'h', title: 'الرمادي: ما لا يُلفظ والإدغام بلا غنة', lightColor: '#6b7280', darkColor: '#9ca3af' },
];

const COMBINING_MARK_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;
const LEADING_MARKS_RE = /^([\u064B-\u065F\u0670\u06D6-\u06ED]+)/;
const TRAILING_BASE_CLUSTER_RE = /([^\u064B-\u065F\u0670\u06D6-\u06ED][\u064B-\u065F\u0670\u06D6-\u06ED]*)$/;

function normalizeTajweedUnicode(raw: string): string {
  return raw
    // alquran.cloud tajweed uses U+0672 (ٲ) for superscript alef; UthmanicHafs uses U+0670 (ٰ)
    .replace(/\u0672/g, '\u0670')
    // Remove tatweel before superscript alef (ـٰ -> ٰ) so UthmanicHafs attaches dagger alef cleanly without dotted circles
    .replace(/\u0640(?=\u0670)/g, '')
    // Convert dotless-beh + dagger alef (ٮٰ) to alif-maqsura + dagger alef (ىٰ) matching Uthmani script
    .replace(/\u066E(?=\u0670)/g, '\u0649');
}

/**
 * Parses alquran.cloud `quran-tajweed` bracket format like:
 * `بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ`
 * into clean flat text + rule segments without stray brackets or orphaned combining marks
 * (which otherwise render as dotted circles in HarfBuzz/OpenType).
 */
export function parseTajweedText(input: string): TajweedSegment[] {
  if (!input) return [];

  const rawSegments: TajweedSegment[] = [];
  const ruleStack: Array<string | null> = [null];
  let buffer = '';
  let i = 0;

  const flushRaw = () => {
    if (buffer.length > 0) {
      const normalized = normalizeTajweedUnicode(buffer);
      if (normalized.length > 0) {
        rawSegments.push({
          text: normalized,
          rule: ruleStack[ruleStack.length - 1] || null,
        });
      }
      buffer = '';
    }
  };

  while (i < input.length) {
    const ch = input[i];

    if (ch === '[') {
      const slice = input.slice(i);
      const match = slice.match(/^\[([a-z]+)(?::\d+)?\[/);
      if (match) {
        flushRaw();
        ruleStack.push(match[1]);
        i += match[0].length;
        continue;
      }
    }

    if (ch === ']' && ruleStack.length > 1) {
      flushRaw();
      ruleStack.pop();
      i += 1;
      continue;
    }

    buffer += ch;
    i += 1;
  }

  flushRaw();

  // Prevent ANY colored <span> from starting with an Arabic combining mark (which triggers a dotted circle ◌)
  const fixed: TajweedSegment[] = [];
  for (const seg of rawSegments) {
    if (!seg.text) continue;

    if (fixed.length > 0 && COMBINING_MARK_RE.test(seg.text[0])) {
      const prev = fixed[fixed.length - 1];
      const leadMatch = seg.text.match(LEADING_MARKS_RE);
      const leadMarks = leadMatch ? leadMatch[1] : '';
      const rest = seg.text.slice(leadMarks.length);

      if (prev.rule === null && seg.rule !== null) {
        // Pull the base letter + its existing diacritics from plain text into the colored Tajweed segment
        const clusterMatch = prev.text.match(TRAILING_BASE_CLUSTER_RE);
        if (clusterMatch && !/\s/.test(clusterMatch[1])) {
          const cluster = clusterMatch[1];
          prev.text = prev.text.slice(0, prev.text.length - cluster.length);
          if (!prev.text) fixed.pop();
          fixed.push({ text: cluster + seg.text, rule: seg.rule });
          continue;
        }
      }

      // Otherwise attach leading combining marks onto the preceding segment so they stay anchored to its base letter
      prev.text += leadMarks;
      if (seg.rule && (seg.rule === 'n' || seg.rule === 'o' || seg.rule === 'p' || seg.rule === 'm') && rest === '' && prev.text.length <= 3) {
        // e.g. ٱلصَّلَ[s[و][n[ٰ]ةَ -> give the seat waw+dagger-alef the Madd highlight color
        prev.rule = seg.rule;
      }
      if (rest.length > 0) {
        fixed.push({ text: rest, rule: seg.rule });
      }
      continue;
    }

    fixed.push({ ...seg });
  }

  // Merge adjacent segments with identical rule
  const merged: TajweedSegment[] = [];
  for (const seg of fixed) {
    if (!seg.text) continue;
    const last = merged[merged.length - 1];
    if (last && last.rule === seg.rule) {
      last.text += seg.text;
    } else {
      merged.push(seg);
    }
  }

  return merged;
}
