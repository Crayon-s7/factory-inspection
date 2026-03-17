"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Archive, LoaderCircle, Plus, Save, Trash2, Upload, FileImage, CheckCircle2, AlertCircle } from "lucide-react";

import { api, ApiError, resolveApiAssetUrl } from "@/lib/api/client";
import type { QualityRule, RuleCreatePayload, RuleExample, RuleStatus, RuleUpdatePayload } from "@/lib/api/types";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type RuleFormState = {
  name: string;
  code: string;
  description: string;
  inspection_prompt: string;
  status: RuleStatus;
};

const EMPTY_RULE_FORM: RuleFormState = {
  name: "",
  code: "",
  description: "",
  inspection_prompt: "",
  status: "draft",
};

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "请求失败，请稍后重试";
}

function badgeForStatus(status: RuleStatus) {
  if (status === "active") {
    return "success" as const;
  }
  if (status === "archived") {
    return "danger" as const;
  }
  return "warning" as const;
}

function toRuleForm(rule: QualityRule): RuleFormState {
  return {
    name: rule.name,
    code: rule.code,
    description: rule.description,
    inspection_prompt: rule.inspection_prompt,
    status: rule.status,
  };
}

type ExampleEditorProps = {
  example: RuleExample;
  ruleId: number;
  onMutated: (rule: QualityRule) => void;
  onError: (message: string) => void;
};

function ExampleEditor({ example, ruleId, onMutated, onError }: ExampleEditorProps) {
  const [previewUrl, setPreviewUrl] = useState(resolveApiAssetUrl(example.image_url));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [enabled, setEnabled] = useState(example.enabled);

  useEffect(() => {
    setPreviewUrl(resolveApiAssetUrl(example.image_url));
    setEnabled(example.enabled);
  }, [example.enabled, example.id, example.image_url]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    onError("");
    try {
      const form = event.currentTarget;
      const formData = new FormData();
      const sortOrder = (form.elements.namedItem("sort_order") as HTMLInputElement).value;
      const expectedVerdict = (form.elements.namedItem("expected_verdict") as HTMLSelectElement).value;
      const expectedDefectType = (form.elements.namedItem("expected_defect_type") as HTMLInputElement).value;
      const expectedSeverity = (form.elements.namedItem("expected_severity") as HTMLSelectElement).value;
      const expectedReason = (form.elements.namedItem("expected_reason") as HTMLTextAreaElement).value;
      const image = (form.elements.namedItem("image") as HTMLInputElement).files?.[0];

      formData.append("sort_order", sortOrder);
      formData.append("enabled", String(enabled));
      formData.append("expected_verdict", expectedVerdict);
      formData.append("expected_defect_type", expectedDefectType);
      formData.append("expected_severity", expectedSeverity);
      formData.append("expected_reason", expectedReason);
      if (image) {
        formData.append("image", image);
      }

      const updatedRule = await api.updateRuleExample(ruleId, example.id, formData);
      onMutated(updatedRule);
    } catch (saveError) {
      onError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    onError("");
    try {
      await api.deleteRuleExample(ruleId, example.id);
      const refreshed = await api.listRules();
      const nextRule = refreshed.find((item) => item.id === ruleId);
      if (nextRule) {
        onMutated(nextRule);
      }
    } catch (deleteError) {
      onError(errorMessage(deleteError));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form className="animate-in space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-4 transition-all duration-300 hover:border-[var(--color-border-strong)]" onSubmit={handleSave}>
      <div className="grid gap-4 lg:grid-cols-[160px_minmax(0,1fr)]">
        {/* 图片区域 */}
        <div className="space-y-3">
          <div className="relative h-36 w-full overflow-hidden rounded-xl">
            <img alt="规则示例" className="h-full w-full object-cover" src={previewUrl} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
            <div className="absolute bottom-2 left-2">
              <Badge variant={example.expected_verdict === "pass" ? "success" : "danger"} className="text-[0.65rem]">
                {example.expected_verdict === "pass" ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                {example.expected_verdict}
              </Badge>
            </div>
          </div>
          <Input
            accept="image/png,image/jpeg,image/webp"
            name="image"
            type="file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) {
                setPreviewUrl(resolveApiAssetUrl(example.image_url));
                return;
              }
              const url = URL.createObjectURL(file);
              setPreviewUrl(url);
            }}
          />
        </div>

        {/* 表单区域 */}
        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`example-order-${example.id}`} className="data-label">排序</Label>
              <Input defaultValue={example.sort_order} id={`example-order-${example.id}`} name="sort_order" type="number" />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`example-verdict-${example.id}`} className="data-label">期望结论</Label>
              <Select defaultValue={example.expected_verdict} id={`example-verdict-${example.id}`} name="expected_verdict">
                <option value="pass">合格</option>
                <option value="fail">不合格</option>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`example-defect-${example.id}`} className="data-label">缺陷类型</Label>
              <Input
                defaultValue={example.expected_defect_type ?? ""}
                id={`example-defect-${example.id}`}
                name="expected_defect_type"
                placeholder="例如: 划痕 / 偏移 / 漏焊"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`example-severity-${example.id}`} className="data-label">严重度</Label>
              <Select defaultValue={example.expected_severity} id={`example-severity-${example.id}`} name="expected_severity">
                <option value="none">none</option>
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`example-reason-${example.id}`} className="data-label">期望原因</Label>
            <Textarea
              defaultValue={example.expected_reason}
              id={`example-reason-${example.id}`}
              name="expected_reason"
              rows={2}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="flex items-center gap-3 text-sm text-[var(--color-muted)] transition-colors hover:text-[var(--color-ink)]">
              <Switch checked={enabled} onCheckedChange={setEnabled} />
              <span className={enabled ? "text-[var(--color-signal)] font-medium" : ""}>启用该示例</span>
            </label>
            <div className="flex gap-3">
              <Button disabled={saving} size="sm" variant="outline">
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                保存示例
              </Button>
              <Button disabled={deleting} onClick={handleDelete} size="sm" type="button" variant="danger">
                {deleting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                删除
              </Button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

export function RulesWorkbench() {
  const [rules, setRules] = useState<QualityRule[]>([]);
  const [selectedRuleId, setSelectedRuleId] = useState<number | null>(null);
  const [form, setForm] = useState<RuleFormState>(EMPTY_RULE_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exampleUploading, setExampleUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newExampleEnabled, setNewExampleEnabled] = useState(true);
  const selectedRuleIdRef = useRef<number | null>(null);

  useEffect(() => {
    selectedRuleIdRef.current = selectedRuleId;
  }, [selectedRuleId]);

  const selectedRule = useMemo(
    () => rules.find((item) => item.id === selectedRuleId) ?? null,
    [rules, selectedRuleId],
  );
  const selectedExamples = selectedRule?.examples ?? [];

  const loadRules = useCallback(async (targetRuleId?: number | null) => {
    setLoading(true);
    try {
      const payload = await api.listRules();
      setRules(payload);
      const resolvedRuleId = targetRuleId ?? selectedRuleIdRef.current ?? payload[0]?.id ?? null;
      setSelectedRuleId(resolvedRuleId);
      const resolvedRule = payload.find((item) => item.id === resolvedRuleId);
      setForm(resolvedRule ? toRuleForm(resolvedRule) : EMPTY_RULE_FORM);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  async function handleSaveRule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload: RuleCreatePayload = {
        name: form.name,
        code: form.code,
        description: form.description,
        inspection_prompt: form.inspection_prompt,
        status: form.status,
      };

      const savedRule = selectedRuleId
        ? await api.updateRule(selectedRuleId, payload as RuleUpdatePayload)
        : await api.createRule(payload);

      await loadRules(savedRule.id);
      setSuccess("规则已保存");
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleAddExample(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRuleId) {
      setError("请先创建或选择一条规则");
      return;
    }

    const formElement = event.currentTarget;
    const file = (formElement.elements.namedItem("image") as HTMLInputElement).files?.[0];
    if (!file) {
      setError("请先选择示例图片");
      return;
    }

    setExampleUploading(true);
    setError("");
    setSuccess("");
    try {
      const formData = new FormData(formElement);
      formData.set("enabled", String(newExampleEnabled));
      formData.set("image", file);
      const updatedRule = await api.createRuleExample(selectedRuleId, formData);
      await loadRules(updatedRule.id);
      formElement.reset();
      setNewExampleEnabled(true);
      setSuccess("规则示例已新增");
    } catch (uploadError) {
      setError(errorMessage(uploadError));
    } finally {
      setExampleUploading(false);
    }
  }

  return (
    <div className="data-grid">
      {/* 左侧：规则列表 */}
      <Card className="animate-in animate-in-delay-1 lg:sticky lg:top-6 lg:h-fit">
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Badge variant="accent">规则库</Badge>
              <CardTitle className="mt-3">质检规则列表</CardTitle>
            </div>
            <Button
              onClick={() => {
                setSelectedRuleId(null);
                setForm(EMPTY_RULE_FORM);
                setSuccess("");
                setError("");
              }}
              size="sm"
              variant="accent"
            >
              <Plus className="h-4 w-4" />
              新建规则
            </Button>
          </div>
          <CardDescription>管理员在这里维护规则、提示词和图文 few-shot 示例。</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {loading ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] px-4 py-10 text-sm text-[var(--color-muted)]">
                <LoaderCircle className="mb-2 h-6 w-6 animate-spin" />
                正在加载规则...
              </div>
            ) : null}
            {!loading && rules.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-border)] px-4 py-8 text-center text-sm text-[var(--color-muted)]">
                还没有规则，先创建一条草稿。
              </div>
            ) : null}
            {rules.map((rule, index) => (
              <button
                key={rule.id}
                className={`list-item-interactive w-full rounded-xl border p-4 text-left ${
                  selectedRuleId === rule.id
                    ? "active border-[var(--color-accent)]/40 bg-[var(--color-accent-muted)]"
                    : "border-[var(--color-border)] bg-[var(--color-surface-strong)] hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                }`}
                onClick={() => {
                  setSelectedRuleId(rule.id);
                  setForm(toRuleForm(rule));
                  setError("");
                  setSuccess("");
                }}
                type="button"
                style={{ animationDelay: `${index * 0.03}s` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Badge variant={badgeForStatus(rule.status)}>{rule.status}</Badge>
                  <span className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">
                    {rule.code}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-[var(--color-ink)]">{rule.name}</h3>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--color-muted)]">
                  {rule.description || "暂无规则说明"}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs text-[var(--color-muted-soft)]">
                  <span className="flex items-center gap-1.5">
                    <FileImage className="h-3.5 w-3.5" />
                    {(rule.examples ?? []).length} 个示例
                  </span>
                  <span className="font-mono">{formatDateTime(rule.updated_at)}</span>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 右侧：规则编辑 */}
      <div className="space-y-6">
        {/* 规则表单 */}
        <Card className="animate-in animate-in-delay-2">
          <CardHeader>
            <Badge variant={selectedRule ? badgeForStatus(selectedRule.status) : "neutral"}>
              {selectedRule ? selectedRule.status : "新规则"}
            </Badge>
            <CardTitle>{selectedRule ? "编辑规则" : "创建规则"}</CardTitle>
            <CardDescription>规则字段保存后即可在下方继续新增图文示例。</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSaveRule}>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="rule-name" className="data-label">规则名称</Label>
                  <Input
                    id="rule-name"
                    placeholder="例如：外壳划痕检测"
                    value={form.name}
                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rule-code" className="data-label">规则编码</Label>
                  <Input
                    id="rule-code"
                    placeholder="例如：SHELL_SCRATCH_001"
                    value={form.code}
                    onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rule-status" className="data-label">规则状态</Label>
                <Select
                  id="rule-status"
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, status: event.target.value as RuleStatus }))
                  }
                >
                  <option value="draft">草稿 (draft)</option>
                  <option value="active">启用 (active)</option>
                  <option value="archived">归档 (archived)</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rule-description" className="data-label">规则说明</Label>
                <Textarea
                  id="rule-description"
                  placeholder="描述该规则适用的工位、部件、判定标准。"
                  rows={3}
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rule-prompt" className="data-label">质检提示</Label>
                <Textarea
                  id="rule-prompt"
                  placeholder="告诉模型需要重点关注的缺陷、合格标准和输出注意事项。"
                  rows={4}
                  value={form.inspection_prompt}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, inspection_prompt: event.target.value }))
                  }
                />
              </div>

              {/* 状态提示 */}
              {error ? (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--color-danger)]/30 bg-[var(--color-danger-muted)] px-4 py-3 text-sm text-[var(--color-danger)]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              ) : null}
              {success ? (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--color-signal)]/30 bg-[var(--color-signal-muted)] px-4 py-3 text-sm text-[var(--color-signal)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {success}
                </div>
              ) : null}

              {/* 操作按钮 */}
              <div className="flex flex-wrap gap-3">
                <Button disabled={saving} variant="accent">
                  {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  保存规则
                </Button>
                {selectedRule ? (
                  <Button
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        status: current.status === "archived" ? "draft" : "archived",
                      }))
                    }
                    type="button"
                    variant="outline"
                  >
                    <Archive className="h-4 w-4" />
                    {form.status === "archived" ? "恢复为草稿" : "切到归档"}
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Few-shot 示例配置 */}
        <Card className="animate-in animate-in-delay-3">
          <CardHeader>
            <Badge variant="neutral">Few-shot 示例</Badge>
            <CardTitle>图文示例配置</CardTitle>
            <CardDescription>
              每条规则可配置多条示例。质检时后端会自动挑选已启用且排序靠前的最多 3 条示例。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* 新增示例表单 */}
            <form className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-5 transition-all duration-300 hover:border-[var(--color-border-strong)]" onSubmit={handleAddExample}>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="new-example-image" className="data-label">示例图片</Label>
                  <Input
                    accept="image/png,image/jpeg,image/webp"
                    disabled={!selectedRuleId}
                    id="new-example-image"
                    name="image"
                    type="file"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-example-order" className="data-label">排序</Label>
                  <Input defaultValue={0} disabled={!selectedRuleId} id="new-example-order" name="sort_order" type="number" />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="new-example-verdict" className="data-label">期望结论</Label>
                  <Select defaultValue="pass" disabled={!selectedRuleId} id="new-example-verdict" name="expected_verdict">
                    <option value="pass">合格</option>
                    <option value="fail">不合格</option>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-example-severity" className="data-label">严重度</Label>
                  <Select defaultValue="none" disabled={!selectedRuleId} id="new-example-severity" name="expected_severity">
                    <option value="none">none</option>
                    <option value="low">low</option>
                    <option value="medium">medium</option>
                    <option value="high">high</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-example-defect" className="data-label">缺陷类型</Label>
                <Input
                  disabled={!selectedRuleId}
                  id="new-example-defect"
                  name="expected_defect_type"
                  placeholder="无缺陷时可以留空"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-example-reason" className="data-label">期望原因</Label>
                <Textarea
                  disabled={!selectedRuleId}
                  id="new-example-reason"
                  name="expected_reason"
                  placeholder="描述为什么该示例应当判定为合格或不合格。"
                  rows={3}
                />
              </div>

              <label className="flex items-center gap-3 text-sm text-[var(--color-muted)] transition-colors hover:text-[var(--color-ink)]">
                <Switch checked={newExampleEnabled} disabled={!selectedRuleId} onCheckedChange={setNewExampleEnabled} />
                <span className={newExampleEnabled ? "text-[var(--color-signal)] font-medium" : ""}>启用该示例</span>
              </label>

              <Button disabled={exampleUploading || !selectedRuleId} variant="outline">
                {exampleUploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                新增示例
              </Button>
            </form>

            {/* 示例列表 */}
            {selectedRule && selectedExamples.length ? (
              <div className="space-y-4">
                {selectedExamples.map((example, index) => (
                  <div key={example.id} style={{ animationDelay: `${index * 0.1}s` }}>
                    <ExampleEditor
                      example={example}
                      onError={setError}
                      onMutated={(updatedRule) => {
                        setRules((current) => current.map((item) => (item.id === updatedRule.id ? updatedRule : item)));
                        setSelectedRuleId(updatedRule.id);
                        setForm(toRuleForm(updatedRule));
                        setSuccess("规则示例已更新");
                        setError("");
                      }}
                      ruleId={selectedRule.id}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-strong)]">
                  <FileImage className="h-6 w-6 text-[var(--color-muted-soft)]" />
                </div>
                <p className="text-sm font-medium text-[var(--color-muted)]">
                  {selectedRule ? "当前规则还没有示例" : "先创建或选择规则"}
                </p>
                <p className="mt-1 text-xs text-[var(--color-muted-soft)]">
                  {selectedRule ? "先上传一张参考图来配置 few-shot 示例。" : "选择左侧列表中的规则或创建新规则。"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
