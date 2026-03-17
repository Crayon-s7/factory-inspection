"""init schema

Revision ID: 20260317_000001
Revises:
Create Date: 2026-03-17 07:00:00
"""

from alembic import op
import sqlalchemy as sa


revision = "20260317_000001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "quality_rules",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("code", sa.String(length=60), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("inspection_prompt", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_quality_rules_code", "quality_rules", ["code"], unique=True)
    op.create_index("ix_quality_rules_id", "quality_rules", ["id"], unique=False)

    op.create_table(
        "rule_examples",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("rule_id", sa.Integer(), sa.ForeignKey("quality_rules.id", ondelete="CASCADE"), nullable=False),
        sa.Column("image_path", sa.String(length=255), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False),
        sa.Column("expected_verdict", sa.String(length=10), nullable=False),
        sa.Column("expected_defect_type", sa.String(length=120), nullable=True),
        sa.Column("expected_severity", sa.String(length=20), nullable=False),
        sa.Column("expected_reason", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_rule_examples_id", "rule_examples", ["id"], unique=False)

    op.create_table(
        "inspection_runs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("rule_id", sa.Integer(), sa.ForeignKey("quality_rules.id"), nullable=False),
        sa.Column("model_id", sa.String(length=80), nullable=False),
        sa.Column("image_path", sa.String(length=255), nullable=False),
        sa.Column("result_json", sa.JSON(), nullable=False),
        sa.Column("raw_response_json", sa.JSON(), nullable=False),
        sa.Column("provider_request_id", sa.String(length=120), nullable=True),
        sa.Column("duration_ms", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_inspection_runs_id", "inspection_runs", ["id"], unique=False)
    op.create_index("ix_inspection_runs_rule_id", "inspection_runs", ["rule_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_inspection_runs_rule_id", table_name="inspection_runs")
    op.drop_index("ix_inspection_runs_id", table_name="inspection_runs")
    op.drop_table("inspection_runs")
    op.drop_index("ix_rule_examples_id", table_name="rule_examples")
    op.drop_table("rule_examples")
    op.drop_index("ix_quality_rules_id", table_name="quality_rules")
    op.drop_index("ix_quality_rules_code", table_name="quality_rules")
    op.drop_table("quality_rules")
