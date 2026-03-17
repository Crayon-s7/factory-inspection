## 前端说明

```bash
cp .env.example .env.local
npm install
npm run dev
```

常用命令：

- `npm run generate:types`: 从 FastAPI OpenAPI 重新生成前端类型
- `npm run lint`: 生成类型并执行 ESLint
- `npm test`: 生成类型并执行 Vitest
- `npm run build`: 生成类型并做 Next.js 生产构建
