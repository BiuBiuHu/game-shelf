# 可选登录与作品隔离选型

## 0. 版本历史

v0.1 · 2026-12-23 · 首次梳理游客升级与游戏隔离。保持独立源，避免引入新的托管供应商。

## 1. 决策依据

[Game Shelf 战略 v1.8](page://page_6a487a566674819192b19ae8e6810479) 把社区与云存档放在 P4。此次只提前处理上线前的身份、归属与滥用风险。产品登录不能依赖预发 Access。

## 2. 同类方案

| 来源 | 可借鉴做法 | 本次取舍 |
|---|---|---|
| [itch.io HTML5](https://itch.io/docs/creators/html5) | 上传与玩家运行分开，浏览器直接玩 | 保留授权包、版本审核和秒开入口。现有游戏头禁止嵌入，暂不采用 iframe |
| [Firebase 匿名身份](https://firebase.google.com/docs/auth/web/anonymous-auth) | 将凭据关联至已有匿名身份 | 首次升级延续主体，已有账号走显式导入。避免增加第二套生产数据服务 |
| [Supabase 匿名登录](https://supabase.com/docs/guides/auth/auth-anonymous) | 区分临时身份、持久身份和清理责任 | 防止访问目录就生成永久用户。限制匿名写入及到期清理 |

## 3. 实现候选

2026-12-23 核对 npm 元数据与官方文档，版本为调研快照。实施时需锁版本、审依赖、在 workerd 复验。

- 首选 [oauth4webapi 3.8.9](https://github.com/panva/oauth4webapi) 的标准 Web API，适合 Worker。Google 按 [OIDC](https://developers.google.com/identity/openid-connect/openid-connect) 验证令牌，GitHub 按 [OAuth App](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) 获取稳定用户 ID。需单测 GitHub 的非 OIDC 响应处理。协议校验交库，自己负责权限与归属。
- [Better Auth 1.7.31](https://better-auth.com/docs/plugins/anonymous) 已有匿名插件，备选。需评估插件的删号、合并语义和 D1 迁移，首版暂不引入整套数据模型。[Arctic 3.7.0](https://github.com/pilcrowonpaper/arctic) 提供轻量客户端，仍需补齐 ID Token 校验及主体策略，暂不并用。
- [Service Bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/) 限定游戏网关内部调用。[D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) 处理原子写，本地先验证条件更新和冲突。沿用原生 HTML、表单及焦点管理，避免为三处轻交互引入组件框架。未知项为真实回调域、可用额度与授权配置。
