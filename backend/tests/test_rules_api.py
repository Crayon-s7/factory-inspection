def test_create_and_filter_rules(client):
    create_response = client.post(
        "/api/v1/rules",
        json={
            "name": "外壳划痕检测",
            "code": "case-scratch",
            "description": "检查外壳表面是否有划痕",
            "inspection_prompt": "出现明显划痕则判为不合格",
            "status": "active",
        },
    )
    assert create_response.status_code == 201
    created = create_response.json()
    assert created["code"] == "CASE-SCRATCH"

    filtered_response = client.get("/api/v1/rules", params={"status_filter": "active"})
    assert filtered_response.status_code == 200
    payload = filtered_response.json()
    assert len(payload) == 1
    assert payload[0]["status"] == "active"


def test_create_rule_example_returns_rule_with_example(client, tiny_png_file):
    rule_response = client.post(
        "/api/v1/rules",
        json={
            "name": "标签偏移检测",
            "code": "LABEL_001",
            "description": "标签中心偏移超过 3mm 判为不合格",
            "inspection_prompt": "重点关注标签位置和方向",
            "status": "active",
        },
    )
    rule_id = rule_response.json()["id"]

    response = client.post(
        f"/api/v1/rules/{rule_id}/examples",
        files={"image": tiny_png_file},
        data={
            "sort_order": 1,
            "enabled": "true",
            "expected_verdict": "fail",
            "expected_defect_type": "标签偏移",
            "expected_severity": "medium",
            "expected_reason": "标签明显左偏",
        },
    )

    assert response.status_code == 201
    payload = response.json()
    assert len(payload["examples"]) == 1
    assert payload["examples"][0]["expected_defect_type"] == "标签偏移"
