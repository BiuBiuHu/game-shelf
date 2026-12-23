# 身份、托管和联机边界

## 0. 版本历史

v0.1 · 2026-12-23 · 针对不同域名与不受信任的游戏脚本，选择顶层导航、一次性交接和服务端授权。
v0.2 · 2026-12-23 · 补充可运行的本地实现与目标架构差异，防止将开发适配器发布。

v0.3 · 2026-12-23 · 将身份提供方验证拆为可单独关停的试验，降低接入风险。

## 1. 当前决策

沿用隔离游戏源。账号 Worker 提供可信页面和 API，游戏 Worker 只管自己作品的会话与同源 WS。D1 是拟用的身份与授权存储，Lobby 保留 SQLite。本地仿真已使用 Miniflare D1、三个独立游戏 Worker 和 SQLite Lobby，无云端建库。

本机由 Node HTTPS 网关编排 D1、模拟提供方和投稿校验。写决策在单进程内串行执行，关联记录以 D1 batch 提交。游戏网关通过 Miniflare 私有绑定兑换票据，重连同时检查本局凭据与作品内主体。会员连接约每 45 秒复核，游客每次开局无需访问身份服务。操作员通过私有 Unix 套接字审核。真实多实例锁、服务端身份核验、云暂存和真实账号联测仍待完成。

## 2. 分层架构

```mermaid
flowchart TD
  subgraph Client[浏览器]
    U[可信账号页]
    P[独立游戏页]
  end
  U -->|HTTPS 同源会话| A[账号网关]
  P -->|同源 HTTPS 与 WSS| G[游戏网关]
  U -->|顶层 POST 一次性启动票| G
  A -->|内部同步| I[身份与授权服务]
  G -->|私有绑定 同步验票| I
  A -->|同步审核请求| R[作品服务]
  C[受控审核 CLI] -->|独立操作员身份| A
  R -->|授权判定| I
  I --> D[(D1 身份与权限)]
  R --> D
  R --> V[私有暂存与快照]
  G --> E[已审核静态资产]
  G -->|内部 WS 交接| L[Lobby]
  L --> S[(SQLite 房间)]
  I -->|服务端 HTTPS| O[Google 与 GitHub]
  U -->|顶层登录导航| O
```

提供方登录交互需要用户直接访问官方页面。业务 API 只经网关。审核员从独立受控工具进入。目录外链原样保留。没有移动 App、邮件、AI、支付或云对象存储部署。

## 3. 产品到技术映射

REQ-IA-01 由游戏网关本地发放匿名游戏会话。02、03 归身份服务。04 归作品服务。05 由网关和 Lobby 共管。06 对应配额及清理，07 对应运行核验。

## 4. 调用关系

本轮 b523931 使用独立的短期身份验证入口，只有登录、查看当前主体和退出。沿用 oauth4webapi，Access JWT 使用 jose 校验。专用 D1 的 pilot_guard 核对环境，pilot_quota 限制窗口，pilot_sessions 以条件更新原子消费五分钟事务并轮换会话。派生玩家标记只用于试验，页面展示前 12 位，绝不作为授权依据。平台账号、记录继承及游戏交接仍在本地实验室。

```mermaid
sequenceDiagram
  participant B as 受邀浏览器
  participant X as Cloudflare Access
  participant W as 独立身份 Worker
  participant D as 专属 D1
  participant P as Google 或 GitHub
  B->>X: HTTPS 同步访问与成员准入
  X->>W: HTTPS JWT 含专属 aud 和主体
  W->>X: HTTPS 公钥获取并校验签名
  W->>D: 同步核对 origin 与 epoch
  B->>X: POST 登录表单含 CSRF
  X->>W: 准入后转发同源请求
  W->>D: 限额与一次性事务
  W-->>B: 303 至固定授权页
  B->>P: HTTPS PKCE S256 授权
  P-->>B: 回调 code 与 state
  B->>X: 顶层 GET 固定回调
  X->>W: 验证准入后交回请求
  W->>D: 原子认领，校验浏览器和提供方
  W->>P: 同步服务端换码，验证 ID Token 或读取用户 ID
  W->>D: 校验事务仍有效并轮换会话
  W-->>B: HttpOnly 会话与 303 干净地址
```

```mermaid
sequenceDiagram
  participant B as 可信浏览器
  participant A as 账号网关
  participant I as 身份服务
  participant O as 登录提供方
  participant D as D1
  B->>A: HTTPS POST 同源防伪凭据与登录意图
  A->>I: 内部同步 创建一次性事务
  I->>D: 保存浏览器绑定及过期时间
  A-->>B: 303 授权地址
  B->>O: 顶层授权码流程与 PKCE
  O-->>B: 回到已登记 callback
  B->>A: HTTPS GET code 与 state
  A->>I: 内部同步 校验事务并锁定消费权
  I->>O: HTTPS 服务端换码及校验稳定标识
  I->>D: 原子关联主体并轮换会话
  A-->>B: 设置 HttpOnly 会话并跳转可信结果页
  B->>A: GET me 核对主体与待导入记录
```

```mermaid
sequenceDiagram
  participant P as 玩家浏览器
  participant A as 账号网关
  participant G as 游戏网关
  participant I as 仅服务绑定的身份接口
  participant L as Lobby
  opt 从可信入口启动
    P->>A: 同源 POST 启动指定作品
    A-->>P: 仅向固定目标提交短期票据的表单
    P->>G: 顶层 POST 到保留入口
    G->>I: 同步兑换 校验绑定方与游戏版本
    I-->>G: 作用域主体别名和授权期限
    G-->>P: 设置游戏域会话并 303 到干净路径
  end
  P->>G: 直链游客或游戏会话 HTTPS
  P->>G: WSS 同源升级
  G->>L: 私有同步交接 可信主体和版本
  L-->>P: 经网关异步返回席位和本局票据
  P->>G: 重连时同源会话加轮换票据
  G->>L: 校验主体及有效期
  L-->>P: 异步恢复事件和原座位
```

```mermaid
sequenceDiagram
  participant C as 作者
  participant A as 账号网关
  participant R as 作品服务
  participant D as 授权库与私有暂存
  participant M as 独立审核员
  C->>A: 同源 POST 草稿和许可
  A->>R: 同步传服务端主体和幂等键
  R->>D: 查角色和所有者 校验包后登记摘要
  R-->>C: 经网关返回待审编号
  M->>A: 受控 CLI 单独授权 提交审核依据
  A->>R: 同步传审核员与指定版本
  R->>D: 条件更新固定摘要和审计事件
  R-->>M: 经网关返回审核结果 不触发部署
```

## 5. 数据模型

| 数据 | 约束与生命周期 |
|---|---|
| principals、identities | 提供方与稳定 subject 联合唯一。Google 用已验证 issuer 与 sub，GitHub 用用户 API 数字 ID 的字符串表达。昵称只展示 |
| sessions、login_flows | 只存不透明会话标识摘要、环境、主体和截止时间。授权事务建议 5 分钟，条件更新抢占一次，PKCE verifier 服务端短期保护 |
| recent_launches、imports | 主体与游戏唯一，按最近时间保留 10 个，游客建议 7 天清理。导入只读当前浏览器有权访问的快照，目标与批次唯一 |
| grants、projects、builds、reviews | 项目绑定不可由客户端指定的 owner。授权和撤销留审计。旧作品默认未认领；审核绑定项目、摘要和独立审核人 |
| launch_tickets、play_sessions | 票据一次消费，建议 30 秒。会话限环境、游戏、版本和主体别名。主会话撤销使下游授权失效 |
| Lobby、quota | 记录席位、轮换凭据和有界事件。配额按游戏、主体、操作和时间窗隔离，不为每帧访问 D1 |

## 6. API 契约

拟定账号域 GET /v1/me、POST /v1/login/{provider}、GET /v1/callback/{provider}、POST /v1/logout、POST /v1/imports、POST /v1/launch、POST /v1/creator-applications 和 POST /v1/projects/{id}/versions。写接口验证来源、防伪值及权限。删除客户端伪造身份头，启动票绑定已登记目标和发起会话，兑换时核验可信页面 Origin、会话有效性及一次消费结果。启动票仅经固定顶层表单 POST 到游戏域 /_shelf/entry，禁止传入任意返回 URL。保留 /_shelf/v1。直链游客由游戏域自行创建本地主体。

平台与游戏使用不同的 __Host- 前缀 Cookie，Secure、HttpOnly、Path=/、SameSite=Lax，无 Domain。注销时撤销当前主会话并使关联游戏会话不可续租。建议游戏授权仅覆盖单款作品 15 分钟，本地到期后须重新从可信页启动，不提供静默续期。平台会话建议空闲 7 天、最长 30 天。会员型 WS 建立及重连校验授权，新建和复核失败均拒绝；已有连接最多 60 秒复核一次。旧协议在原隔离项目独立运行。

## 7. 自研边界与选型

[选型依据](../00-research/competitor-research.md)。优先验证 oauth4webapi 与 Workers 兼容性。自己实现业务权限、冲突决策和审计。Google 校验签名、issuer、aud、有效期与 nonce。两家均校验 state、浏览器绑定、固定回调及 PKCE。服务端获取必要标识后丢弃提供方令牌，不请求持久离线权限。

## 8. 防腐化约束

1. 游戏域无法获得平台 Cookie、平台 ID 或提供方令牌。用浏览器属性与网络断言验证。保留现有禁止嵌入策略，禁用上传内容占用保留路径和注册拦截启动入口的 Service Worker。
2. 服务绑定只提供兑换与复核，目标由可信部署登记决定。游戏源即使运行不受信脚本也只能操作自身游戏会话，不能修改账号。错环境、版本及来源测试必须拒绝。
3. 角色授权、所有权、版本摘要必须同时成立；拒绝以邮箱、作者名及客户端角色推断。用角色矩阵验证。
4. 会话、授权码、房间凭证不写日志，不放 localStorage。回调查询参数做日志脱敏，回调页不加载第三方资源，立即 303 清理。

## 9. 失败处理、重试与回滚

可信入口首次启动作品时才建立游客主体。每次启动只保留作品 ID 与最近时间，关闭记录后跳过写入。清空仅影响当前主体，以记录版本防止旧导入批次回填。新身份在用户同意时保留游客主体并轮换会话；发现已有身份时切换至原账号，导入须再次确认，限最近作品，去重取较新时间。并发冲突回读唯一归属，严禁覆盖。登录不重写进行中的席位。明确退出立即拒绝后续授权，当前会员连接最多 60 秒终止。撤权时按最新授权判断每次写入。关闭新入口保留只读数据，不能自动降级已认证写入。

## 10. 未解决问题

需实测跨站表单与 Access、提供方回调共存、旧会话和版本切换。若 Access 截断 POST，先建立目标域的成员会话再签发新票，不在 URL 中补传票据。直接打开游戏的游客无法自动继承其他域记录，可信入口仅展示从该入口发起的启动。
