import { useMemo } from 'react';

const checks = [
  { re: /.{8,}/,         label: 'At least 8 characters' },
  { re: /[A-Z]/,         label: 'Uppercase letter' },
  { re: /[0-9]/,         label: 'Number' },
  { re: /[^A-Za-z0-9]/, label: 'Special character' },
];

export const usePasswordStrength = (password) => {
  return useMemo(() => {
    if (!password) return { score: 0, label: '', color: '' };
    const passed = checks.filter((c) => c.re.test(password)).length;
    if (passed <= 1) return { score: 1, label: 'Weak',   color: 'var(--error)' };
    if (passed === 2) return { score: 2, label: 'Fair',   color: 'var(--warning)' };
    if (passed === 3) return { score: 3, label: 'Good',   color: 'var(--warning)' };
    return              { score: 4, label: 'Strong', color: 'var(--success)' };
  }, [password]);
};

export const getSegmentClass = (index, score) => {
  if (score === 0 || index >= score) return '';
  if (score <= 1) return 's1';
  if (score <= 3) return 's2';
  return 's3';
};
