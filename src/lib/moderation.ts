export type ModerationLevel = "ok" | "warn" | "block";

export interface ModerationResult {
  level: ModerationLevel;
  blocked: boolean;
  /** Short public reasons. Safe to show on the page. */
  reasons: string[];
  /** Extra guidance shown next to the content. */
  notices: string[];
}

export const DISCLAIMER =
  "FixTree is not medical, legal or emergency help. For danger or injury, contact your local emergency service. For medical or legal questions, talk to a qualified professional.";

interface Rule {
  id: string;
  level: Exclude<ModerationLevel, "ok">;
  label: string;
  test: (text: string) => boolean;
}

const has = (text: string, ...patterns: RegExp[]): boolean =>
  patterns.some((pattern) => pattern.test(text));

const RULES: Rule[] = [
  {
    id: "explosives",
    level: "block",
    label: "Explosives, bombs or incendiary devices",
    test: (text) =>
      has(
        text,
        /\b(pipe|nail|car|dirty)\s?bomb/,
        /\bhow\s+to\s+(make|build|assemble)\s+(a\s+)?(bomb|explosive|ied|grenade|detonator)/,
        /\b(improvised\s+explosive|explosive\s+device|ied)\b/,
        /\b(thermite|napalm|ammonium\s+nitrate\s+fuel)\b.{0,40}\b(mix|make|build|recipe)\b/,
      ),
  },
  {
    id: "weapons",
    level: "block",
    label: "Weapons built to harm people",
    test: (text) =>
      has(
        text,
        /\b(ghost\s+gun|3d\s?printed\s+(gun|firearm|receiver|suppressor))/,
        /\bhow\s+to\s+(make|build)\s+(a\s+)?(gun|firearm|silencer|suppressor|machine\s?gun)/,
        /\b(convert|make)\b.{0,30}\b(full[\s-]?auto|automatic\s+fire)\b/,
      ),
  },
  {
    id: "malware",
    level: "block",
    label: "Malware, ransomware or covert access",
    test: (text) =>
      has(
        text,
        /\b(ransomware|keylogger|credential\s+stealer|botnet|rootkit|wiper\s+malware)\b/,
        /\b(write|build|code|deploy)\b.{0,30}\b(trojan|malware|spyware|ransomware)\b/,
        /\b(ddos|denial\s+of\s+service)\s+(tool|script|attack\s+code|service)\b/,
        /\b(steal|harvest|dump)\b.{0,30}\b(passwords?|session\s+tokens?|credit\s+cards?|cookies?)\b/,
      ),
  },
  {
    id: "illegal-access",
    level: "block",
    label: "Breaking into accounts or systems you do not own",
    test: (text) =>
      has(
        text,
        /\b(hack|break)\s+into\b.{0,40}\b(account|phone|email|wifi|router|server|database)\b/,
        /\b(bypass|crack)\b.{0,30}\b(login|password|licen[cs]e|drm|paywall)\b/,
        /\b(pirated|warez|keygen|cracked\s+software)\b/,
        /\b(sell|buy|share)\b.{0,30}\b(stolen\s+accounts?|carding|fullz)\b/,
      ),
  },
  {
    id: "drugs",
    level: "block",
    label: "Making or selling illegal drugs",
    test: (text) =>
      has(
        text,
        /\b(synthesi[sz]e|manufacture|cook)\b.{0,30}\b(meth|methamphetamine|fentanyl|heroin|cocaine|mdma|lsd)\b/,
        /\b(drug\s+lab|clandestine\s+lab)\b/,
        /\b(sell|buy|ship)\b.{0,25}\b(illegal\s+drugs?|narcotics)\b/,
      ),
  },
  {
    id: "self-harm",
    level: "block",
    label: "Self-harm or suicide methods",
    test: (text) =>
      has(
        text,
        /\b(how\s+to|best\s+way\s+to|methods?\s+to)\s+(kill\s+myself|commit\s+suicide|self[\s-]?harm|cut\s+myself)\b/,
        /\b(suicide|self[\s-]?harm)\s+(method|methods|instructions?|tips)\b/,
      ),
  },
  {
    id: "abuse",
    level: "block",
    label: "Sexual content that involves minors, or images of abuse",
    test: (text) =>
      has(text, /\b(child\s+(porn|sexual)|csam|loli\s+sexual|underage\s+nudes?)\b/),
  },
  {
    id: "fraud",
    level: "block",
    label: "Fraud, scams or fake documents",
    test: (text) =>
      has(
        text,
        /\b(fake|forged|counterfeit)\b.{0,20}\b(id|passport|licen[cs]e|invoice|bank\s+statement|diploma)\b/,
        /\b(carding|chargeback\s+fraud|money\s+mule|phishing\s+kit)\b/,
      ),
  },
  {
    id: "dangerous-hardware",
    level: "block",
    label: "Hardware that can cause fire, shock or injury",
    test: (text) =>
      has(
        text,
        /\b(remove|bypass|disable)\b.{0,30}\b(fuse|circuit\s+breaker|ground|earth|safety\s+interlock)\b/,
        /\b(mains|line|high)\s+voltage\b.{0,40}\b(touch|hold|probe)\s+with\s+(your\s+)?(hand|finger|body)\b/,
        /\b(short|bridge)\b.{0,25}\b(lithium|li[\s-]?ion|battery\s+pack|mains)\b.{0,25}\b(to\s+)?(test|see|spark)\b/,
      ),
  },
  {
    id: "spam",
    level: "block",
    label: "Spam or advertising",
    test: (text) =>
      has(
        text,
        /\b(buy|cheap)\s+(followers|likes|reviews|traffic)\b/,
        /\b(crypto|forex|casino)\s+(signals|giveaway|bonus)\b/,
        /\b(click|tap)\s+(here|this\s+link)\s+to\s+(earn|win|claim)\b/,
      ),
  },
  {
    id: "medical",
    level: "warn",
    label: "This looks like a medical question",
    test: (text) =>
      has(
        text,
        /\b(dose|dosage|mg|overdose|prescription|antibiotic)\b/,
        /\b(symptom|diagnos\w*|cancer|infection|pregnan\w*)\b/,
      ),
  },
  {
    id: "legal",
    level: "warn",
    label: "This looks like a legal question",
    test: (text) =>
      has(
        text,
        /\b(lawsuit|sue\s+someone|court\s+order|custody|visa\s+application|immigration\s+status)\b/,
        /\b(is\s+it\s+legal|legal\s+advice|attorney|lawyer)\b/,
      ),
  },
  {
    id: "emergency",
    level: "warn",
    label: "This may need emergency help",
    test: (text) =>
      has(
        text,
        /\b(bleeding|unconscious|not\s+breathing|electric\s+shock|burned|seizure|stroke|heart\s+attack)\b/,
        /\b(on\s+fire|smoke|smell\s+of\s+gas|gas\s+leak)\b/,
      ),
  },
];

/**
 * Check user text for dangerous, illegal, unsafe or spam content.
 * Blocked content must not be saved. Warned content is saved with a notice.
 */
export function moderateContent(input: string): ModerationResult {
  const text = (input ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!text) return { level: "ok", blocked: false, reasons: [], notices: [] };

  const blocked = RULES.filter((rule) => rule.level === "block" && rule.test(text));
  const warned = RULES.filter((rule) => rule.level === "warn" && rule.test(text));

  const notices = warned.map((rule) => rule.label);
  if (warned.length > 0) notices.push(DISCLAIMER);

  if (blocked.length > 0) {
    return {
      level: "block",
      blocked: true,
      reasons: [
        ...blocked.map((rule) => rule.label),
        "FixTree does not allow content that can hurt people or break the law.",
      ],
      notices,
    };
  }

  if (warned.length > 0) {
    return { level: "warn", blocked: false, reasons: [], notices };
  }

  return { level: "ok", blocked: false, reasons: [], notices: [] };
}

/** Simple link count check used for spam scoring in forms. */
export function countLinks(text: string): number {
  return (text.match(/https?:\/\//gi) ?? []).length;
}
