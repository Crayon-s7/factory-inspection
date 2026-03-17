import type { components } from "@/lib/api/generated/schema";

export type ModelOption = components["schemas"]["ModelOption"];
export type RuleStatus = components["schemas"]["RuleStatus"];
export type Verdict = components["schemas"]["Verdict"];
export type Severity = components["schemas"]["Severity"];
export type QualityRule = components["schemas"]["QualityRuleRead"];
export type RuleCreatePayload = components["schemas"]["RuleCreate"];
export type RuleUpdatePayload = components["schemas"]["RuleUpdate"];
export type RuleExample = components["schemas"]["RuleExampleRead"];
export type InspectionResult = components["schemas"]["InspectionResult"];
export type InspectionRun = components["schemas"]["InspectionRunRead"];
