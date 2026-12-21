# Arena Auth Sandbox

独立的 Hono + Better Auth + PostgreSQL 测试服务。登录页与 `/api/auth/*` 同源。
不读取上级目录的 `.env`，不接入 Arena 的 `API_KEY`、用户数据或写接口。

## 本地

在这个目录使用 Node.js 24+ 和 npm（macOS / Linux，非 root）：

```sh
npm ci
npm run check
npm test
npm run dev
```

打开 http://127.0.0.1:3100 ，点「获取验证码」→「测试收件箱」→「验证并登录」。
开发入口只支持 `demo@example.test`，不调用邮件或 OAuth 服务。每次启动和测试
使用独立的临时 PostgreSQL，忽略 `DATABASE_URL`，结束后不保留账号。
可以在当前目录的 `.env` 设置 `BETTER_AUTH_SECRET`，否则开发入口临时生成。
不要将这个端口暴露到公网。

## Railway

1. 新建隔离项目、专用 Postgres 和应用服务。只部署本目录作为构建根目录。
   应用使用 Dockerfile、单副本、Railway 自动域名、`/healthz` 健康检查。
   保持数据库私网访问。启动时用 Better Auth 的迁移器自动建表。
2. 参照 `.env.example` 设置应用变量。`DATABASE_URL` 引用
   `${{Postgres.DATABASE_URL}}`；`BETTER_AUTH_SECRET` 用独立随机值
   （例如 `openssl rand -hex 32`）。不要把 `RAILWAY_API_TOKEN` 传入服务。
   生成公网域名后自动使用 `RAILWAY_PUBLIC_DOMAIN`，自定义域名可设置
   `BETTER_AUTH_URL=https://auth.example.com`（不带末尾斜线）。
3. 至少启用一种方式。没配外部凭据时可临时设置 `ENABLE_TEST_GUEST=true`，
   允许任何人建立独立访客会话并写入测试用户，不验证邮箱。正式使用前关闭。
   线上镜像没有开发收件箱，也不会返回或记录验证码。
4. Google：设置 `GOOGLE_CLIENT_ID` 与 `GOOGLE_CLIENT_SECRET`，在 Google
   Cloud 登记回调 `https://<应用域名>/api/auth/callback/google`。
   Resend：设置 `RESEND_API_KEY` 和已验证发信地址 `RESEND_FROM`。
   开启后，公开的验证码接口会实际发信并消耗配额。

验证码 6 位、有效期 5 分钟、最多尝试 3 次，成功后失效。IP 限流使用
Railway 边缘设置的 `X-Real-IP` 和 PostgreSQL；同一邮箱的 60 秒冷却仅在
单进程内生效，重启会重置。扩容前需改用共享存储。这个测试版未开启密码和 Magic Link。
