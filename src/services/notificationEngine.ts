import type { AppNotification, Category, Language } from "@/types/finance";

type NotificationDraft = Omit<AppNotification, "id" | "createdAt" | "readAt">;
type NotificationContext = {
  language: Language;
  amount?: number;
  category?: Category;
  remaining?: number;
};
type Nudge = { title: string; body: string; tone: AppNotification["tone"] };

const egyptianTips: Nudge[] = [
  { title: "خد بالك من الصغير", body: "المصاريف الصغيرة لما تتكرر بتعمل رقم محترم. راقب القهوة والمشاوير والطلبات السريعة.", tone: "neutral" },
  { title: "راجع بند واحد بس", body: "اختار بند واحد النهارده وقلله 10%. خطوة صغيرة بس بتفرق آخر الشهر.", tone: "positive" },
  { title: "اكتب السبب", body: "لما تضيف مصروف اكتب ملاحظة بسيطة. بعد كام يوم التحليل هيبقى أذكى.", tone: "neutral" },
  { title: "قسم الكاش", body: "لو بتصرف كتير نقدي، قسم الكاش لأسبوعيات بدل ما يبقى كله متاح مرة واحدة.", tone: "positive" },
  { title: "قاعدة 24 ساعة", body: "أي شراء مش ضروري فوق مبلغ كبير، سيبه 24 ساعة. غالبا الرغبة بتهدى.", tone: "neutral" },
  { title: "حدد سقف للخروجات", body: "الخروجات أسهل بند يفلت. حط لها رقم أسبوعي واضح وامشي عليه.", tone: "warning" },
  { title: "ادفع لنفسك الأول", body: "أول ما الراتب ينزل، حوّل جزء للادخار قبل ما تبدأ المصاريف اليومية.", tone: "positive" },
  { title: "الفواتير الأول", body: "سدد الالتزامات الثابتة بدري عشان تعرف الباقي الحقيقي المتاح للصرف.", tone: "neutral" },
  { title: "اعمل بند طوارئ", body: "حتى مبلغ صغير للطوارئ كل شهر بيحميك من كسر الميزانية فجأة.", tone: "positive" },
  { title: "راقب الاشتراكات", body: "راجع الاشتراكات اللي بتتخصم تلقائي. اللي مش بتستخدمه يتلغي.", tone: "warning" },
  { title: "مقارنة قبل الشراء", body: "قبل أي شراء إلكترونيات أو أجهزة، قارن السعر في مكانين على الأقل.", tone: "neutral" },
  { title: "مشتريات السوبرماركت", body: "اكتب قائمة قبل السوبرماركت. الدخول من غير قائمة بيزود الصرف.", tone: "positive" },
  { title: "بلاش التسوق وانت جعان", body: "التسوق وانت جعان بيزود مشتريات الأكل غير الضرورية.", tone: "neutral" },
  { title: "افصل الرغبة عن الحاجة", body: "اسأل نفسك: هل ده احتياج فعلي ولا مكافأة لحظية؟ الإجابة بتوفر كتير.", tone: "neutral" },
  { title: "راقب المواصلات", body: "لو بند المواصلات عالي، شوف يومين في الأسبوع بدائل أرخص أو مشاوير مجمعة.", tone: "warning" },
  { title: "حط حد للتطبيقات", body: "طلبات الأكل والتوصيل محتاجة سقف شهري. السهولة بتكلف.", tone: "warning" },
  { title: "خطة للأكل برا", body: "بدل منع الأكل برا، حدد عدد مرات في الشهر. الواقعية أحسن من الحرمان.", tone: "positive" },
  { title: "تابع أول أسبوع", body: "أول أسبوع في الشهر بيحدد الإيقاع. لو صرفه هادي، باقي الشهر أسهل.", tone: "positive" },
  { title: "راجع آخر 3 أيام", body: "لو آخر 3 أيام صرفك زاد، وقف مشتريات الرفاهية يومين.", tone: "warning" },
  { title: "متخليش الخصم يخدعك", body: "الخصم مش توفير لو المنتج مش محتاجه أصلا.", tone: "neutral" },
  { title: "اعمل حساب للمناسبات", body: "الهدايا والمناسبات مش مفاجأة. حط لها بند صغير شهري.", tone: "positive" },
  { title: "راقب رسوم البنوك", body: "الرسوم الصغيرة والسحب من ماكينات مختلفة ممكن تتجمع. تابعها.", tone: "neutral" },
  { title: "قسط ولا كاش؟", body: "القسط مريح بس بيقفل جزء من دخلك شهور. احسب الالتزام قبل القرار.", tone: "warning" },
  { title: "خلي الادخار تلقائي", body: "لو تقدر تعمل تحويل تلقائي للادخار، هتقلل مقاومة القرار كل شهر.", tone: "positive" },
  { title: "احسب اليومي", body: "اقسم المتاح للصرف على أيام الشهر. الرقم اليومي بيخلي القرار أسهل.", tone: "neutral" },
  { title: "فصل الحسابات", body: "لو عندك حساب للمصاريف وحساب للادخار، الالتزام بيبقى أسهل.", tone: "positive" },
  { title: "اتفق مع نفسك", body: "حدد رقم للترفيه من غير ذنب. المشكلة مش الترفيه، المشكلة إنه يبقى بلا حد.", tone: "positive" },
  { title: "راجع بند الصحة", body: "الصحة بند مهم. متقللوش عشوائي، لكن خطط له بدل المفاجآت.", tone: "neutral" },
  { title: "احتفظ بإيصالات الكبيرة", body: "أي شراء كبير احتفظ بتفاصيله. هيساعدك تفهم قراراتك بعدين.", tone: "neutral" },
  { title: "متطاردش كل عرض", body: "العروض الكتير بتخلق احتياجات وهمية. اشتري اللي كنت ناويه أصلا.", tone: "warning" },
  { title: "حط هدف واضح", body: "ادخار من غير هدف بيتاكل بسهولة. سمي الهدف: طوارئ، دهب، سفر، جهاز.", tone: "positive" },
  { title: "ابدأ بنسبة صغيرة", body: "لو الادخار صعب، ابدأ بـ 5% من الدخل وزودها تدريجي.", tone: "positive" },
  { title: "راجع الميزانية أسبوعيا", body: "مراجعة 10 دقائق كل أسبوع أحسن من صدمة آخر الشهر.", tone: "positive" },
  { title: "اعرف أعلى بند", body: "كل شهر ركز على أعلى بند صرف. ده غالبا أكبر فرصة توفير.", tone: "neutral" },
  { title: "خلي المتبقي ظاهر", body: "بص على المتبقي بعد الادخار مش بعد الراتب. ده الرقم الحقيقي للصرف.", tone: "neutral" },
  { title: "متقارنش نفسك بغيرك", body: "ميزانيتك مبنية على دخلك وأهدافك. المقارنة بتخرب القرارات.", tone: "positive" },
  { title: "خطط للمدارس والكورسات", body: "التعليم بييجي بمبالغ كبيرة. قسمه شهريا قبل موعده.", tone: "neutral" },
  { title: "خلي بند متنوع", body: "لازم بند متنوع صغير. عدم وجوده بيخلي أي حاجة تكسر الخطة.", tone: "positive" },
  { title: "خليك واقعي", body: "ميزانية قاسية قوي هتتفك بسرعة. خليها قابلة للتنفيذ.", tone: "positive" },
  { title: "راجع قبل النوم", body: "دقيقة واحدة آخر اليوم لتسجيل المصاريف أحسن من محاولة تذكر أسبوع كامل.", tone: "neutral" },
  { title: "استخدم الكارت بوعي", body: "الدفع بالكارت سهل يخفي الإحساس بالمبلغ. راجع المعاملات يوميا.", tone: "warning" },
  { title: "مصاريف الطفل أو البيت", body: "لو عندك مصاريف بيت متغيرة، اعمل لها متوسط شهري بدل تقدير عشوائي.", tone: "neutral" },
  { title: "سيب مساحة للغلط", body: "الخطة الناجحة فيها هامش للغلط. المهم ترجع بسرعة.", tone: "positive" },
  { title: "قاوم الشراء العاطفي", body: "لو مضغوط أو متضايق، أجل الشراء. المشاعر بتغلي الفاتورة.", tone: "warning" },
  { title: "اعمل تحدي أسبوع", body: "جرب أسبوع من غير شراء غير ضروري. هتكتشف مصاريف كتير كانت تلقائية.", tone: "positive" },
  { title: "راجع سعر الوحدة", body: "في السوبرماركت بص على سعر الوحدة مش السعر النهائي بس.", tone: "neutral" },
  { title: "استغل البواقي", body: "تخطيط وجبات بسيط يقلل طلبات الأكل والهدر.", tone: "positive" },
  { title: "لازم مكافأة", body: "حط مكافأة صغيرة عند الالتزام. المخ بيحب يشوف نتيجة.", tone: "positive" },
  { title: "افصل الطوارئ عن الاستثمار", body: "فلوس الطوارئ لازم تكون آمنة وسريعة الوصول، مش متعلقة بسوق متقلب.", tone: "warning" },
  { title: "سجل حتى لو اتأخرت", body: "نسيت تسجل؟ عادي. سجل اللي فاكره وكمل. الاستمرارية أهم من الكمال.", tone: "positive" },
];

const egyptianMotivation: Nudge[] = [
  { title: "أنت ماسك الدفة", body: "كل رقم بتسجله بيخليك أهدى وأقوى في قراراتك.", tone: "positive" },
  { title: "خطوة صغيرة", body: "التحسن المالي بييجي من خطوات صغيرة متكررة، مش قرار ضخم مرة واحدة.", tone: "positive" },
  { title: "كمل", body: "مش لازم الشهر يبقى مثالي. المهم تبقى شايف الصورة وتعدل بدري.", tone: "positive" },
  { title: "وعي أكتر", body: "مجرد إنك بتتابع فلوسك ده في حد ذاته تقدم كبير.", tone: "positive" },
  { title: "برافو عليك", body: "المصاريف لما تبقى واضحة، القلق بيقل والاختيارات بتتحسن.", tone: "positive" },
  { title: "نَفَس طويل", body: "الادخار مش سباق. هو عادة بتتبني واحدة واحدة.", tone: "positive" },
  { title: "قرار أهدى", body: "كل مرة بتسأل قبل ما تشتري، أنت بتحمي هدف من أهدافك.", tone: "positive" },
  { title: "مفيش فشل", body: "لو بند زاد، ده مش فشل. دي معلومة تساعدك تظبط الشهر الجاي.", tone: "positive" },
  { title: "إنت بتتعلم", body: "أول ميزانية مش لازم تكون دقيقة. الدقة بتيجي من المتابعة.", tone: "positive" },
  { title: "راحة بال", body: "كل جنيه ليه مكان واضح يعني راحة بال أكتر آخر الشهر.", tone: "positive" },
  { title: "خليك ثابت", body: "التزام بسيط يومي أحسن من حماس كبير يومين وبعدين نسيان.", tone: "positive" },
  { title: "الهدف قريب", body: "الهدف الكبير بيتقسم لمبالغ صغيرة. النهارده خطوة.", tone: "positive" },
  { title: "اختيار ذكي", body: "إنك تؤجل شراء مش ضروري ده قرار قوة، مش حرمان.", tone: "positive" },
  { title: "إنت سابق بخطوة", body: "اللي بيخطط قبل الصرف دايما أهدى من اللي يكتشف بعدين.", tone: "positive" },
  { title: "الشهر لسه في إيدك", body: "حتى لو البداية مش مثالية، تقدر تعدل من النهارده.", tone: "positive" },
  { title: "أرقامك بتحكي", body: "خلي الأرقام تقول الحقيقة من غير جلد ذات. بعدها نختار أحسن.", tone: "positive" },
  { title: "تقدم حقيقي", body: "كل مصروف بيتسجل هو نقطة نور في خريطة فلوسك.", tone: "positive" },
  { title: "بهدوء", body: "مش محتاج تقلب حياتك. محتاج تعديلات صغيرة في الأماكن الصح.", tone: "positive" },
  { title: "استمرارية", body: "اللي يكسب ماليا غالبا مش الأذكى، اللي بيستمر.", tone: "positive" },
  { title: "أحسن من امبارح", body: "لو عرفت فلوسك راحت فين النهارده، فأنت أحسن من امبارح.", tone: "positive" },
];

const periodicArabicTips: Nudge[] = [
  { title: "دقيقة مراجعة", body: "بص بسرعة على آخر مصروفين. لو في حاجة اتسجلت غلط، عدلها قبل ما التحليل يبني عليها.", tone: "neutral" },
  { title: "قبل الطلب", body: "لو هتطلب أكل، اسأل نفسك: هل عندك بديل في البيت؟ قرار صغير ممكن يوفر مبلغ محترم آخر الشهر.", tone: "warning" },
  { title: "المتبقي أهم", body: "راجع المتبقي بعد الادخار، مش الراتب كله. ده الرقم الحقيقي اللي تقدر تتحرك بيه.", tone: "neutral" },
  { title: "رسالة هادية", body: "مش مطلوب تمنع نفسك من كل حاجة. المطلوب تختار بوعي وتسيب مساحة لهدفك.", tone: "positive" },
  { title: "اشتراك منسي؟", body: "افتكر أي اشتراك بيتخصم تلقائي. لو مش بتستخدمه، إلغاؤه مكسب صافي.", tone: "warning" },
  { title: "كاش الأسبوع", body: "لو الكاش بيخلص بسرعة، قسمه على أيام الأسبوع بدل ما يبقى كله متاح مرة واحدة.", tone: "positive" },
  { title: "قرار الشراء", body: "أي شراء غير ضروري ممكن يستنى 10 دقايق. لو لسه محتاجه بعدها، سجله بوضوح.", tone: "neutral" },
  { title: "هدفك يستاهل", body: "كل مبلغ صغير بتوفره النهارده بيقربك خطوة من الهدف اللي حطيته لنفسك.", tone: "positive" },
];

const periodicEnglishTips: Nudge[] = [
  { title: "One-minute check", body: "Review the last two expenses. Fixing small mistakes now keeps your analysis cleaner.", tone: "neutral" },
  { title: "Before ordering", body: "If you are about to order food, check whether there is a cheaper option already at home.", tone: "warning" },
  { title: "Real remaining money", body: "Look at what remains after savings, not the full salary. That is your true spending room.", tone: "neutral" },
  { title: "Calm choice", body: "You do not have to block every treat. Choose it deliberately and keep room for your goal.", tone: "positive" },
  { title: "Unused subscription", body: "A subscription you no longer use quietly drains money every month. Canceling it is instant saving.", tone: "warning" },
  { title: "Weekly cash", body: "If cash disappears quickly, split it into weekly or daily envelopes.", tone: "positive" },
  { title: "Pause before buying", body: "Give non-essential purchases ten minutes. If it still makes sense, record it clearly.", tone: "neutral" },
  { title: "Your goal counts", body: "Every small amount you protect today moves your goal a little closer.", tone: "positive" },
];

const egyptianNudges: Record<AppNotification["kind"], Nudge[]> = {
  tip: [...periodicArabicTips, ...egyptianTips],
  recommendation: [...periodicArabicTips.slice(0, 5), ...egyptianTips.slice(0, 20)],
  market: [
    { title: "نبضة اقتصادية", body: "لو الدولار أو الذهب اتحركوا جامد، راجع المشتريات المستوردة قبل ما تدفع.", tone: "warning" },
    { title: "خبر اقتصادي صغير", body: "وقت تقلب الأسعار، خلي جزء من الكاش متاح للطوارئ بدل ما كله يروح في بند واحد.", tone: "neutral" },
    { title: "متابعة السوق", body: "الذهب والدولار مؤشرات ضغط، مش أوامر شراء. القرار الأحسن بيبدأ من ميزانيتك.", tone: "neutral" },
  ],
  motivation: egyptianMotivation,
  investment: egyptianTips.slice(46, 50),
  action: [
    { title: "اتسجلت", body: "المصروف اتضاف. راجع التصنيف لو محتاج تعديل عشان التحليل يطلع أنضف.", tone: "positive" },
    { title: "الخطة اتحدثت", body: "حفظ الميزانية تم. بص على التوقع لنهاية الشهر لو في بند بدأ يضغط.", tone: "positive" },
    { title: "هدف جديد", body: "حلو. الهدف لما يبقى قدامك بالأرقام بيبقى أسهل تلتزم بيه.", tone: "positive" },
  ],
};

const englishNudges: Record<AppNotification["kind"], Nudge[]> = {
  tip: [
    ...periodicEnglishTips,
    { title: "Tiny spending matters", body: "Small repeated expenses can become a real number. Check coffee and rides near the weekend.", tone: "neutral" },
    { title: "Pick one category", body: "Try reducing one flexible category by 10% today. Small moves add up.", tone: "positive" },
    { title: "Add a note", body: "A short note makes future category analysis smarter.", tone: "neutral" },
  ],
  recommendation: [
    ...periodicEnglishTips.slice(0, 5),
    { title: "Quick suggestion", body: "If food is high, use a weekly cap instead of one monthly number.", tone: "warning" },
    { title: "Prioritize first", body: "Start with rent, bills, and savings, then split flexible spending.", tone: "positive" },
    { title: "Monthly plan", body: "Set optional limits for key categories at the beginning of the month.", tone: "neutral" },
  ],
  market: [
    { title: "Market pulse", body: "If USD or gold moves sharply, review imported purchases before paying.", tone: "warning" },
    { title: "Economic note", body: "In volatile periods, keep some cash available for surprises.", tone: "neutral" },
    { title: "Market watch", body: "Gold and USD are pressure signals, not automatic buy signals.", tone: "neutral" },
  ],
  motivation: [
    { title: "Nice work", body: "One accurate expense is better than a perfect plan you never update.", tone: "positive" },
    { title: "Easy pace", body: "You do not need perfection. You need visibility and calmer decisions.", tone: "positive" },
    { title: "Keep going", body: "Every budget review buys a little future peace of mind.", tone: "positive" },
  ],
  investment: [
    { title: "Investment tip", body: "Do not invest money needed for this month. Separate obligations first.", tone: "warning" },
    { title: "Save before risk", body: "Build an emergency fund before taking market risk.", tone: "neutral" },
    { title: "Calm investing", body: "Split investment money into smaller entries during volatile markets.", tone: "positive" },
  ],
  action: [
    { title: "Saved", body: "Expense added. Check the category if you want cleaner analysis.", tone: "positive" },
    { title: "Plan updated", body: "Budget saved. Review projected close for pressured categories.", tone: "positive" },
    { title: "New goal", body: "A visible goal is easier to fund consistently.", tone: "positive" },
  ],
};

export function randomNotificationDraft(context: NotificationContext, kind?: AppNotification["kind"]): NotificationDraft {
  const selectedKind = kind ?? randomItem(["tip", "recommendation", "motivation", "investment"] as const);
  const bank = context.language === "ar" ? egyptianNudges : englishNudges;
  const selected = randomItem(bank[selectedKind]);
  return {
    kind: selectedKind,
    tone: selected.tone,
    title: selected.title,
    body: selected.body,
    source: kind ? "system" : "random",
  };
}

export function actionNotificationDraft(action: "expense" | "budget" | "goal", context: NotificationContext): NotificationDraft {
  const bank = context.language === "ar" ? egyptianNudges.action : englishNudges.action;
  const selected = action === "expense" ? bank[0] : action === "budget" ? bank[1] : bank[2];
  return {
    kind: "action",
    tone: selected.tone,
    title: selected.title,
    body: selected.body,
    source: action,
  };
}

function randomItem<T>(items: readonly T[]) {
  return items[Math.floor(Math.random() * items.length)];
}
