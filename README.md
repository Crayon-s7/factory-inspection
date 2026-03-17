# 工厂质检系统

基于百炼平台、FastAPI 和 Next.js 的工厂质检 MVP。

## 目录

- `backend/`: FastAPI 后端、SQLite 存储、百炼模型接入、Alembic、pytest
- `frontend/`: Next.js 前端、Tailwind UI、OpenAPI 类型生成、Vitest

## 后端启动

```bash
python3 -m venv .venv
.venv/bin/pip install -e ./backend[dev]
cp backend/.env.example backend/.env
.venv/bin/uvicorn app.main:app --app-dir backend --reload --host 0.0.0.0 --port 8000
```

默认关键环境变量：

- `DASHSCOPE_API_KEY`: 百炼 API Key
- `DASHSCOPE_BASE_URL`: 默认 `https://dashscope.aliyuncs.com/compatible-mode/v1`
- `BACKEND_CORS_ORIGINS`: 默认允许 `http://127.0.0.1:3000,http://localhost:3000,http://127.0.0.1:3001,http://localhost:3001`

## 前端启动

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

默认前端通过 `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000` 访问后端。

## 主要功能

- 规则管理：创建规则、编辑状态、维护图文 few-shot 示例
- 质检执行：选择规则、切换 `qwen3-vl-plus` / `qwen3.5-plus`、上传单图执行质检
- 结构化输出：统一返回 `verdict / confidence / defect_type / severity / reason / evidence`
- 记录回看：展示最近 10 条质检历史

## 校验命令

```bash
.venv/bin/pytest backend/tests
cd frontend
npm run lint
npm test
npm run build
```
