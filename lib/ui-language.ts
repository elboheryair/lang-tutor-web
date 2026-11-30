export const UI_LANGUAGE_CODES = ["en", "he"] as const;

export type UiLanguageCode = (typeof UI_LANGUAGE_CODES)[number];

export function isUiLanguageCode(value: string): value is UiLanguageCode {
  return (UI_LANGUAGE_CODES as readonly string[]).includes(value);
}

export function normalizeUiLanguage(
  value: string | null | undefined,
): UiLanguageCode {
  if (value && isUiLanguageCode(value)) {
    return value;
  }
  return "en";
}

export function uiLanguageDirection(
  code: UiLanguageCode,
): "ltr" | "rtl" {
  return code === "he" ? "rtl" : "ltr";
}

export const UI_LANGUAGE_OPTIONS: {
  code: UiLanguageCode;
  label: string;
}[] = [
  { code: "en", label: "English" },
  { code: "he", label: "עברית" },
];

export type PhilosophyBelief = {
  title: string;
  body: string;
};

export type PhilosophyContent = {
  title: string;
  subtitle: string;
  beliefs: PhilosophyBelief[];
};

const PHILOSOPHY_EN: PhilosophyContent = {
  title: "Our philosophy",
  subtitle: "What do we believe in?",
  beliefs: [
    {
      title: "Real testing",
      body: "Without testing, there is no real way to measure where you stand—and without honest feedback, there is no real progress.",
    },
    {
      title: "Immersion in the target language",
      body: "Learning the language inside itself, moving you closer to natural, native-like expression.",
    },
    {
      title: "Deliberate hard work",
      body: "We don't pretend this is effortless. Working through challenging text—including the tough parts—builds genuine comprehension and lasting skill.",
    },
    {
      title: "Results that fuel motivation",
      body: "Fluency takes discipline built on real wins. Shortcuts lead to frustration and quitting, while good methods create momentum that keeps you going.",
    },
  ],
};

const PHILOSOPHY_HE: PhilosophyContent = {
  title: "הפילוסופיה שלנו",
  subtitle: "במה אנחנו מאמינים?",
  beliefs: [
    {
      title: "בדיקה אמיתית",
      body: "ללא בדיקה, אין דרך ממשית למדוד היכן אתם עומדים – וללא משוב כנה, אין התקדמות אמיתית.",
    },
    {
      title: "לימוד בשפת היעד",
      body: "לימוד שפה באותה השפה מקרב להתבטאות טבעית, באופן דומה לזה של דובר שפת אם.",
    },
    {
      title: "עבודה מאומצת ומכוונת",
      body: "איננו מתיימרים לטעון שהתהליך לא דורש מאמץ. התמודדות עם טקסטים מאתגרים – כולל החלקים הקשים שבהם – בונה הבנה עמוקה ומיומנות יציבה לאורך זמן.",
    },
    {
      title: "תוצאות מחזקות את המוטיבציה",
      body: "שליטה בשפה דורשת משמעת, הנבנית על בסיס הצלחות. קיצורי דרך מובילים לתסכול ולפרישה, בעוד שיטות נכונות יוצרות תנופה המאפשרת לך להמשיך ולהתקדם.",
    },
  ],
};

export function getPhilosophyContent(
  language: UiLanguageCode,
): PhilosophyContent {
  return language === "he" ? PHILOSOPHY_HE : PHILOSOPHY_EN;
}

export type RecommendedSiteUseContent = {
  title: string;
  subtitle: string;
  tips: PhilosophyBelief[];
};

const RECOMMENDED_SITE_USE_EN: RecommendedSiteUseContent = {
  title: "How to use the site",
  subtitle: "Three habits for real progress",
  tips: [
    {
      title: "Find your level",
      body: "Choose a text you can understand, and test whether you can orally recall its sentences.",
    },
    {
      title: "Avoid translation",
      body: "Start with familiar topics so you can read at a higher level without translating. Move to unfamiliar subjects only once you feel comfortable.",
    },
    {
      title: "Time is key",
      body: "Even if you read only a little, the goal is active practice—not scanning pages. Time invested matters most, so plan your daily goals around it.",
    },
  ],
};

const RECOMMENDED_SITE_USE_HE: RecommendedSiteUseContent = {
  title: "כיצד להשתמש באתר",
  subtitle: "שלושה הרגלים להתקדמות משמעותית",
  tips: [
    {
      title: "אתרו את הרמה שלכם",
      body: "בחרו טקסט שאתם מסוגלים להבין, ובדקו אם אתם מצליחים לשחזר בעל פה את המשפטים המופיעים בו.",
    },
    {
      title: "הימנעו מתרגום",
      body: "התחילו בנושאים שאתם מכירים, זה יאפשר לכם לקרוא ברמה גבוהה יותר מבלי להדזקק לתרגום. עברו לנושאים שאינם מוכרים לכם רק כאשר תרגישו בנוח לעשות זאת.",
    },
    {
      title: "הזמן הוא המפתח",
      body: "גם אם אתם קוראים מעט, המטרה היא לתרגל ולא לסרוק הרבה טקסט. הזמן המושקע הוא מה שחשוב, לכן תכננו את היעדים היומיים שלכם בהתאם אליו.",
    },
  ],
};

export function getRecommendedSiteUseContent(
  language: UiLanguageCode,
): RecommendedSiteUseContent {
  return language === "he" ? RECOMMENDED_SITE_USE_HE : RECOMMENDED_SITE_USE_EN;
}

export function getDashboardCarouselSlideLabels(
  language: UiLanguageCode,
): readonly [string, string, string] {
  if (language === "he") {
    return [
      "סטטיסטיקות הקהילה",
      "הפילוסופיה שלנו",
      "כיצד להשתמש באתר",
    ] as const;
  }
  return [
    "We are in numbers",
    "Our philosophy",
    "How to use the site",
  ] as const;
}