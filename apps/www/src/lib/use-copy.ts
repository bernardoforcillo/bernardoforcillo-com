import { useEffect, useState } from 'react';

const CONFIRM_MS = 2000;

/** Copies text, and reports it as copied for a moment. */
export const useCopy = (text: string) => {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    if (copiedText === null) return;
    const timer = setTimeout(() => setCopiedText(null), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [copiedText]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
    } catch {
      // No clipboard access: the text stays on the page to select by hand.
    }
  };

  // Compared, not just set: once the text changes, it is no longer the copy.
  return { copied: copiedText === text, copy };
};
