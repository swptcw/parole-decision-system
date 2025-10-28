// App.jsx
import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Gavel, ShieldAlert, Award, User } from "lucide-react";

function Segmented({ value, onChange }) {
  return (
    <div className="segmented" role="tablist" aria-label="Decision Mode">
      <button
        type="button"
        className={`seg ${value === "sanction" ? "active" : ""}`}
        onClick={() => onChange("sanction")}
        role="tab"
        aria-selected={value === "sanction"}
      >
        Sanction
      </button>
      <button
        type="button"
        className={`seg ${value === "reward" ? "active" : ""}`}
        onClick={() => onChange("reward")}
        role="tab"
        aria-selected={value === "reward"}
      >
        Reward
      </button>
    </div>
  );
}

function DecisionCard({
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
        note: `${matchedStreak} straight on-time check-ins.`,
        recommendedBenefit: matchedStreak >= 30 ? "Reduce random check-ins by 2." : "Reduce random check-ins by 1.",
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
        note: `${matchedService} community service hours completed.`,
        recommendedBenefit: matchedService >= 80 ? "Waive next 4 service hours." : "Waive next 2 service hours.",
        confirmDisclosure: false,
      }));
      setAutoSuggested(true);
      return;
    }
    setAutoSuggested(false);
  }, [streakOnTimeDays, serviceCompletedHours, milestones]);

  const detentionGate = role === "supervisor";

  const validateSanction = (v, detentionOK) => {
    if (!v.reasonCode || !v.policyCitation) return false;
    if (!v.confirmDisclosure || !v.confirmProportionality) return false;
    if (v.consequence === "extra_service") return !!v.hours && v.hours > 0 && !!v.deadlineDays;
    if (v.consequence === "detention_request")
      return detentionOK && !!v.justification && v.justification.trim().length >= 20;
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
    await onSubmit?.({
      mode,
      sanction: mode === "sanction" ? sanction : undefined,
      reward: mode === "reward" ? reward : undefined,
      autoSuggested,
    });
  }

  const consequenceDisabled = (type) => {
    if (type === "detention_request" && !detentionGate) return true;
    return false;
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">
          {mode === "sanction" ? <ShieldAlert size={18} className="icon" /> : <Award size={18} className="icon" />}
          <span>{mode === "sanction" ? "Sanction decision" : "Reward decision"}</span>
          {autoSuggested && <span className="badge badge-success">Auto-suggested</span>}
        </div>
        <div className="kicker">
          {offenderName} has <strong>{missedCountInWindow}</strong> missed check-in
          {missedCountInWindow === 1 ? "" : "s"} in the {windowLabel}.
        </div>
      </div>

      <div className="card-body stack-lg">
        <Segmented value={mode} onChange={setMode} />

        {mode === "sanction" ? (
          <div className="form-grid">
            <div className="form-group">
              <label className="label" htmlFor="consequence">Consequence type</label>
              <select
                id="consequence"
                className="select"
                value={sanction.consequence}
                onChange={(e) => updateSanction("consequence", e.target.value)}
              >
                <option value="none">No action</option>
                <option value="warning">Verbal warning</option>
                <option value="extra_service">Extra community service</option>
                <option value="in_person_check">Mandatory in-person check-in</option>
                <option value="detention_request" disabled={consequenceDisabled("detention_request")}>
                  Detention request {!detentionGate && "(supervisor only)"}
                </option>
              </select>
            </div>

            {sanction.consequence === "extra_service" && (
              <div className="card-subtle stack-md" role="region" aria-label="Extra Service Settings">
                <div className="form-group">
                  <label className="label">Service hours preset</label>
                  <div className="chips">
                    {["4", "8", "12", "custom"].map((p) => (
                      <button
                        type="button"
                        key={p}
                        className={`chip ${sanction.presetHours === p ? "active" : ""}`}
                        onClick={() => handlePresetChange(p)}
                        aria-pressed={sanction.presetHours === p}
                      >
                        {p === "custom" ? "Custom" : `${p}h`}
                      </button>
                    ))}
                  </div>
                </div>

                {sanction.presetHours === "custom" && (
                  <div className="form-group">
                    <label className="label" htmlFor="hours">Custom hours</label>
                    <input
                      id="hours"
                      type="number"
                      className="input"
                      min={1}
                      value={sanction.hours ?? ""}
                      onChange={(e) => updateSanction("hours", parseInt(e.target.value || "0", 10))}
                      placeholder="Enter hours"
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="label" htmlFor="deadlineDays">Deadline (days)</label>
                  <input
                    id="deadlineDays"
                    type="number"
                    className="input"
                    min={1}
                    value={sanction.deadlineDays}
                    onChange={(e) => updateSanction("deadlineDays", parseInt(e.target.value || "0", 10))}
                  />
                </div>
              </div>
            )}

            {sanction.consequence === "detention_request" && (
              <div className="stack-md" role="region" aria-label="Detention Request Details">
                <div className="alert alert-danger" role="alert">
                  <AlertCircle size={20} />
                  <div>
                    <strong>Supervisor action required.</strong>
                    <div className="small">
                      Submits a violation packet and notifies leadership. Include the applicable rule and a clear
                      justification (minimum 20 characters).
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label className="label" htmlFor="justification">
                    <span className="icon" style={{ gap: 6 }}>
                      <Gavel size={16} /> Supervisor justification
                    </span>
                  </label>
                  <textarea
                    id="justification"
                    className="textarea"
                    placeholder="Explain why a 24-hour detention is appropriate."
                    value={sanction.justification}
                    onChange={(e) => updateSanction("justification", e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="label" htmlFor="reason">Reason code</label>
              <input
                id="reason"
                className="input"
                value={sanction.reasonCode}
                onChange={(e) => updateSanction("reasonCode", e.target.value)}
                placeholder="e.g., RANDOM_CHECK"
              />
            </div>

            <div className="form-group">
              <label className="label" htmlFor="policy">Policy citation</label>
              <input
                id="policy"
                className="input"
                value={sanction.policyCitation}
                onChange={(e) => updateSanction("policyCitation", e.target.value)}
                placeholder="e.g., PD/POP-3.x"
              />
            </div>

            <div className="form-group">
              <label className="label" htmlFor="notes">Notes (optional)</label>
              <textarea
                id="notes"
                className="textarea"
                value={sanction.notes}
                onChange={(e) => updateSanction("notes", e.target.value)}
                placeholder="Additional context…"
              />
            </div>

            <div className="card-subtle stack-sm" role="group" aria-label="Compliance Confirmations">
              <label className="label">
                <input
                  type="checkbox"
                  checked={sanction.confirmDisclosure}
                  onChange={(e) => updateSanction("confirmDisclosure", e.target.checked)}
                  style={{ marginRight: 8 }}
                />
                Confirmed disclosure to client
              </label>
              <label className="label">
                <input
                  type="checkbox"
                  checked={sanction.confirmProportionality}
                  onChange={(e) => updateSanction("confirmProportionality", e.target.checked)}
                  style={{ marginRight: 8 }}
                />
                Confirmed proportionality
              </label>
            </div>
          </div>
        ) : (
          <div className="form-grid">
            <div className="form-group">
              <label className="label" htmlFor="rewardType">Reward type</label>
              <select
                id="rewardType"
                className="select"
                value={reward.rewardType}
                onChange={(e) => updateReward("rewardType", e.target.value)}
              >
                <option value="compliance_streak">Compliance streak</option>
                <option value="community_service_milestone">Community service milestone</option>
                <option value="program_completion">Program completion</option>
                <option value="officer_commendation">Officer commendation</option>
                <option value="trust_privilege_recommendation">Trust privilege recommendation</option>
              </select>
            </div>

            <div className="form-group">
              <label className="label" htmlFor="achievement">Achievement code</label>
              <input
                id="achievement"
                className="input"
                value={reward.achievementCode}
                onChange={(e) => updateReward("achievementCode", e.target.value)}
                placeholder="e.g., STREAK_10"
              />
            </div>

            <div className="form-group">
              <label className="label" htmlFor="points">Points</label>
              <input
                id="points"
                type="number"
                className="input"
                min={0}
                value={reward.points ?? ""}
                onChange={(e) => updateReward("points", parseInt(e.target.value || "0", 10))}
              />
            </div>

            <div className="form-group">
              <label className="label" htmlFor="note">Note</label>
              <textarea
                id="note"
                className="textarea"
                value={reward.note}
                onChange={(e) => updateReward("note", e.target.value)}
                placeholder="Achievement description…"
              />
            </div>

            <div className="form-group">
              <label className="label" htmlFor="benefit">Recommended benefit</label>
              <input
                id="benefit"
                className="input"
                value={reward.recommendedBenefit}
                onChange={(e) => updateReward("recommendedBenefit", e.target.value)}
                placeholder="e.g., Reduce random check-ins by 1"
              />
            </div>

            <div className="form-group">
              <label className="label" htmlFor="policyReward">Policy citation (optional)</label>
              <input
                id="policyReward"
                className="input"
                value={reward.policyCitation ?? ""}
                onChange={(e) => updateReward("policyCitation", e.target.value)}
                placeholder="e.g., PD/POP-3.2.35"
              />
            </div>

            <div className="card-subtle">
              <label className="label">
                <input
                  type="checkbox"
                  checked={reward.confirmDisclosure}
                  onChange={(e) => updateReward("confirmDisclosure", e.target.checked)}
                  style={{ marginRight: 8 }}
                />
                Confirmed disclosure to client
              </label>
            </div>
          </div>
        )}
      </div>

      <div className="card-footer">
        <button className="btn btn-outline" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit} disabled={!canSubmit}>
          {canSubmit ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          Submit {mode === "sanction" ? "sanction" : "reward"}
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
      modeDefault: "sanction",
    },
    streak: {
      offenderName: "Jane Doe",
      missedCountInWindow: 0,
      streakOnTimeDays: 30,
      serviceCompletedHours: 0,
      modeDefault: "reward",
    },
    service: {
      offenderName: "Mike Johnson",
      missedCountInWindow: 1,
      streakOnTimeDays: 0,
      serviceCompletedHours: 80,
      modeDefault: "reward",
    },
  };

  const currentScenario = scenarios[scenario];

  function handleSubmit(payload) {
    setSubmitted(payload);
    setTimeout(() => setSubmitted(null), 5000);
  }

  return (
    <div style={{ minHeight: "100%", display: "grid", alignItems: "start" }}>
      <div className="container stack-lg">
        <div className="hero">
          <h1>Parole Decision Management System</h1>
          <p>A demonstration of sanction and reward decision workflows</p>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <User size={18} /> Demo controls
            </div>
          </div>
          <div className="card-body">
            <div className="controls-grid">
              <div className="form-group">
                <label className="label" htmlFor="role">Your role</label>
                <select
                  id="role"
                  className="select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="officer">Officer</option>
                  <option value="supervisor">Supervisor (can request detention)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="label" htmlFor="scenario">Scenario</label>
                <select
                  id="scenario"
                  className="select"
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value)}
                >
                  <option value="missed">Missed check-ins (3 in 30 days)</option>
                  <option value="streak">30-day compliance streak</option>
                  <option value="service">80 hours service completed</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {submitted && (
          <div className="card" role="status" aria-live="polite">
            <div className="card-body stack-md">
              <div className="alert alert-note">
                <CheckCircle2 size={20} />
                <div>
                  <strong>{submitted.mode === "sanction" ? "Sanction" : "Reward"} submitted.</strong>
                  <div className="small">The decision payload is shown below.</div>
                </div>
              </div>
              <pre
                style={{
                  margin: 0,
                  background: "#fff",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  padding: 12,
                  overflow: "auto",
                  fontSize: 12,
                }}
              >
                {JSON.stringify(submitted, null, 2)}
              </pre>
            </div>
          </div>
        )}

        <DecisionCard
          key={`${role}-${scenario}`}
          role={role}
          {...currentScenario}
          onSubmit={handleSubmit}
          onCancel={() => alert("Cancelled")}
        />

        <div className="card">
          <div className="card-header">
            <div className="card-title">About this system</div>
          </div>
          <div className="card-body stack-md small" style={{ color: "var(--muted)" }}>
            <div><strong>Sanctions:</strong> For policy violations, with graduated consequences from warnings to detention requests</div>
            <div><strong>Rewards:</strong> For positive behavior, recognizing milestones and encouraging compliance</div>
            <div><strong>Auto-suggestions:</strong> Detects milestones (e.g., 30‑day streaks) and offers suggested rewards</div>
            <div><strong>Role-based access:</strong> Detention requests require supervisor authority</div>
            <div><strong>Compliance checks:</strong> Confirmations for disclosure and proportionality</div>
          </div>
        </div>
      </div>
    </div>
  );
}
