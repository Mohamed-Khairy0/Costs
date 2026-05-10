import { X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { mergeCategories, paymentMethods } from "@/data/categories";
import { useAppStore } from "@/store/appStore";
import type { Category, PaymentMethod } from "@/types/finance";
import { formatDateInput } from "@/utils/date";
import { useTranslation } from "@/hooks/useTranslation";

export function QuickAddExpenseModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, label } = useTranslation();
  const addExpense = useAppStore((state) => state.addExpense);
  const addCustomCategory = useAppStore((state) => state.addCustomCategory);
  const settings = useAppStore((state) => state.settings);
  const expenses = useAppStore((state) => state.expenses);
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState<Category>("Food");
  const [customCategory, setCustomCategory] = useState("");
  const [saveCustomCategory, setSaveCustomCategory] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Wallet");
  const [note, setNote] = useState("");
  const allCategories = useMemo(() => mergeCategories(settings.customCategories, expenses.map((expense) => expense.category)), [expenses, settings.customCategories]);

  if (!open) return null;

  async function submit() {
    if (amount <= 0) return;
    const categoryValue = category === "Other" && customCategory.trim() ? customCategory.trim() : category;
    if (category === "Other" && saveCustomCategory && categoryValue !== "Other") {
      await addCustomCategory(categoryValue);
    }
    await addExpense({
      amount,
      category: categoryValue,
      paymentMethod,
      date: new Date(formatDateInput(new Date().toISOString())).toISOString(),
      note,
      recurring: false,
    });
    setAmount(0);
    setCategory("Food");
    setCustomCategory("");
    setSaveCustomCategory(false);
    setNote("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/45 p-3 backdrop-blur-sm sm:place-items-center">
      <div className="glass w-full max-w-md rounded-3xl p-4 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="quick-add-title">
        <div className="flex items-center justify-between">
          <h2 id="quick-add-title" className="text-xl font-black">{t("quickAddExpense")}</h2>
          <button className="grid size-10 place-items-center rounded-xl bg-slate-950/[0.04] dark:bg-white/[0.08]" onClick={onClose} aria-label={t("cancel")}>
            <X className="size-5" />
          </button>
        </div>
        <div className="mt-4 grid gap-3">
          <label className="grid gap-2">
            <span className="sr-only">{t("amount")}</span>
            <input className="input text-xl font-black" type="number" placeholder={t("amount")} value={amount || ""} onChange={(event) => setAmount(Number(event.target.value))} />
          </label>
          <label className="grid gap-2">
            <span className="sr-only">{t("category")}</span>
            <select className="input" value={category} onChange={(event) => setCategory(event.target.value as Category)}>
              {allCategories.map((item) => <option key={item} value={item}>{label(item)}</option>)}
            </select>
          </label>
          {category === "Other" ? (
            <div className="grid gap-3 rounded-2xl bg-slate-950/[0.04] p-3 dark:bg-white/[0.05]">
              <label className="grid gap-2">
                <span className="sr-only">{t("customCategory")}</span>
                <input className="input" placeholder={t("customCategory")} value={customCategory} onChange={(event) => setCustomCategory(event.target.value)} />
              </label>
              <label className="flex items-center justify-between text-sm font-semibold text-slate-600 dark:text-slate-300">
                {t("saveAsMainCategory")}
                <input type="checkbox" className="size-5 accent-emerald-500" checked={saveCustomCategory} onChange={(event) => setSaveCustomCategory(event.target.checked)} />
              </label>
            </div>
          ) : null}
          <label className="grid gap-2">
            <span className="sr-only">{t("paymentMethod")}</span>
            <select className="input" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}>
              {paymentMethods.map((item) => <option key={item} value={item}>{t(item)}</option>)}
            </select>
          </label>
          <label className="grid gap-2">
            <span className="sr-only">{t("note")}</span>
            <input className="input" placeholder={t("note")} value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          <Button disabled={amount <= 0} onClick={submit}>{t("addExpense")}</Button>
        </div>
      </div>
    </div>
  );
}
