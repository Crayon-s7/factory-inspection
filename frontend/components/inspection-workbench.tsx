"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { startTransition, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, LoaderCircle, Microscope, Sparkles, Upload, X, ImageIcon, History, Zap } from "lucide-react";

import { api, ApiError, resolveApiAssetUrl } from "@/lib/api/client";
import type { InspectionRun, ModelOption, QualityRule } from "@/lib/api/types";
import { formatConfidence, formatDateTime, formatDurationMs } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

function verdictVariant(verdict?: string) {
  if (verdict === "pass") {
    return "success" as const;
  }
  if (verdict === "fail") {
    return "danger" as const;
  }
  return "neutral" as const;
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "请求失败，请稍后重试";
}

export function InspectionWorkbench() {
  const [models, setModels] = useState<ModelOption[]>([]);
  const [rules, setRules] = useState<QualityRule[]>([]);
  const [recentRuns, setRecentRuns] = useState<InspectionRun[]>([]);
  const [selectedRuleId, setSelectedRuleId] = useState<string>("");
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [latestRun, setLatestRun] = useState<InspectionRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>("");
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [modelPayload, rulePayload, inspectionPayload] = await Promise.all([
          api.listModels(),
          api.listRules("active"),
          api.listInspections(10),
        ]);
        if (!active) {
          return;
        }
        setModels(modelPayload);
        setRules(rulePayload);
        setRecentRuns(inspectionPayload);

        const defaultModel = modelPayload.find((item) => item.default)?.id ?? modelPayload[0]?.id ?? "";
        setSelectedModelId((current) => current || defaultModel);
        setSelectedRuleId((current) => current || String(rulePayload[0]?.id ?? ""));
      } catch (loadError) {
        if (active) {
          setError(errorMessage(loadError));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const selectedRule = useMemo(
    () => rules.find((item) => item.id === Number(selectedRuleId)) ?? null,
    [rules, selectedRuleId],
  );

  async function refreshRecentRuns() {
    const payload = await api.listInspections(10);
    setRecentRuns(payload);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!imageFile) {
      setError("请先上传待检图片");
      return;
    }
    if (!selectedRuleId || !selectedModelId) {
      setError("请先选择质检规则和模型");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("rule_id", selectedRuleId);
      formData.append("model_id", selectedModelId);
      formData.append("image", imageFile);
      const result = await api.runInspection(formData);
      setLatestRun(result);
      startTransition(() => {
        void refreshRecentRuns();
      });
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  }

  function handleDragOver(event: React.DragEvent) {
    event.preventDefault();
    setIsDragOver(true);
  }

  function handleDragLeave(event: React.DragEvent) {
    event.preventDefault();
    setIsDragOver(false);
  }

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setIsDragOver(false);
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith("image/")) {
        setImageFile(file);
      }
    }
  }

  return (
    <div className="space-y-6">
      <section className="data-grid">
        {/* 左侧：质检配置 */}
        <Card className="animate-in animate-in-delay-1 overflow-hidden">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant="accent">
                    <Zap className="h-3 w-3" />
                    单图质检
                  </Badge>
                </div>
                <CardTitle>质检工作台</CardTitle>
                <CardDescription>
                  选择已启用的质检规则与百炼模型，上传单张产品图片，输出固定结构的质检结论。
                </CardDescription>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-4 text-sm">
                <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">
                  <Sparkles className="h-4 w-4 text-[var(--color-accent)]" />
                  Few-shot 驱动
                </div>
                <p className="mt-3 max-w-xs leading-6 text-[var(--color-muted)]">
                  当前规则会自动带上最多 3 条启用中的图文示例，统一由后端拼装提示词与 JSON Schema。
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit}>
              {/* 规则与模型选择 */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="rule-select" className="data-label">质检规则</Label>
                  <Select
                    id="rule-select"
                    disabled={loading || rules.length === 0}
                    value={selectedRuleId}
                    onChange={(event) => setSelectedRuleId(event.target.value)}
                  >
                    {rules.length === 0 ? <option value="">暂无启用规则</option> : null}
                    {rules.map((rule) => (
                      <option key={rule.id} value={rule.id}>
                        {rule.name} · {rule.code}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="model-select" className="data-label">AI 模型</Label>
                  <Select
                    id="model-select"
                    disabled={loading || models.length === 0}
                    value={selectedModelId}
                    onChange={(event) => setSelectedModelId(event.target.value)}
                  >
                    {models.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {/* 规则详情展示 */}
              {selectedRule ? (
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-5 transition-all duration-300 hover:border-[var(--color-border-strong)]">
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge variant={selectedRule.status === "active" ? "success" : "neutral"}>{selectedRule.status}</Badge>
                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">
                      {selectedRule.code}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[var(--color-ink)]">{selectedRule.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">{selectedRule.description || "暂无规则说明"}</p>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-6 text-sm leading-6 text-[var(--color-muted)]">
                  暂无可用规则。先去
                  <Link className="mx-1 font-semibold text-[var(--color-accent-deep)] transition-colors hover:text-[var(--color-accent)]" href="/rules">
                    规则管理
                  </Link>
                  创建并启用至少一条规则。
                </div>
              )}

              {/* 图片上传区域 */}
              <div className="space-y-3">
                <Label htmlFor="inspection-image" className="data-label">待检图片</Label>

                {!previewUrl ? (
                  <label
                    htmlFor="inspection-image"
                    className={`upload-zone relative flex flex-col items-center justify-center gap-4 px-6 py-10 cursor-pointer ${isDragOver ? "drag-over" : ""}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[var(--color-accent-muted)] transition-transform duration-300 group-hover:scale-105">
                      <Upload className="h-7 w-7 text-[var(--color-accent)]" />
                    </div>
                    <div className="text-center pointer-events-none">
                      <p className="text-sm font-medium text-[var(--color-ink)]">拖拽图片到此处或点击上传</p>
                      <p className="mt-1 text-xs text-[var(--color-muted-soft)]">支持 PNG、JPEG、WebP 格式</p>
                    </div>
                    <input
                      id="inspection-image"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      name="image"
                      type="file"
                      onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
                    />
                  </label>
                ) : (
                  <div className="relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)]">
                    <img alt="待检图片预览" className="h-64 w-full object-cover" src={previewUrl} />
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setPreviewUrl("");
                      }}
                      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-surface)]/90 text-[var(--color-muted)] shadow-[var(--shadow)] transition-all hover:bg-[var(--color-danger-muted)] hover:text-[var(--color-danger)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* 错误提示 */}
              {error ? (
                <div className="flex items-start gap-3 rounded-xl border border-[var(--color-danger)]/30 bg-[var(--color-danger-muted)] px-4 py-3 text-sm text-[var(--color-danger)]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

              {/* 操作按钮 */}
              <div className="flex flex-wrap gap-3">
                <Button
                  disabled={submitting || loading || !selectedRuleId || !selectedModelId || !imageFile}
                  variant="accent"
                  className="animate-pulse-glow"
                >
                  {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Microscope className="h-4 w-4" />}
                  {submitting ? "质检中..." : "开始质检"}
                </Button>
                {imageFile && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setImageFile(null);
                      setPreviewUrl("");
                      setError("");
                    }}
                  >
                    <X className="h-4 w-4" />
                    清空图片
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* 右侧：质检结果 */}
        <Card className={`animate-in animate-in-delay-2 result-card ${latestRun?.result.verdict}`}>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant={verdictVariant(latestRun?.result.verdict)}>
                {latestRun?.result.verdict === "pass" ? (
                  <><CheckCircle2 className="h-3 w-3" /> PASS</>
                ) : latestRun?.result.verdict === "fail" ? (
                  <><AlertTriangle className="h-3 w-3" /> FAIL</>
                ) : (
                  "等待检测"
                )}
              </Badge>
            </div>
            <CardTitle>本次质检结果</CardTitle>
            <CardDescription>返回固定 JSON 字段，便于继续做统计、告警或下游系统对接。</CardDescription>
          </CardHeader>
          <CardContent>
            {latestRun ? (
              <div className="space-y-5">
                {/* 主要结论 */}
                <div className={`rounded-xl p-5 transition-all duration-300 ${latestRun.result.verdict === "pass" ? "bg-[var(--color-signal-muted)] border border-[var(--color-signal)]/20" : "bg-[var(--color-danger-muted)] border border-[var(--color-danger)]/20"}`}>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--color-muted)]">Verdict</p>
                      <h3 className={`mt-2 text-3xl font-bold ${latestRun.result.verdict === "pass" ? "text-[var(--color-signal)]" : "text-[var(--color-danger)]"}`}>
                        {latestRun.result.verdict === "pass" ? "合格" : "不合格"}
                      </h3>
                    </div>
                    <div className={`flex h-14 w-14 items-center justify-center rounded-full ${latestRun.result.verdict === "pass" ? "bg-[var(--color-signal)]/20" : "bg-[var(--color-danger)]/20"}`}>
                      {latestRun.result.verdict === "pass" ? (
                        <CheckCircle2 className="h-7 w-7 text-[var(--color-signal)]" />
                      ) : (
                        <AlertTriangle className="h-7 w-7 text-[var(--color-danger)]" />
                      )}
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-7 text-[var(--color-muted)]">{latestRun.result.reason}</p>
                </div>

                {/* 数据网格 */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-4 transition-all duration-200 hover:border-[var(--color-border-strong)]">
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">Confidence</p>
                    <p className="mt-2 text-xl font-semibold">{formatConfidence(latestRun.result.confidence)}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-4 transition-all duration-200 hover:border-[var(--color-border-strong)]">
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">Defect Type</p>
                    <p className="mt-2 text-xl font-semibold">{latestRun.result.defect_type || "无"}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-4 transition-all duration-200 hover:border-[var(--color-border-strong)]">
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">Severity</p>
                    <p className="mt-2 text-xl font-semibold capitalize">{latestRun.result.severity}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-4 transition-all duration-200 hover:border-[var(--color-border-strong)]">
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">延时</p>
                    <p className="mt-2 text-xl font-semibold">{formatDurationMs(latestRun.duration_ms)}</p>
                  </div>
                </div>

                {/* 证据列表 */}
                {(latestRun.result.evidence ?? []).length > 0 && (
                  <div className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
                      <CheckCircle2 className="h-4 w-4 text-[var(--color-signal)]" />
                      Evidence
                    </div>
                    <ul className="space-y-2">
                      {(latestRun.result.evidence ?? []).map((item, index) => (
                        <li
                          key={item}
                          className="animate-in flex items-start gap-2 rounded-lg bg-[var(--color-surface)] px-3 py-2 text-sm leading-6 text-[var(--color-muted)]"
                          style={{ animationDelay: `${index * 0.1}s` }}
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-surface-strong)]">
                  <ImageIcon className="h-8 w-8 text-[var(--color-muted-soft)]" />
                </div>
                <p className="text-sm font-medium text-[var(--color-muted)]">等待质检结果</p>
                <p className="mt-1 max-w-xs text-xs text-[var(--color-muted-soft)]">
                  完成一次质检后，这里会展示合格结论、缺陷类型、严重度、置信度和证据列表。
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* 历史记录 */}
      <Card className="animate-in animate-in-delay-3">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="neutral">
              <History className="h-3 w-3" />
              最近 10 条
            </Badge>
          </div>
          <CardTitle>历史质检记录</CardTitle>
          <CardDescription>帮助快速核对最近执行的规则、模型和结果。</CardDescription>
        </CardHeader>
        <CardContent>
          {recentRuns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-12 text-center text-sm text-[var(--color-muted)]">
              还没有质检记录。
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {recentRuns.map((run, index) => (
                <div
                  key={run.run_id}
                  className="animate-in group flex gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-4 transition-all duration-300 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg">
                    <img
                      alt="历史质检图像"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      src={resolveApiAssetUrl(run.image_url)}
                    />
                    <div className={`absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={verdictVariant(run.result.verdict)}>
                        {run.result.verdict === "pass" ? "PASS" : "FAIL"}
                      </Badge>
                      <span className="font-mono text-xs uppercase tracking-[0.15em] text-[var(--color-muted-soft)]">
                        {run.model_id}
                      </span>
                    </div>
                    <div>
                      <p className="truncate text-base font-semibold text-[var(--color-ink)]">{run.rule.name}</p>
                      <p className="truncate text-sm text-[var(--color-muted)]">{run.result.reason}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted-soft)]">
                      <span className="font-mono">{formatDateTime(run.created_at)}</span>
                      <span className="h-1 w-1 rounded-full bg-[var(--color-border-strong)]" />
                      <span>延时 {formatDurationMs(run.duration_ms)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
