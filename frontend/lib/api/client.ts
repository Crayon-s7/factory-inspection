import type {
  InspectionRun,
  ModelOption,
  QualityRule,
  RuleCreatePayload,
  RuleStatus,
  RuleUpdatePayload,
} from "@/lib/api/types";

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    throw new ApiError(payload?.detail ?? "请求失败", response.status);
  }

  return payload as T;
}

export function resolveApiAssetUrl(path: string) {
  if (!path) {
    return path;
  }
  if (/^(https?:|blob:|data:)/.test(path)) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const api = {
  listModels() {
    return request<ModelOption[]>("/api/v1/models");
  },
  listRules(status?: RuleStatus) {
    const query = status ? `?status=${status}` : "";
    return request<QualityRule[]>(`/api/v1/rules${query}`);
  },
  createRule(payload: RuleCreatePayload) {
    return request<QualityRule>("/api/v1/rules", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateRule(ruleId: number, payload: RuleUpdatePayload) {
    return request<QualityRule>(`/api/v1/rules/${ruleId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  createRuleExample(ruleId: number, formData: FormData) {
    return request<QualityRule>(`/api/v1/rules/${ruleId}/examples`, {
      method: "POST",
      body: formData,
    });
  },
  updateRuleExample(ruleId: number, exampleId: number, formData: FormData) {
    return request<QualityRule>(`/api/v1/rules/${ruleId}/examples/${exampleId}`, {
      method: "PATCH",
      body: formData,
    });
  },
  async deleteRuleExample(ruleId: number, exampleId: number) {
    await request<null>(`/api/v1/rules/${ruleId}/examples/${exampleId}`, {
      method: "DELETE",
    });
  },
  runInspection(formData: FormData) {
    return request<InspectionRun>("/api/v1/inspections", {
      method: "POST",
      body: formData,
    });
  },
  listInspections(limit = 10) {
    return request<InspectionRun[]>(`/api/v1/inspections?limit=${limit}`);
  },
};
