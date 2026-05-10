import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { getCategoryMeta } from "@/data/categories";
import type { Category } from "@/types/finance";
import { useTranslation } from "@/hooks/useTranslation";

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { display: false }, ticks: { color: "#94a3b8" } },
    y: { grid: { color: "rgba(148,163,184,0.12)" }, ticks: { color: "#94a3b8" } },
  },
};

export function CategoryDoughnut({ data, labelFor = (category) => category }: { data: Array<{ category: Category; value: number }>; labelFor?: (category: Category) => string }) {
  const { t } = useTranslation();
  if (data.length === 0 || data.every((item) => item.value === 0)) {
    return <EmptyChart title={t("noCategoriesYet")} detail={t("addExpensesMix")} />;
  }
  const summary = data.map((item) => `${labelFor(item.category)} ${Math.round(item.value).toLocaleString("en-EG")}`).join(", ");

  return (
    <>
      <p className="sr-only">{`${t("categoriesTitle")}: ${summary}`}</p>
      <div aria-hidden="true" className="h-full">
        <Doughnut
          data={{
            labels: data.map((item) => labelFor(item.category)),
            datasets: [
              {
                data: data.map((item) => item.value),
                backgroundColor: data.map((item) => getCategoryMeta(item.category).color),
                borderWidth: 0,
              },
            ],
          }}
          options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { boxWidth: 10, color: "#94a3b8" } } } }}
        />
      </div>
    </>
  );
}

export function TrendLine({ labels, values }: { labels: string[]; values: number[] }) {
  const { t } = useTranslation();
  if (values.length === 0 || values.every((value) => value === 0)) {
    return <EmptyChart title={t("noTrendYet")} detail={t("trendAfterExpenses")} />;
  }
  const summary = labels.map((label, index) => `${label} ${Math.round(values[index] ?? 0).toLocaleString("en-EG")}`).join(", ");

  return (
    <>
      <p className="sr-only">{`${t("monthlyTrend")}: ${summary}`}</p>
      <div aria-hidden="true" className="h-full">
        <Line
          data={{
            labels,
            datasets: [
              {
                data: values,
                borderColor: "#10b981",
                backgroundColor: "rgba(16,185,129,0.16)",
                tension: 0.38,
                fill: true,
                pointRadius: 3,
              },
            ],
          }}
          options={chartOptions}
        />
      </div>
    </>
  );
}

export function WeeklyBars({ labels, values }: { labels: string[]; values: number[] }) {
  const { t } = useTranslation();
  if (values.length === 0 || values.every((value) => value === 0)) {
    return <EmptyChart title={t("noWeeklyActivity")} detail={t("weeklyAfterTracking")} />;
  }
  const summary = labels.map((label, index) => `${label} ${Math.round(values[index] ?? 0).toLocaleString("en-EG")}`).join(", ");

  return (
    <>
      <p className="sr-only">{`${t("weeklySpending")}: ${summary}`}</p>
      <div aria-hidden="true" className="h-full">
        <Bar
          data={{
            labels,
            datasets: [{ data: values, backgroundColor: "#10b981", borderRadius: 10, barThickness: 18 }],
          }}
          options={chartOptions}
        />
      </div>
    </>
  );
}

function EmptyChart({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="grid h-full min-h-40 place-items-center rounded-2xl bg-slate-950/[0.04] p-6 text-center dark:bg-white/[0.05]">
      <div>
        <p className="font-black text-slate-700 dark:text-slate-200">{title}</p>
        <p className="mt-2 max-w-xs text-sm text-slate-500 dark:text-slate-400">{detail}</p>
      </div>
    </div>
  );
}
