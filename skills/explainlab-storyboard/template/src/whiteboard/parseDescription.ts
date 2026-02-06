export const parseDescriptionText = (description: string): string => {
  const s = (description || '').trim();
  const idxCn = s.indexOf('：');
  const idxEn = s.indexOf(':');
  const idx = idxCn === -1 ? idxEn : idxEn === -1 ? idxCn : Math.min(idxCn, idxEn);
  if (idx === -1) return s;
  return s.slice(idx + 1).trim();
};

