# Game Shelf 本地托管与联机

本目录与同级 hosting/ 一起使用。Node 22.19+、npm 和 python3 需要在 PATH 内。测试使用 Node 24、Python 3.12 和 Chromium。无需云账号、密钥或付费资源。

## 三款示例

从仓库或解压包根目录执行

```sh
cd multiplayer
npm ci
npm run demo
```

打开终端输出的任一 .localhost 地址，用同一台电脑上的两个浏览器窗口访问同一地址。第一个窗口创建房间，第二个输入房间码加入。也可同时点随机匹配。星轨棋轮流落子，彗星猎手抢点，星灯搭档合作解谜。链接只在当前电脑生效。Ctrl+C 停止，临时对局随进程结束清空。

## 运行授权作品

从仓库或解压包根目录执行。将私有目录放在仓库外并限制本机访问，保留它以便回滚。以下命令使用单 HTML 自有样例。也可将 source 换为根目录含 index.html 的静态 ZIP。请先人工核验授权、素材、脚本、隐私和网络依赖，审核通过后才执行 approve。不要运行来历不明的作品。

```sh
root=$(mktemp -d)
echo "$root"
source=hosting/fixtures/tap-stars.html
version=$(python3 hosting/hostctl.py --root "$root" intake tap-stars "$source" --author "Game Shelf" --rights "Original test fixture")
echo "$version"
python3 hosting/hostctl.py --root "$root" approve tap-stars "$version" --review "Checked original self-contained Tap Stars"
node multiplayer/local.mjs serve "$root" tap-stars "$version"
```

仅在已接入 SDK 的作品末尾添加 `--online`。单机默认关闭房间。版本更新重新 intake 并审核，停进程后用新摘要启动。回滚使用保留的旧摘要重新启动，旧页面需要重开。运行目录只接收重新校验后的资源，禁止直接把私有根目录作为 Web 目录。hosting/README.md 的静态包和远端回执流程与本地启动独立。普通静态 ZIP 不运行 Worker。

## SDK

将 shelf.mjs 放入自己的 ZIP，游戏内以 ES 模块导入。参考 [完整示例](demo/play.mjs)。一名游客持有一个实例。每次只使用一个入口方法，观察回调后再发送游戏操作。

```js
import { Shelf } from './shelf.mjs';
let events = [];
const client = new Shelf(message => {
  if (message.type === 'room') {
    if (message.history) events = message.history;
    // 满员且 players 全部 online 后允许输入，使用 seat 确定自己的位置。
    console.log(message.code, message.seat, message.started);
  }
  if (message.type === 'event') events.push(message);
  if (message.type === 'disconnected' && message.resumable) client.rejoin();
  // 实际游戏还要处理 error、ended 并按顺序渲染 events。
});
client.createRoom({size: 2});
// 另一个窗口调用 client.joinRoom(code)，双方也可改用 client.matchmake({size:2, mode:'duo', region:'auto'})。
// 开始后调用 client.send({cell: 4})。排队可 client.cancelMatch()，离开用 client.leaveRoom()。
```

- 房间码八位十六进制。公开队列按同一构建、人数、玩法和地区标签精确匹配，地区标签不代表自动就近调度。2–8 人满员自动进入同局。等待 90 秒，已开始的房间限 15 分钟。主动退出结束整局。
- WebSocket 仅访问同源 /_shelf/v1。断线保留 30 秒，重连需使用原实例，刷新页面会丢失临时票据。重连后用 history 整体替换本地事件，客户端等待服务器回显再执行，避免重复。新票据替代旧票据。
- 状态包括 room、event、ended、error、disconnected。错误举例有 room_missing、bad_ticket、not_ready、event_limit。每连接每秒 16 帧，每帧 JSON 上限 1024 字节，单局最多 128 次中继。超限关闭 4008/4009。语义校验、输赢与渲染归游戏负责。消息对房内成员可见，不要传用户隐私或密钥。
- 这是受控低频试点。每版本最多 64 个连接。没有公开上传、外部账号、权威反作弊或跨区性能承诺。Origin 检查无法替代远端访问控制。不得对公网暴露本地模拟器。

## 验证

先停止 demo，释放 8787–8789。协议测试另用 8891、8892。在 multiplayer 目录执行

```sh
python3 -m unittest discover -s ../hosting/tests -v
npm test
SHELF_TEST_EXPIRY=1 npm test
python3 tests/play.py
```

最后一条需要 Python Playwright 和 Chromium，使用系统 chromium 或 Playwright 自带浏览器。默认输出截图到 /tmp/shelf-evidence，可用 SHELF_EVIDENCE 覆盖。计时版约需 100 秒。
