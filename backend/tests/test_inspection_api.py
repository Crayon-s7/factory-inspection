def test_create_inspection_and_list_recent(client, app, tiny_png_file):
    rule_response = client.post(
        "/api/v1/rules",
        json={
            "name": "面板开裂检测",
            "code": "PANEL_001",
            "description": "检查面板开裂情况",
            "inspection_prompt": "出现裂纹则为不合格",
            "status": "active",
        },
    )
    rule = rule_response.json()

    example_response = client.post(
        f"/api/v1/rules/{rule['id']}/examples",
        files={"image": tiny_png_file},
        data={
            "sort_order": 0,
            "enabled": "true",
            "expected_verdict": "fail",
            "expected_defect_type": "裂纹",
            "expected_severity": "high",
            "expected_reason": "面板中心有明显裂纹",
        },
    )
    assert example_response.status_code == 201

    inspection_response = client.post(
        "/api/v1/inspections",
        data={"rule_id": rule["id"], "model_id": "qwen3-vl-plus"},
        files={"image": tiny_png_file},
    )
    assert inspection_response.status_code == 201
    payload = inspection_response.json()
    assert payload["result"]["verdict"] == "pass"
    assert payload["rule"]["id"] == rule["id"]
    assert app.state.fake_llm_client.calls
    assert len(app.state.fake_llm_client.calls[0]["messages"]) == 4

    recent_response = client.get("/api/v1/inspections", params={"limit": 10})
    assert recent_response.status_code == 200
    recent_payload = recent_response.json()
    assert len(recent_payload) == 1
    assert recent_payload[0]["run_id"] == payload["run_id"]


def test_archived_rule_cannot_run_inspection(client, tiny_png_file):
    rule_response = client.post(
        "/api/v1/rules",
        json={
            "name": "归档规则",
            "code": "ARCHIVE_001",
            "description": "仅用于验证",
            "inspection_prompt": "任意异常都算不合格",
            "status": "archived",
        },
    )
    rule = rule_response.json()

    inspection_response = client.post(
        "/api/v1/inspections",
        data={"rule_id": rule["id"], "model_id": "qwen3-vl-plus"},
        files={"image": tiny_png_file},
    )

    assert inspection_response.status_code == 400
    assert "启用中" in inspection_response.json()["detail"]
