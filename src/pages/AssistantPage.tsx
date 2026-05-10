import { Bot, CheckCircle2, Send, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useTranslation } from "@/hooks/useTranslation";
import { buildAssistantReply, type AssistantIntent, type AssistantReply } from "@/services/financialAssistant";
import { useAppStore } from "@/store/appStore";
import { egp } from "@/utils/money";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  reply?: AssistantReply;
};

const quickActions: Array<{ intent: AssistantIntent; labelKey: "assistantBuildBudget" | "assistantThreeMonthPlan" | "assistantAnalyze" | "assistantPurchaseCheck" }> = [
  { intent: "budget", labelKey: "assistantBuildBudget" },
  { intent: "threeMonthPlan", labelKey: "assistantThreeMonthPlan" },
  { intent: "spendingAnalysis", labelKey: "assistantAnalyze" },
  { intent: "purchaseCheck", labelKey: "assistantPurchaseCheck" },
];

export function AssistantPage() {
  const { t, language, label } = useTranslation();
  const expenses = useAppStore((state) => state.expenses);
  const budget = useAppStore((state) => state.budget);
  const settings = useAppStore((state) => state.settings);
  const updateBudget = useAppStore((state) => state.updateBudget);
  const [input, setInput] = useState("");
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const context = useMemo(() => ({ expenses, budget, customCategories: settings.customCategories, language }), [budget, expenses, language, settings.customCategories]);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const reply = buildAssistantReply("", context, "general");
    return [{ id: crypto.randomUUID(), role: "assistant", text: reply.body, reply }];
  });

  function ask(text: string, intent?: AssistantIntent) {
    const trimmed = text.trim();
    if (!trimmed && !intent) return;
    const reply = buildAssistantReply(trimmed, context, intent);
    const userText = trimmed || t(intentToKey(intent ?? "general"));
    setMessages((items) => [
      ...items,
      { id: crypto.randomUUID(), role: "user", text: userText },
      { id: crypto.randomUUID(), role: "assistant", text: reply.body, reply },
    ]);
    setInput("");
  }

  async function applyDraft(message: ChatMessage) {
    if (!message.reply?.budgetDraft) return;
    const nextLimits = Object.fromEntries(
      Object.entries(message.reply.budgetDraft.categoryLimits).filter((entry): entry is [string, number] => typeof entry[1] === "number"),
    );
    await updateBudget({
      savingsGoal: message.reply.budgetDraft.savingsGoal,
      categoryLimits: { ...budget.categoryLimits, ...nextLimits },
    });
    setAppliedId(message.id);
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-5 xl:grid-cols-[0.72fr_0.28fr]">
      <section className="min-w-0 space-y-4">
        <header>
          <p className="text-sm font-semibold text-emerald-500">{t("assistantEyebrow")}</p>
          <h1 className="mt-1 text-3xl font-black">{t("assistant")}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{t("assistantSubtitle")}</p>
        </header>

        <Card className="flex min-h-[34rem] flex-col p-0">
          <div className="flex items-center gap-3 border-b border-slate-200/70 p-4 dark:border-white/[0.08]">
            <div className="grid size-11 place-items-center rounded-2xl bg-emerald-500/12 text-emerald-500">
              <Bot className="size-5" />
            </div>
            <div>
              <h2 className="font-black">{t("assistantChat")}</h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t("assistantLocalMode")}</p>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[min(42rem,92%)] rounded-2xl p-4 ${message.role === "user" ? "bg-emerald-500 text-white" : "bg-slate-950/[0.04] dark:bg-white/[0.05]"}`}>
                  {message.reply ? <p className="text-sm font-black">{message.reply.title}</p> : null}
                  <p className="mt-1 text-sm leading-6">{message.text}</p>
                  {message.reply?.actions.length ? (
                    <div className="mt-3 grid gap-2">
                      {message.reply.actions.map((action) => <p key={action} className="text-xs font-semibold text-slate-600 dark:text-slate-300">{action}</p>)}
                    </div>
                  ) : null}
                  {message.reply?.budgetDraft ? (
                    <BudgetDraftCard message={message} applied={appliedId === message.id} onApply={() => void applyDraft(message)} labelFor={label} trainedLabel={t("assistantTrainedModel")} />
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200/70 p-4 dark:border-white/[0.08]">
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <input
                className="input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") ask(input);
                }}
                placeholder={t("assistantInputPlaceholder")}
              />
              <Button onClick={() => ask(input)}><Send className="size-4" /> {t("send")}</Button>
            </div>
          </div>
        </Card>
      </section>

      <aside className="space-y-4">
        <Card>
          <div className="flex items-center gap-3">
            <Sparkles className="size-5 text-yellow-500" />
            <h2 className="text-lg font-bold">{t("assistantQuickActions")}</h2>
          </div>
          <div className="mt-4 grid gap-2">
            {quickActions.map((action) => (
              <Button key={action.intent} variant="ghost" className="justify-start" onClick={() => ask("", action.intent)}>
                {t(action.labelKey)}
              </Button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">{t("assistantTrainingTitle")}</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t("assistantTrainingBody")}</p>
        </Card>
      </aside>
    </div>
  );
}

function BudgetDraftCard({ message, applied, onApply, labelFor, trainedLabel }: { message: ChatMessage; applied: boolean; onApply: () => void; labelFor: (key: string) => string; trainedLabel: string }) {
  const draft = message.reply?.budgetDraft;
  if (!draft) return null;
  const entries = Object.entries(draft.categoryLimits).filter(([, value]) => (value ?? 0) > 0).slice(0, 8);
  return (
    <div className="mt-4 rounded-2xl bg-white/70 p-3 text-slate-800 dark:bg-black/20 dark:text-slate-100">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-black">هدف الادخار: {egp(draft.savingsGoal)}</p>
          {message.reply?.modelProfile ? <p className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-300">{trainedLabel}: {Math.round((message.reply.modelConfidence ?? 0) * 100)}%</p> : null}
        </div>
        <Button variant={applied ? "secondary" : "primary"} onClick={onApply} disabled={applied}>
          <CheckCircle2 className="size-4" /> {applied ? "تم التطبيق" : "تطبيق"}
        </Button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {entries.map(([category, value]) => (
          <div key={category} className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/[0.04] px-3 py-2 text-xs font-bold dark:bg-white/[0.06]">
            <span>{labelFor(category)}</span>
            <span>{egp(value ?? 0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function intentToKey(intent: AssistantIntent | "general") {
  if (intent === "budget") return "assistantBuildBudget";
  if (intent === "threeMonthPlan") return "assistantThreeMonthPlan";
  if (intent === "spendingAnalysis") return "assistantAnalyze";
  if (intent === "purchaseCheck") return "assistantPurchaseCheck";
  return "assistant";
}
