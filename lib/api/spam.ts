type SpamResult = {
  flagged: boolean;
  score: number;
  reasons: string[];
};

const spamTerms = [
  'telegram',
  'whatsapp me',
  'crypto',
  'bitcoin',
  'double your money',
  'guaranteed return',
  'loan approval',
  'click here',
  'urgent payment'
];

export function evaluateListingSpam(title: string, description: string): SpamResult {
  const text = `${title} ${description}`.toLowerCase();
  const reasons: string[] = [];
  let score = 0;

  const urlMatches = text.match(/https?:\/\//g) || [];
  if (urlMatches.length >= 2) {
    score += 3;
    reasons.push('contains_multiple_urls');
  }

  if (/([!?.])\1{4,}/.test(text)) {
    score += 2;
    reasons.push('contains_excessive_punctuation');
  }

  if (/([a-z])\1{5,}/i.test(text)) {
    score += 2;
    reasons.push('contains_repeated_characters');
  }

  const allCapsWords = (title.match(/[A-Z]{4,}/g) || []).length;
  if (allCapsWords >= 2) {
    score += 2;
    reasons.push('contains_excessive_caps');
  }

  for (const term of spamTerms) {
    if (text.includes(term)) {
      score += 2;
      reasons.push(`contains_term:${term}`);
    }
  }

  if (description.length < 12) {
    score += 1;
    reasons.push('very_short_description');
  }

  return {
    flagged: score >= 4,
    score,
    reasons: Array.from(new Set(reasons))
  };
}
