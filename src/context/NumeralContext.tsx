import React, { createContext, useContext, useMemo } from 'react';
import type { NumeralStyle } from '../types/quran';
import { formatDigits } from '../data/quranConfig';

interface NumeralContextValue {
  numeralStyle: NumeralStyle;
  formatNum: (num: number | string) => string;
}

const NumeralContext = createContext<NumeralContextValue>({
  numeralStyle: 'arabic',
  formatNum: (num) => formatDigits(num, 'arabic'),
});

export const NumeralProvider: React.FC<{
  numeralStyle: NumeralStyle;
  children: React.ReactNode;
}> = ({ numeralStyle, children }) => {
  const value = useMemo<NumeralContextValue>(
    () => ({
      numeralStyle,
      formatNum: (num: number | string) => formatDigits(num, numeralStyle),
    }),
    [numeralStyle]
  );

  return <NumeralContext.Provider value={value}>{children}</NumeralContext.Provider>;
};

export function useNumeralFormat(): NumeralContextValue {
  return useContext(NumeralContext);
}
