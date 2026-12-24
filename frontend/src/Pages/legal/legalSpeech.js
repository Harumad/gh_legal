const NUMBER_ONES = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];

const NUMBER_TENS = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];

const NUMBER_SCALES = [
  [1_000_000_000, "billion"],
  [1_000_000, "million"],
  [1_000, "thousand"],
];

const CURRENCY_SPECS = {
  GHS: ["Ghana cedis", "pesewas"],
  "GH¢": ["Ghana cedis", "pesewas"],
  "GH₵": ["Ghana cedis", "pesewas"],
  USD: ["US dollars", "cents"],
  "US$": ["US dollars", "cents"],
  $: ["US dollars", "cents"],
  GBP: ["pounds sterling", "pence"],
  "£": ["pounds sterling", "pence"],
  EUR: ["euros", "cents"],
  "€": ["euros", "cents"],
  CAD: ["Canadian dollars", "cents"],
  AUD: ["Australian dollars", "cents"],
  NGN: ["Nigerian naira", "kobo"],
  "₦": ["Nigerian naira", "kobo"],
  ZAR: ["South African rand", "cents"],
  KES: ["Kenyan shillings", "cents"],
  GMD: ["Gambian dalasi", "bututs"],
  SLL: ["Sierra Leonean leones", "cents"],
  LRD: ["Liberian dollars", "cents"],
  CFA: ["CFA francs", "centimes"],
  XAF: ["CFA francs", "centimes"],
  XOF: ["CFA francs", "centimes"],
};

const CURRENCY_AMOUNT_RE =
  /(?<![\w])(GH¢|GH₵|GHS|GHC|US\$|USD|GBP|EUR|CAD|AUD|NGN|ZAR|KES|GMD|SLL|LRD|CFA|XAF|XOF|[$£€₦])\s*(\d[\d,]*(?:\.\d{1,2})?)/gi;

const numberToWords = (value) => {
  const number = Math.max(0, Math.floor(Number(value) || 0));
  if (number < 20) return NUMBER_ONES[number];
  if (number < 100) {
    const tens = Math.floor(number / 10);
    const remainder = number % 10;
    return NUMBER_TENS[tens] + (remainder ? `-${NUMBER_ONES[remainder]}` : "");
  }
  if (number < 1_000) {
    const hundreds = Math.floor(number / 100);
    const remainder = number % 100;
    return `${NUMBER_ONES[hundreds]} hundred${
      remainder ? ` and ${numberToWords(remainder)}` : ""
    }`;
  }
  for (const [scale, name] of NUMBER_SCALES) {
    if (number >= scale) {
      const lead = Math.floor(number / scale);
      const remainder = number % scale;
      return `${numberToWords(lead)} ${name}${
        remainder ? ` ${numberToWords(remainder)}` : ""
      }`;
    }
  }
  return String(number);
};

const currencyReading = (prefix, amountText) => {
  const normalized = String(prefix || "").toUpperCase();
  const spec = CURRENCY_SPECS[normalized];
  const value = Number(String(amountText || "").replace(/,/g, ""));
  if (!spec || !Number.isFinite(value)) return `${prefix}${amountText}`;

  let major = Math.floor(value);
  let minor = Math.round((value - major) * 100);
  if (minor === 100) {
    major += 1;
    minor = 0;
  }

  const [currencyName, subunit] = spec;
  return `${numberToWords(major)} ${currencyName}${
    minor ? ` and ${numberToWords(minor)} ${subunit}` : ""
  }`;
};

const replaceCurrencyForSpeech = (text) => {
  const source = String(text || "");
  if (!source) return source;

  return source.replace(
    CURRENCY_AMOUNT_RE,
    (match, prefix, amount, offset, whole) => {
      const preceding = whole
        .slice(Math.max(0, offset - 90), offset)
        .toLowerCase();
      if (
        /(?:cedis|dollars|euros|pounds sterling|pounds|naira|rand|shillings|dalasi|leones|francs)\s*[:(]?\s*$/.test(
          preceding
        )
      ) {
        return match;
      }
      return currencyReading(prefix, amount);
    }
  );
};

export const prepareSpeechText = (text) =>
  replaceCurrencyForSpeech(
    String(text || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[*_#>`]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
