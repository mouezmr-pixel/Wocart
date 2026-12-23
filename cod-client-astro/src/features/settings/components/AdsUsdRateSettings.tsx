import { useEffect, useState } from "react";
import { Coins } from "lucide-react";
import { Input, Select } from "@/components/ui";
import { useLocale, useT } from "@/i18n/react";
import { listAdAccounts, listRealCosts, setRealCost } from "@/features/ads/api";
import type { AdAccount, AdAccountRealCost } from "@/features/ads/types";
import { parseAmount } from "@/features/finance/model";
import { formatIn } from "@/lib/money";
import { formatStoreDay, storeDay } from "@/lib/store-time";
import { FieldRow, SettingsSection } from "./SettingsSection";

/** The same dated rates used by Ads reporting, exposed directly in Settings. */
export function AdsUsdRateSettings() {
  const t = useT("ads");
  const locale = useLocale();
  const [accounts, setAccounts] = useState<AdAccount[] | null>(null);
  const [costs, setCosts] = useState<AdAccountRealCost[]>([]);
  const [accountId, setAccountId] = useState("");
  const [rate, setRate] = useState("");
  const [date, setDate] = useState(storeDay());
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([listAdAccounts(), listRealCosts()]).then(([all, history]) => {
      if (!active) return;
      const usd = all.filter(a => a.currency.toUpperCase() === "USD" && a.followed);
      setAccounts(usd);
      setAccountId(usd[0]?.accountId ?? "");
      setCosts(history);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  const history = costs.filter(c => c.accountId === accountId).sort((a,b) => b.validFrom.localeCompare(a.validFrom));
  async function save() {
    const value = parseAmount(rate, 100_000);
    if (!accountId || value === null || !date || date > storeDay()) throw new Error(t("real_cost.amount_error"));
    const saved = await setRealCost(accountId, { validFrom: date, charged: 1, paidDzd: value });
    setCosts(old => [...old.filter(c => c.id !== saved.id && !(c.accountId === accountId && c.validFrom === date)), saved]);
    setRate("");
  }
  if (error || accounts === null || accounts.length === 0) return null;
  return (
    <SettingsSection icon={Coins} title={t("real_cost.set")} subtitle={t("real_cost.from_hint")} onSave={save}>
      {accounts.length > 1 && <FieldRow label={t("real_cost.title", { name: "Meta" })}>
        <Select value={accountId} onChange={e => setAccountId(e.currentTarget.value)}>
          {accounts.map(a => <option key={a.accountId} value={a.accountId}>{a.name}</option>)}
        </Select>
      </FieldRow>}
      <FieldRow label={t("real_cost.unit", { currency: "USD" })} help={t("real_cost.unit_hint", { currency: "USD" })}>
        <Input aria-label={t("real_cost.unit", { currency: "USD" })} value={rate} onChange={e => setRate(e.currentTarget.value)} inputMode="decimal" dir="ltr" placeholder="250" />
      </FieldRow>
      <FieldRow label={t("real_cost.from")}>
        <Input type="date" value={date} max={storeDay()} onChange={e => setDate(e.currentTarget.value)} />
      </FieldRow>
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("real_cost.history")}</p>
        {history.map(c => <p key={c.id} className="text-sm text-muted-foreground">{t("real_cost.line", { unit: formatIn(1, "USD", locale), value: formatIn(c.dinarsPerUnit, "DZD", locale, 3), date: formatStoreDay(c.validFrom, locale) })}</p>)}
      </div>
    </SettingsSection>
  );
}
