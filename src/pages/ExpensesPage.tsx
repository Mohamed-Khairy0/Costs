import { zodResolver } from "@hookform/resolvers/zod";
import { Edit3, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { categories, getCategoryMeta, mergeCategories, paymentMethods } from "@/data/categories";
import { useAppStore } from "@/store/appStore";
import type { Category, Expense, PaymentMethod } from "@/types/finance";
import { formatDateInput } from "@/utils/date";
import { egp } from "@/utils/money";
import { useTranslation } from "@/hooks/useTranslation";
import { suggestCategory } from "@/services/financePlanning";

const schema = z.object({
  amount: z.coerce.number().positive(),
  category: z.string().min(1),
  customCategory: z.string().optional(),
  saveCustomCategory: z.boolean().default(false),
  paymentMethod: z.enum(paymentMethods as [PaymentMethod, ...PaymentMethod[]]),
  date: z.string().min(1),
  note: z.string().optional(),
  recurring: z.boolean().default(false),
});

type ExpenseForm = z.infer<typeof schema>;

export function ExpensesPage() {
  const { t, label } = useTranslation();
  const expenses = useAppStore((state) => state.expenses);
  const settings = useAppStore((state) => state.settings);
  const addExpense = useAppStore((state) => state.addExpense);
  const updateExpense = useAppStore((state) => state.updateExpense);
  const deleteExpense = useAppStore((state) => state.deleteExpense);
  const addCustomCategory = useAppStore((state) => state.addCustomCategory);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [payment, setPayment] = useState("All");
  const allCategories = useMemo(() => mergeCategories(settings.customCategories, expenses.map((expense) => expense.category)), [expenses, settings.customCategories]);
  const labelCategory = (item: Category) => categories.includes(item as (typeof categories)[number]) ? label(item) : item;

  const form = useForm<ExpenseForm>({
    resolver: zodResolver(schema),
    defaultValues: { amount: 0, category: "Food", customCategory: "", saveCustomCategory: false, paymentMethod: "Wallet", date: formatDateInput(new Date().toISOString()), note: "", recurring: false },
  });
  const selectedCategory = form.watch("category");
  const noteValue = form.watch("note") ?? "";
  const suggestedCategory = suggestCategory(noteValue);
  const recurringExpenses = useMemo(() => expenses.filter((expense) => expense.recurring), [expenses]);

  const filtered = useMemo(() => expenses.filter((expense) => {
    const matchesQuery = `${expense.note ?? ""} ${expense.category}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (category === "All" || expense.category === category) && (payment === "All" || expense.paymentMethod === payment);
  }), [expenses, query, category, payment]);

  const submit = form.handleSubmit(async (values) => {
    const categoryValue = values.category === "Other" && values.customCategory?.trim() ? values.customCategory.trim() : values.category;
    if (values.category === "Other" && values.saveCustomCategory && categoryValue !== "Other") {
      await addCustomCategory(categoryValue);
    }
    const payload = {
      amount: values.amount,
      category: categoryValue,
      paymentMethod: values.paymentMethod,
      date: new Date(values.date).toISOString(),
      note: values.note,
      recurring: values.recurring,
    };
    if (editing) {
      await updateExpense(editing.id, payload);
      setEditing(null);
    } else {
      await addExpense(payload);
    }
    form.reset({ amount: 0, category: "Food", customCategory: "", saveCustomCategory: false, paymentMethod: "Wallet", date: formatDateInput(new Date().toISOString()), note: "", recurring: false });
  });

  function startEdit(expense: Expense) {
    setEditing(expense);
    form.reset({ ...expense, customCategory: "", saveCustomCategory: false, date: formatDateInput(expense.date) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-5 xl:grid-cols-[420px_1fr]">
      <Card className="h-fit">
        <h1 className="text-2xl font-black">{editing ? t("editExpense") : t("addExpense")}</h1>
        <form onSubmit={submit} className="mt-5 grid gap-4">
          <Field label={t("amount")}><input type="number" step="0.01" className="input" {...form.register("amount")} /></Field>
          <Field label={t("category")}><select className="input" {...form.register("category")}>{allCategories.map((item) => <option key={item} value={item}>{labelCategory(item)}</option>)}</select></Field>
          {selectedCategory === "Other" ? (
            <div className="grid gap-3 rounded-2xl bg-slate-950/[0.04] p-3 dark:bg-white/[0.05]">
              <Field label={t("customCategory")}><input className="input" placeholder={t("customCategoryPlaceholder")} {...form.register("customCategory")} /></Field>
              <label className="flex items-center justify-between text-sm font-semibold text-slate-600 dark:text-slate-300">
                {t("saveAsMainCategory")}
                <input type="checkbox" className="size-5 accent-emerald-500" {...form.register("saveCustomCategory")} />
              </label>
            </div>
          ) : null}
          <Field label={t("paymentMethod")}><select className="input" {...form.register("paymentMethod")}>{paymentMethods.map((item) => <option key={item} value={item}>{t(item)}</option>)}</select></Field>
          <Field label={t("date")}><input type="date" className="input" {...form.register("date")} /></Field>
          <Field label={t("note")}><textarea className="input min-h-24 resize-none" {...form.register("note")} /></Field>
          {suggestedCategory && selectedCategory !== suggestedCategory ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              <span>{t("smartCategorySuggestion")}: {labelCategory(suggestedCategory)}</span>
              <Button type="button" variant="ghost" onClick={() => form.setValue("category", suggestedCategory)}>{t("useSuggestion")}</Button>
            </div>
          ) : null}
          <label className="flex items-center justify-between rounded-2xl bg-slate-950/[0.04] p-4 text-sm font-semibold dark:bg-white/[0.05]">
            {t("recurring")}
            <input type="checkbox" className="size-5 accent-emerald-500" {...form.register("recurring")} />
          </label>
          <div className="flex gap-2">
            <Button className="flex-1" type="submit">{editing ? t("saveChanges") : t("addExpense")}</Button>
            {editing ? <Button type="button" variant="ghost" onClick={() => setEditing(null)}>{t("cancel")}</Button> : null}
          </div>
        </form>
      </Card>

      <section className="space-y-4">
        {recurringExpenses.length > 0 ? (
          <Card>
            <h2 className="text-lg font-bold">{t("recurringExpenses")}</h2>
            <div className="mt-3 grid gap-2">
              {recurringExpenses.slice(0, 5).map((expense) => (
                <div key={expense.id} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-950/[0.04] p-3 text-sm dark:bg-white/[0.05]">
                  <div>
                    <p className="font-bold">{expense.note || labelCategory(expense.category)}</p>
                    <p className="text-slate-500 dark:text-slate-400">{labelCategory(expense.category)} · {t("nextRun")}: {nextRecurringDate(expense.date)}</p>
                  </div>
                  <p className="font-black">{egp(expense.amount)}</p>
                </div>
              ))}
            </div>
          </Card>
        ) : null}
        <Card>
          <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
              <label>
                <span className="sr-only">{t("searchExpenses")}</span>
                <input className="input ps-10" placeholder={t("searchExpenses")} value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
            </div>
            <label>
              <span className="sr-only">{t("category")}</span>
              <select className="input" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="All">{t("all")}</option>{allCategories.map((item) => <option key={item} value={item}>{labelCategory(item)}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">{t("paymentMethod")}</span>
              <select className="input" value={payment} onChange={(event) => setPayment(event.target.value)}>
                <option value="All">{t("all")}</option>{paymentMethods.map((item) => <option key={item} value={item}>{t(item)}</option>)}
              </select>
            </label>
          </div>
        </Card>

        <div className="grid gap-3">
          {filtered.map((expense) => {
            const meta = getCategoryMeta(expense.category);
            const Icon = meta.icon;
            return (
              <Card key={expense.id} className="p-3">
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                  <div className="grid size-12 shrink-0 place-items-center rounded-2xl" style={{ backgroundColor: `${meta.color}22`, color: meta.color }}><Icon className="size-5" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{labelCategory(expense.category)}</p>
                    <p className="truncate text-sm text-slate-500 dark:text-slate-400">{expense.note || t(expense.paymentMethod)} · {new Date(expense.date).toLocaleDateString("en-EG")}</p>
                  </div>
                  <p className="shrink-0 text-right font-black">{egp(expense.amount)}</p>
                  <Button variant="ghost" className="size-11 p-0" onClick={() => startEdit(expense)} aria-label={`${t("editExpense")}: ${labelCategory(expense.category)} ${egp(expense.amount)}`}><Edit3 className="size-4" /></Button>
                  <Button variant="ghost" className="size-11 p-0 text-red-500" onClick={() => void deleteExpense(expense.id)} aria-label={`${t("delete")}: ${labelCategory(expense.category)} ${egp(expense.amount)}`}><Trash2 className="size-4" /></Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function nextRecurringDate(date: string) {
  const source = new Date(date);
  const next = new Date();
  next.setMonth(next.getMonth() + 1);
  next.setDate(Math.min(28, source.getDate()));
  return next.toLocaleDateString("en-EG");
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">{label}{children}</label>;
}
