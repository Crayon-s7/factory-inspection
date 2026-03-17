import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { RulesWorkbench } from "@/components/rules-workbench";

function jsonResponse(payload: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("RulesWorkbench", () => {
  it("creates a rule and reports success", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => jsonResponse([]))
      .mockImplementationOnce((_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body));
        expect(body.name).toBe("外壳划痕检测");
        expect(body.status).toBe("draft");

        return jsonResponse({
          id: 11,
          name: "外壳划痕检测",
          code: "SHELL_001",
          description: "检测外壳是否存在明显划痕",
          inspection_prompt: "出现划痕则判定不合格",
          status: "draft",
          created_at: "2026-03-17T07:00:00Z",
          updated_at: "2026-03-17T07:00:00Z",
          examples: [],
        }, 201);
      })
      .mockImplementationOnce(() =>
        jsonResponse([
          {
            id: 11,
            name: "外壳划痕检测",
            code: "SHELL_001",
            description: "检测外壳是否存在明显划痕",
            inspection_prompt: "出现划痕则判定不合格",
            status: "draft",
            created_at: "2026-03-17T07:00:00Z",
            updated_at: "2026-03-17T07:00:00Z",
            examples: [],
          },
        ]),
      );

    vi.stubGlobal("fetch", fetchMock);

    render(<RulesWorkbench />);

    await userEvent.type(await screen.findByLabelText("规则名称"), "外壳划痕检测");
    await userEvent.type(screen.getByLabelText("规则编码"), "shell_001");
    await userEvent.type(screen.getByLabelText("规则说明"), "检测外壳是否存在明显划痕");
    await userEvent.type(screen.getByLabelText("质检提示"), "出现划痕则判定不合格");
    await userEvent.click(screen.getByRole("button", { name: "保存规则" }));

    expect(await screen.findByText("规则已保存")).toBeInTheDocument();
    expect(await screen.findByText("SHELL_001")).toBeInTheDocument();
  });
});
