import React from 'react';
import type { FrameStyle } from '../types/quran';

interface KhatmQuranDuaSectionProps {
  fontSize: number;
  frameStyle: FrameStyle;
  frameHex: string;
  isDarMarifah: boolean;
  isDarkTheme: boolean;
}

const KHATM_DUA_PARAGRAPHS: string[] = [
  'اللهم أرحمني بالقرآن واجعله لي إمامًا ونورُا وهدى ورحمة، اللهم ذكرني منه ما نسيت وعلمني منه ما جهلت وارزقني تلاوته آناء الليل وأطراف النهار، وأجعله لي حجة يا رب العالمين.',
  'اللهم أصلح لي ديني الذي هو عصمة أمري وأصلح لي دنياي التي فيها معاشي وأصلح لي آخرتي التي فيها معادى وأجعل الحياة زيادة لي في كل خير وأجعل الموت راحة لي من كل شر. اللهم أجعل خير عمري آخره وخير عملي خواتمه وخير أيامي يوم ألقاك فيه.',
  'اللهم إني أسألك عيشة هنية وميتة سوية ومرادًا غير مخز ولا فاضح.',
  'اللهم إني أسألك خير المسألة وخير الدعاء وخير النجاح وخير العلم وخير العمل وخير الثواب وخير الحياة وخير الممات وثبتني وثقل موازيني وحقق أمنياتي وأرفع درجاتي وتقبل صلاتي وأغفر لي خطيئاتي وأسألك العلا من الجنة. اللهم إني أسألك موجبات رحمتك وعزائم مغفرتك والسلامة من كل إثم والغنيمة من كل بر والفوز بالجنة والنجاة من النار،',
  'اللهم أحسن عاقبتنا في الأمور كلها وأجرنا من خزي الدنيا وعذاب الآخرة. اللهم اقسم لنا من خشيتك ما تحول به بيننا وبين معصيتك، ومن طاعتك ما تبلغنا بها جنتك ومن اليقين ما تهون به علينا مصائب الدنيا ومتعنا اللهم بأسماعنا وأبصارنا وقوتنا ما أحييتنا. وأجعله الوارث منا وأجعل ثأرنا على من ظلمنا وانصرنا على من عادانا ولا تجعل مصيبتنا في ديننا ولا تجعل الدنيا أكبر همنا ولا مبلغ علمنا ولا تسلط علينا من لا يرحمنا.',
  'اللهم لا تدع لنا ذنبا إلا غفرته ولا هما إلا فرجته ولا دينا إلا قضيته ولا حاجة من حوائج الدنيا والآخرة إلا قضيتها يا أرحم الراحمين. ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار وصل الله على نبينا محمد وعلى آله وأصحابه الأخيار وسلم تسليما كثيرا',
];

export const KhatmQuranDuaSection: React.FC<KhatmQuranDuaSectionProps> = ({
  fontSize,
  frameStyle,
  frameHex,
  isDarMarifah,
  isDarkTheme,
}) => {
  const accentColor = isDarMarifah
    ? '#14532d'
    : frameStyle === 'none'
    ? 'var(--accent)'
    : frameHex;

  const borderColor = isDarMarifah
    ? '#c59b27'
    : frameStyle === 'none'
    ? 'var(--border-hairline)'
    : `${frameHex}88`;

  const duaBodyFontSize = Math.max(17, Math.min(23, Math.round(fontSize * 0.66)));

  return (
    <section
      dir="rtl"
      data-khatm-dua="true"
      aria-label="دعاء ختم القرآن الكريم"
      className="my-auto py-2"
    >
      <div
        className="rounded-xl px-5 py-6 sm:px-8 sm:py-7"
        style={{
          backgroundColor: isDarMarifah && !isDarkTheme ? '#faf3df' : 'var(--bg-surface)',
          border: `1.5px solid ${borderColor}`,
          boxShadow: isDarMarifah
            ? 'inset 0 0 0 2px #fcf7e8, inset 0 0 0 3px rgba(21,128,61,0.35)'
            : frameStyle !== 'none'
            ? `inset 0 0 0 2px var(--bg-elevated), inset 0 0 0 3px ${frameHex}44`
            : undefined,
        }}
      >
        {/* Calligraphic Header */}
        <div className="flex items-center justify-center gap-3 mb-5 select-none">
          <span
            className="h-px flex-1 max-w-[90px]"
            style={{ backgroundColor: borderColor }}
          />
          <h2
            className="font-quran font-bold text-center leading-snug"
            style={{
              fontSize: `${Math.max(22, Math.min(30, duaBodyFontSize + 5))}px`,
              color: isDarkTheme ? 'var(--accent)' : accentColor,
            }}
          >
            دعاء ختم القرآن
          </h2>
          <span
            className="h-px flex-1 max-w-[90px]"
            style={{ backgroundColor: borderColor }}
          />
        </div>

        {/* Supplication Body */}
        <div
          className="font-ui space-y-3 text-justify"
          style={{
            fontSize: `${duaBodyFontSize}px`,
            lineHeight: 1.98,
            color: isDarMarifah && !isDarkTheme ? '#1c1917' : 'var(--text-primary)',
          }}
        >
          {KHATM_DUA_PARAGRAPHS.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      </div>
    </section>
  );
};
