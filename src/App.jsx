import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Gavel, ShieldAlert, Award, User } from "lucide-react";

function DecisionCard({
  modeDefault = "sanction",
  role = "officer",import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { AlertCircle, CheckCircle2, Gavel, Timer, ShieldAlert, Award } from "lucide-react";
import { cn } from "@/lib/utils";

export type Role = "officer" | "supervisor";
export type Mode = "sanction" | "reward";
export type ConsequenceType = "none" | "warning" | "extra_service" | "in_person_check" | "detention_request";
export type RewardType = "compliance_streak" | "community_service_milestone" | "program_completion" | "officer_commendation" | "trust_privilege_recommendation";

export interface SanctionFormValues {
  consequence: ConsequenceType;
  hours?: number;
  presetHours?: "4" | "8" | "12" | "custom";
  reasonCode: string;
  policyCitation: string;
  notes?: string;
  deadlineDays?: number;
  justification?: string;
  confirmDisclosure: boolean;
  confirmProportionality: boolean;
}

export interface RewardFormValues {
  rewardType: RewardType;
  achievementCode: string;
  policyCitation?: string;
  points?: number;
  note?: string;
  recommendedBenefit?: string;
  confirmDisclosure: boolean;
}

export interface DecisionCardProps {
  modeDefault?: Mode;
  role?: Role;
  offenderName?: string;
  missedCountInWindow?: number;
  windowLabel?: string;
  defaultHours?: number;
  defaultPolicyCitation?: string;
  defaultReasonCode?: string;
  streakOnTimeDays?: number;
  serviceCompletedHours?: number;
  milestones?: { streakDays: number[]; serviceHours: number[] };
  onSubmit?: (payload: { mode: Mode; sanction?: SanctionFormValues; reward?: RewardFormValues; autoSuggested?: boolean }) => Promise<void> | void;
  onCancel?: () => void;
}

function validateSanction(v: SanctionFormValues, detentionGate: boolean) {
  if (!v.reasonCode || !v.policyCitation) return false;
  if (!v.confirmDisclosure || !v.confirmProportionality) return false;
  if (v.consequence === "extra_service") return !!v.hours && v.hours > 0 && !!v.deadlineDays;
  if (v.consequence === "detention_request") return detentionGate && !!v.justification && v.justification.trim().length >= 20;
  return true;
}

function validateReward(v: RewardFormValues) {
  if (!v.achievementCode || !v.rewardType) return false;
  if (!v.confirmDisclosure) return false;
  return true;
}

export default function DecisionCard({
  modeDefault = "sanction",
  role = "officer",
  offenderName = "Client",
  missedCountInWindow = 0,
  windowLabel = "last 30 days",
  defaultHours = 8,
  defaultPolicyCitation = "PD/POP-3.x",
  defaultReasonCode = "RANDOM_CHECK",
  streakOnTimeDays = 0,
  serviceCompletedHours = 0,
  milestones = { streakDays: [10, 30], serviceHours: [40, 80] },
  onSubmit,
  onCancel,
}: DecisionCardProps) {
  const [mode, setMode] = useState<Mode>(modeDefault);
  const [sanction, setSanction] = useState<SanctionFormValues>({
    consequence: "extra_service",
    presetHours: "8",
    hours: defaultHours,
    reasonCode: defaultReasonCode,
    policyCitation: defaultPolicyCitation,
    notes: "",
    deadlineDays: 14,
    justification: "",
    confirmDisclosure: false,
    confirmProportionality: false,
  });
  const [reward, setReward] = useState<RewardFormValues>({
    rewardType: "compliance_streak",
    achievementCode: "STREAK_10",
    policyCitation: "PD/POP-3.2.35",
    points: 10,
    note: "10 straight on-time check-ins",
    recommendedBenefit: "Reduce next month's random check-ins by 1",
    confirmDisclosure: false,
  });
  const [autoSuggested, setAutoSuggested] = useState<boolean>(false);

  useEffect(() => {
    const matchedStreak = milestones.streakDays.find((d) => streakOnTimeDays === d);
    if (matchedStreak) {
      setMode("reward");
      setReward((prev) => ({
        ...prev,
        rewardType: "compliance_streak",
        achievementCode: `STREAK_${matchedStreak}`,
        points: matchedStreak >= 30 ? 20 : 10,
        note: `${matchedStreak} straight on-time check-ins!`,
        recommendedBenefit: matchedStreak >= 30 ? "Reduce random check-ins by 2!" : "Reduce random check-ins by 1!",
        confirmDisclosure: false,
      }));
      setAutoSuggested(true);
      return;
    }
    const matchedService = milestones.serviceHours.find((h) => serviceCompletedHours === h);
    if (matchedService) {
      setMode("reward");
      setReward((prev) => ({
        ...prev,
        rewardType: "community_service_milestone",
        achievementCode: `SERVICE_${matchedService}HRS`,
        points: matchedService >= 80 ? 20 : 10,
        note: `${matchedService} community service hours completed!`,
        recommendedBenefit: matchedService >= 80 ? "Waive next 4 service hours!" : "Waive next 2 service hours!",
        confirmDisclosure: false,
      }));
      setAutoSuggested(true);
      return;
    }
    setAutoSuggested(false);
  }, [streakOnTimeDays, serviceCompletedHours, milestones]);

  const detentionGate = role === "supervisor";

  const canSubmit = useMemo(() => {
    if (mode === "sanction") return validateSanction(sanction, detentionGate);
    return validateReward(reward);
  }, [mode, sanction, reward, detentionGate]);

  function updateSanction<K extends keyof SanctionFormValues>(key: K, v: SanctionFormValues[K]) {
    setSanction((prev) => ({ ...prev, [key]: v }));
  }
  function updateReward<K extends keyof RewardFormValues>(key: K, v: RewardFormValues[K]) {
    setReward((prev) => ({ ...prev, [key]: v }));
  }
  function handlePresetChange(preset: "4" | "8" | "12" | "custom") {
    updateSanction("presetHours", preset);
    if (preset !== "custom") updateSanction("hours", parseInt(preset, 10));
    else updateSanction("hours", undefined);
  }

  async function handleSubmit() {
    if (!canSubmit) return;
    await onSubmit?.({ mode, sanction: mode === "sanction" ? sanction : undefined, reward: mode === "reward" ? reward : undefined, autoSuggested });
  }

  const consequenceDisabled = (type: ConsequenceType) => {
    if (type === "detention_request" && !detentionGate) return true;
    return false;
  };

  return (
    <Card className="max-w-3xl mx-auto shadow-lg border-0 rounded-2xl">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-xl">
          {mode === "sanction" ? <ShieldAlert className="h-5 w-5" /> : <Award className="h-5 w-5" />}
          {mode === "sanction" ? "Sanction decision!" : "Reward decision!"}
          {autoSuggested && (
            <span className="ml-2 text-xs rounded-full px-2 py-0.5 bg-emerald-500/10 text-emerald-700 border border-emerald-500/30">Auto‑suggested!</span>
          )}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {offenderName} has <span className="font-medium">{missedCountInWindow}</span> missed check-in{missedCountInWindow === 1 ? "" : "s"} in the {windowLabel}!
        </p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-muted p-1">
          <Button variant={mode === "sanction" ? "default" : "ghost"} className="h-9" onClick={() => setMode("sanction")}>Sanction!</Button>
          <Button variant={mode === "reward" ? "default" : "ghost"} className="h-9" onClick={() => setMode("reward")}>Reward!</Button>
        </div>
      </CardHeader>

      <CardContent className="grid gap-6">
        {mode === "sanction" ? (
          <>
            {sanction.consequence === "detention_request" && (
              <div className={cn("grid gap-2 p-4 rounded-xl border", detentionGate ? "border-destructive/40" : "opacity-60")}> 
                <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-destructive">
                  <AlertCircle className="h-5 w-5 mt-0.5" />
                  <div>
                    <div className="font-medium">Supervisor action: Detention request!!!</div>
                    <div className="text-sm">Creates a violation packet and alerts leadership!!! Include rule number and a justification of at least 20 characters!!!</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-destructive">
                  <Gavel className="h-5 w-5" />
                  <span className="font-medium">Supervisor justification (required)!!!</span>
                </div>
                <Textarea placeholder="Explain why a 24-hour detention is appropriate!!!" value={sanction.justification} onChange={(e) => updateSanction("justification", e.target.value)} />
              </div>
            )}
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

  offenderName = "Client",
  missedCountInWindow = 0,
  windowLabel = "last 30 days",
  defaultHours = 8,
  defaultPolicyCitation = "PD/POP-3.x",
  defaultReasonCode = "RANDOM_CHECK",
  streakOnTimeDays = 0,
  serviceCompletedHours = 0,
  milestones = { streakDays: [10, 30], serviceHours: [40, 80] },
  onSubmit,
  onCancel,
}) {
  const [mode, setMode] = useState(modeDefault);
  const [sanction, setSanction] = useState({
    consequence: "extra_service",
    presetHours: "8",
    hours: defaultHours,
    reasonCode: defaultReasonCode,
    policyCitation: defaultPolicyCitation,
    notes: "",
    deadlineDays: 14,
    justification: "",
    confirmDisclosure: false,
    confirmProportionality: false,
  });
  const [reward, setReward] = useState({
    rewardType: "compliance_streak",
    achievementCode: "STREAK_10",
    policyCitation: "PD/POP-3.2.35",
    points: 10,
    note: "10 straight on-time check-ins",
    recommendedBenefit: "Reduce next month's random check-ins by 1",
    confirmDisclosure: false,
  });
  const [autoSuggested, setAutoSuggested] = useState(false);

  useEffect(() => {
    const matchedStreak = milestones.streakDays.find((d) => streakOnTimeDays === d);
    if (matchedStreak) {
      setMode("reward");
      setReward((prev) => ({
        ...prev,
        rewardType: "compliance_streak",
        achievementCode: `STREAK_${matchedStreak}`,
        points: matchedStreak >= 30 ? 20 : 10,
        note: `${matchedStreak} straight on-time check-ins!`,
        recommendedBenefit: matchedStreak >= 30 ? "Reduce random check-ins by 2!" : "Reduce random check-ins by 1!",
        confirmDisclosure: false,
      }));
      setAutoSuggested(true);
      return;
    }
    const matchedService = milestones.serviceHours.find((h) => serviceCompletedHours === h);
    if (matchedService) {
      setMode("reward");
      setReward((prev) => ({
        ...prev,
        rewardType: "community_service_milestone",
        achievementCode: `SERVICE_${matchedService}HRS`,
        points: matchedService >= 80 ? 20 : 10,
        note: `${matchedService} community service hours completed!`,
        recommendedBenefit: matchedService >= 80 ? "Waive next 4 service hours!" : "Waive next 2 service hours!",
        confirmDisclosure: false,
      }));
      setAutoSuggested(true);
      return;
    }
    setAutoSuggested(false);
  }, [streakOnTimeDays, serviceCompletedHours, milestones]);

  const detentionGate = role === "supervisor";

  const validateSanction = (v, detentionGate) => {
    if (!v.reasonCode || !v.policyCitation) return false;
    if (!v.confirmDisclosure || !v.confirmProportionality) return false;
    if (v.consequence === "extra_service") return !!v.hours && v.hours > 0 && !!v.deadlineDays;
    if (v.consequence === "detention_request") return detentionGate && !!v.justification && v.justification.trim().length >= 20;
    return true;
  };

  const validateReward = (v) => {
    if (!v.achievementCode || !v.rewardType) return false;
    if (!v.confirmDisclosure) return false;
    return true;
  };

  const canSubmit = useMemo(() => {
    if (mode === "sanction") return validateSanction(sanction, detentionGate);
    return validateReward(reward);
  }, [mode, sanction, reward, detentionGate]);

  function updateSanction(key, v) {
    setSanction((prev) => ({ ...prev, [key]: v }));
  }
  function updateReward(key, v) {
    setReward((prev) => ({ ...prev, [key]: v }));
  }
  function handlePresetChange(preset) {
    updateSanction("presetHours", preset);
    if (preset !== "custom") updateSanction("hours", parseInt(preset, 10));
    else updateSanction("hours", undefined);
  }

  async function handleSubmit() {
    if (!canSubmit) return;
    await onSubmit?.({ mode, sanction: mode === "sanction" ? sanction : undefined, reward: mode === "reward" ? reward : undefined, autoSuggested });
  }

  const consequenceDisabled = (type) => {
    if (type === "detention_request" && !detentionGate) return true;
    return false;
  };

  return (
    <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-2xl overflow-hidden">
      <div className="p-6 pb-2 border-b">
        <div className="flex items-center gap-2 text-xl font-semibold mb-2">
          {mode === "sanction" ? <ShieldAlert className="h-5 w-5" /> : <Award className="h-5 w-5" />}
          {mode === "sanction" ? "Sanction Decision" : "Reward Decision"}
          {autoSuggested && (
            <span className="ml-2 text-xs rounded-full px-2 py-0.5 bg-emerald-500/10 text-emerald-700 border border-emerald-500/30">Auto-suggested</span>
          )}
        </div>
        <p className="text-sm text-gray-600 mb-4">
          {offenderName} has <span className="font-medium">{missedCountInWindow}</span> missed check-in{missedCountInWindow === 1 ? "" : "s"} in the {windowLabel}
        </p>
        <div className="inline-flex items-center gap-2 rounded-xl bg-gray-100 p-1">
          <button 
            className={`h-9 px-4 rounded-lg transition-colors ${mode === "sanction" ? "bg-blue-600 text-white" : "bg-transparent text-gray-700 hover:bg-gray-200"}`}
            onClick={() => setMode("sanction")}
          >
            Sanction
          </button>
          <button 
            className={`h-9 px-4 rounded-lg transition-colors ${mode === "reward" ? "bg-blue-600 text-white" : "bg-transparent text-gray-700 hover:bg-gray-200"}`}
            onClick={() => setMode("reward")}
          >
            Reward
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {mode === "sanction" ? (
          <>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Consequence Type</label>
              <select 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={sanction.consequence} 
                onChange={(e) => updateSanction("consequence", e.target.value)}
              >
                <option value="none">No Action</option>
                <option value="warning">Verbal Warning</option>
                <option value="extra_service">Extra Community Service</option>
                <option value="in_person_check">Mandatory In-Person Check-in</option>
                <option value="detention_request" disabled={consequenceDisabled("detention_request")}>
                  Detention Request {!detentionGate && "(Supervisor Only)"}
                </option>
              </select>
            </div>

            {sanction.consequence === "extra_service" && (
              <div className="space-y-4 p-4 rounded-xl border border-orange-200 bg-orange-50">
                <label className="block text-sm font-medium text-gray-700">Service Hours Preset</label>
                <div className="flex gap-2">
                  {["4", "8", "12", "custom"].map((p) => (
                    <button
                      key={p}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        sanction.presetHours === p 
                          ? "bg-blue-600 text-white" 
                          : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
                      }`}
                      onClick={() => handlePresetChange(p)}
                    >
                      {p === "custom" ? "Custom" : `${p}h`}
                    </button>
                  ))}
                </div>
                {sanction.presetHours === "custom" && (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Custom Hours</label>
                    <input 
                      type="number" 
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      value={sanction.hours || ""} 
                      onChange={(e) => updateSanction("hours", parseInt(e.target.value) || 0)} 
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Deadline (days)</label>
                  <input 
                    type="number" 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={sanction.deadlineDays} 
                    onChange={(e) => updateSanction("deadlineDays", parseInt(e.target.value) || 0)} 
                  />
                </div>
              </div>
            )}

            {sanction.consequence === "detention_request" && (
              <div className={`space-y-2 p-4 rounded-xl border ${detentionGate ? "border-red-400" : "opacity-60"}`}> 
                <div className="flex items-start gap-2 rounded-xl border border-red-400 bg-red-50 p-3 text-red-700">
                  <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-medium">Supervisor Action: Detention Request</div>
                    <div className="text-sm">Creates a violation packet and alerts leadership. Include rule number and justification (min 20 characters)</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-red-700">
                  <Gavel className="h-5 w-5" />
                  <span className="font-medium">Supervisor Justification (required)</span>
                </div>
                <textarea 
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-24"
                  placeholder="Explain why a 24-hour detention is appropriate" 
                  value={sanction.justification} 
                  onChange={(e) => updateSanction("justification", e.target.value)} 
                />
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Reason Code</label>
              <input 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={sanction.reasonCode} 
                onChange={(e) => updateSanction("reasonCode", e.target.value)} 
                placeholder="e.g., RANDOM_CHECK" 
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Policy Citation</label>
              <input 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={sanction.policyCitation} 
                onChange={(e) => updateSanction("policyCitation", e.target.value)} 
                placeholder="e.g., PD/POP-3.x" 
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Notes (optional)</label>
              <textarea 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={sanction.notes} 
                onChange={(e) => updateSanction("notes", e.target.value)} 
                placeholder="Additional context..." 
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-gray-100">
              <label className="cursor-pointer text-sm font-medium text-gray-700">Confirmed disclosure to client</label>
              <input 
                type="checkbox" 
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                checked={sanction.confirmDisclosure} 
                onChange={(e) => updateSanction("confirmDisclosure", e.target.checked)} 
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-gray-100">
              <label className="cursor-pointer text-sm font-medium text-gray-700">Confirmed proportionality</label>
              <input 
                type="checkbox" 
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                checked={sanction.confirmProportionality} 
                onChange={(e) => updateSanction("confirmProportionality", e.target.checked)} 
              />
            </div>
          </>
        ) : (
          <>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Reward Type</label>
              <select 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={reward.rewardType} 
                onChange={(e) => updateReward("rewardType", e.target.value)}
              >
                <option value="compliance_streak">Compliance Streak</option>
                <option value="community_service_milestone">Community Service Milestone</option>
                <option value="program_completion">Program Completion</option>
                <option value="officer_commendation">Officer Commendation</option>
                <option value="trust_privilege_recommendation">Trust Privilege Recommendation</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Achievement Code</label>
              <input 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={reward.achievementCode} 
                onChange={(e) => updateReward("achievementCode", e.target.value)} 
                placeholder="e.g., STREAK_10" 
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Points</label>
              <input 
                type="number" 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={reward.points || ""} 
                onChange={(e) => updateReward("points", parseInt(e.target.value) || 0)} 
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Note</label>
              <textarea 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={reward.note} 
                onChange={(e) => updateReward("note", e.target.value)} 
                placeholder="Achievement description..." 
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Recommended Benefit</label>
              <input 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={reward.recommendedBenefit} 
                onChange={(e) => updateReward("recommendedBenefit", e.target.value)} 
                placeholder="e.g., Reduce random check-ins by 1" 
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Policy Citation (optional)</label>
              <input 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={reward.policyCitation} 
                onChange={(e) => updateReward("policyCitation", e.target.value)} 
                placeholder="e.g., PD/POP-3.2.35" 
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-gray-100">
              <label className="cursor-pointer text-sm font-medium text-gray-700">Confirmed disclosure to client</label>
              <input 
                type="checkbox" 
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                checked={reward.confirmDisclosure} 
                onChange={(e) => updateReward("confirmDisclosure", e.target.checked)} 
              />
            </div>
          </>
        )}
      </div>

      <div className="flex gap-2 justify-end p-6 border-t bg-gray-50">
        <button 
          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button 
          className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-colors ${
            canSubmit 
              ? "bg-blue-600 text-white hover:bg-blue-700" 
              : "bg-gray-300 text-gray-500 cursor-not-allowed"
          }`}
          onClick={handleSubmit} 
          disabled={!canSubmit}
        >
          {canSubmit ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          Submit {mode === "sanction" ? "Sanction" : "Reward"}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [role, setRole] = useState("officer");
  const [scenario, setScenario] = useState("missed");
  const [submitted, setSubmitted] = useState(null);

  const scenarios = {
    missed: {
      offenderName: "John Smith",
      missedCountInWindow: 3,
      streakOnTimeDays: 0,
      serviceCompletedHours: 0,
      modeDefault: "sanction"
    },
    streak: {
      offenderName: "Jane Doe",
      missedCountInWindow: 0,
      streakOnTimeDays: 30,
      serviceCompletedHours: 0,
      modeDefault: "reward"
    },
    service: {
      offenderName: "Mike Johnson",
      missedCountInWindow: 1,
      streakOnTimeDays: 0,
      serviceCompletedHours: 80,
      modeDefault: "reward"
    }
  };

  const currentScenario = scenarios[scenario];

  function handleSubmit(payload) {
    setSubmitted(payload);
    setTimeout(() => setSubmitted(null), 5000);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="text-center space-y-2 mb-8">
          <h1 className="text-4xl font-bold text-slate-900">Parole Decision Management System</h1>
          <p className="text-slate-600">A demonstration of sanction and reward decision workflows</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-2 text-lg font-semibold mb-4">
            <User className="h-5 w-5" />
            Demo Controls
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Your Role</label>
              <select 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={role} 
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="officer">Officer</option>
                <option value="supervisor">Supervisor (can request detention)</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Scenario</label>
              <select 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={scenario} 
                onChange={(e) => setScenario(e.target.value)}
              >
                <option value="missed">Missed Check-ins (3 in 30 days)</option>
                <option value="streak">30-Day Compliance Streak</option>
                <option value="service">80 Hours Service Completed</option>
              </select>
            </div>
          </div>
        </div>

        {submitted && (
          <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-green-800">
            <div className="flex items-center gap-2 font-medium mb-2">
              <CheckCircle2 className="h-5 w-5" />
              {submitted.mode === "sanction" ? "Sanction" : "Reward"} Submitted Successfully!
            </div>
            <pre className="text-xs bg-white p-3 rounded overflow-auto">
              {JSON.stringify(submitted, null, 2)}
            </pre>
          </div>
        )}

        <DecisionCard
          key={`${role}-${scenario}`}
          role={role}
          {...currentScenario}
          onSubmit={handleSubmit}
          onCancel={() => alert("Cancelled")}
        />

        <div className="bg-slate-50 rounded-2xl shadow-lg p-6 mt-8">
          <div className="text-lg font-semibold mb-4">About This System</div>
          <div className="text-sm text-slate-600 space-y-2">
            <p>This parole decision management system demonstrates a dual-path approach to supervising individuals on parole:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li><strong>Sanctions:</strong> For policy violations, with graduated consequences from warnings to detention requests</li>
              <li><strong>Rewards:</strong> For positive behavior, recognizing milestones and encouraging compliance</li>
              <li><strong>Auto-suggestions:</strong> System detects milestones (e.g., 30-day streaks) and suggests appropriate rewards</li>
              <li><strong>Role-based access:</strong> Detention requests require supervisor authority</li>
              <li><strong>Compliance checks:</strong> Required confirmations for disclosure and proportionality</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}