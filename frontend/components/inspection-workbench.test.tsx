import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { InspectionWorkbench } from "@/components/inspection-workbench";

const mockFile = new File(["image"], "panel.png", { type: "image/png" });

function jsonResponse(payload: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("InspectionWorkbench", () => {
  it("runs inspection and shows structured result", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() =>
        jsonResponse([
          { id: "qwen3-vl-plus", label: "Qwen3 VL Plus", default: true },
          { id: "qwen3.5-plus", label: "Qwen3.5 Plus", default: false },
        ]),
      )
      .mockImplementationOnce(() =>
        jsonResponse([
          {
            id: 1,
            name: "面板开裂检测",
            code: "PANEL_001",
            description: "检查面板是否开裂",
            inspection_prompt: "裂纹即不合格",
            status: "active",
            created_at: "2026-03-17T07:00:00Z",
            updated_at: "2026-03-17T07:00:00Z",
            examples: [],
          },
        ]),
      )
      .mockImplementationOnce(() => jsonResponse([]))
      .mockImplementationOnce(() =>
        jsonResponse({
          run_id: 7,
          rule: { id: 1, name: "面板开裂检测", code: "PANEL_001", status: "active" },
          model_id: "qwen3-vl-plus",
          image_url: "/media/inspections/2026-03-17/panel.png",
          result: {
            verdict: "pass",
            confidence: 0.92,
            defect_type: null,
            severity: "none",
            reason: "图像符合规则要求",
            evidence: ["表面平整", "无裂痕"],
          },
          raw_response: {},
          provider_request_id: "run-1",
          duration_ms: 1200,
          created_at: "2026-03-17T07:00:00Z",
        }),
      )
      .mockImplementationOnce(() =>
        jsonResponse([
          {
            run_id: 7,
            rule: { id: 1, name: "面板开裂检测", code: "PANEL_001", status: "active" },
            model_id: "qwen3-vl-plus",
            image_url: "/media/inspections/2026-03-17/panel.png",
            result: {
              verdict: "pass",
              confidence: 0.92,
              defect_type: null,
              severity: "none",
              reason: "图像符合规则要求",
              evidence: ["表面平整", "无裂痕"],
            },
            raw_response: {},
            provider_request_id: "run-1",
            duration_ms: 1200,
            created_at: "2026-03-17T07:00:00Z",
          },
        ]),
      );

    vi.stubGlobal("fetch", fetchMock);

    render(<InspectionWorkbench />);

    const fileInput = await screen.findByLabelText("待检图片");
    await userEvent.upload(fileInput, mockFile);
    await userEvent.click(screen.getByRole("button", { name: "开始质检" }));

    expect((await screen.findAllByText("图像符合规则要求")).length).toBeGreaterThan(0);
    expect(screen.getByText("92%")).toBeInTheDocument();
    expect(screen.getByText("表面平整")).toBeInTheDocument();
    expect(screen.getAllByText(/1\.20 s/).length).toBeGreaterThan(0);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(5);
    });
  });

  it("keeps the selected image preview when the API returns an error", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => jsonResponse([{ id: "qwen3-vl-plus", label: "Qwen3 VL Plus", default: true }]))
      .mockImplementationOnce(() =>
        jsonResponse([
          {
            id: 1,
            name: "标签偏移检测",
            code: "LABEL_001",
            description: "检查标签位置",
            inspection_prompt: "偏移即不合格",
            status: "active",
            created_at: "2026-03-17T07:00:00Z",
            updated_at: "2026-03-17T07:00:00Z",
            examples: [],
          },
        ]),
      )
      .mockImplementationOnce(() => jsonResponse([]))
      .mockImplementationOnce(() => jsonResponse({ detail: "百炼平台调用失败" }, 502));

    vi.stubGlobal("fetch", fetchMock);

    render(<InspectionWorkbench />);

    const fileInput = await screen.findByLabelText("待检图片");
    await userEvent.upload(fileInput, mockFile);
    await userEvent.click(screen.getByRole("button", { name: "开始质检" }));

    expect(await screen.findByText("百炼平台调用失败")).toBeInTheDocument();
    expect(screen.getByAltText("待检图片预览")).toBeInTheDocument();
  });
});
