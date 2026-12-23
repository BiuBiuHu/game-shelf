import { Shelf } from './shelf.mjs';

const game = document.documentElement.dataset.game;
const el = (id) => document.getElementById(id);
const client = new Shelf(receive);
const cells = Array.from({ length: 9 }, (_, i) => {
  const cell = document.createElement('button');
  cell.setAttribute('aria-label', '位置 ' + (i + 1));
  cell.onclick = () => client.send(i);
  el('board').append(cell);
  return cell;
});

let room,
  history = [],
  offline = false;
const errors = {
  room_missing: '房间不存在或已过期，请检查房间码。',
  unavailable: '房间已满或不接受邀请。',
  not_ready: '请等待另一位玩家连接。',
  bad_code: '请检查房间码。',
  bad_ticket: '重连凭证已失效。',
  rate_limit: '操作过于频繁，请在一分钟后重试。',
  busy: '当前房间已满，请稍后重试。',
  event_limit: '本局已达到操作上限，请退出后新建房间。',
  timeout: '等待超时，请重新开始。',
  expired: '对局或重连已超时。',
  left: '对局已结束。',
  cancelled: '已取消。',
  already_started: '已开局，如需离开请选择退出房间。',
};
function receive(msg) {
  const notice = el('notice');
  if (msg.type === 'room') {
    room = msg;
    offline = false;
    if (msg.history) history = msg.history;
    notice.textContent = room.started
      ? '你是玩家 ' + room.seat
      : room.public
        ? '正在寻找对手，可随时取消。'
        : '请把邀请码发给好友。';
  } else if (msg.type === 'event') {
    history.push(msg);
  } else if (msg.type === 'disconnected') {
    offline = msg.resumable;
    if (!offline) room = null;
    notice.textContent = offline ? '连接中断，请在 30 秒内重连。' : '连接已关闭，请重新进入。';
  } else {
    if (msg.type === 'ended' || offline) {
      room = null;
      offline = false;
    }
    notice.textContent = errors[msg.code ?? msg.reason] ?? '暂时无法连接，请重试。';
  }
  render();
}

function render() {
  el('lobby').hidden = !!room;
  el('session').hidden = !room;
  el('resume').hidden = !offline;
  el('number').textContent = room?.code ?? '';
  el('copy').hidden = !!room?.public || !!room?.started;
  el('leave').textContent = room?.started ? '退出房间' : '取消等待';
  for (const control of el('lobby').querySelectorAll('button')) control.disabled = false;
  const ready = room?.started && !offline && room.players.every((p) => p.online);
  const preview = !room;
  const state = replay(preview ? [] : history);
  const { board, turn, scores, result } = state;
  el('one').textContent = '玩家 1' + (game === 'comet' ? ' · ' + scores[1] : '  ○');
  el('two').textContent = '玩家 2' + (game === 'comet' ? ' · ' + scores[2] : '  ×');
  el('hint').textContent = !room?.started
    ? '等待两名玩家加入'
    : !ready
      ? '等候重新连接'
      : result || (game === 'comet' ? '点击发光的彗星' : turn === room.seat ? '轮到你了' : '等待搭档行动');
  cells.forEach((cell, i) => {
    const value = preview && game === 'orbit' ? [1, 0, 2, 0, 1, 2, 0, 0, 1][i] : board[i];
    cell.className = '';
    cell.disabled = !ready || !!result || (game !== 'comet' && turn !== room.seat);
    if (game === 'orbit') {
      cell.disabled ||= !!value;
      cell.textContent = ['', '○', '×'][value];
      if (value === 2) cell.className = 'gold';
    } else {
      cell.textContent = value ? '✦' : '·';
      cell.className = value ? 'lit' : 'off';
      cell.disabled ||= game === 'comet' && !value;
    }
  });
}

// Recompute from the server's ordered log. Game rules stay in the game.
function replay(events) {
  const board = Array(9).fill(0),
    scores = [0, 0, 0];
  let turn = 1,
    result = '',
    target = 4;
  if (game === 'comet') board[target] = 1;
  if (game === 'lights') board[0] = board[4] = board[8] = 1;
  for (const { seat, data: i } of events) {
    if (result || !Number.isInteger(i) || i < 0 || i > 8) continue;
    if (game === 'comet') {
      if (i !== target) continue;
      board[target] = 0;
      target = (target + 5) % 9;
      board[target] = 1;
      if (++scores[seat] === 5) result = '玩家 ' + seat + ' 获胜！';
    } else {
      if (turn !== seat || (game === 'orbit' && board[i])) continue;
      turn = 3 - seat;
      if (game === 'lights') {
        for (let j = 0; j < 9; j++) {
          const distance = Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3));
          if (distance <= 1) board[j] ^= 1;
        }
        if (board.every(Boolean)) result = '合作成功！';
      } else {
        board[i] = seat;
        const lines = [
          [0, 1, 2],
          [3, 4, 5],
          [6, 7, 8],
          [0, 3, 6],
          [1, 4, 7],
          [2, 5, 8],
          [0, 4, 8],
          [2, 4, 6],
        ];
        if (lines.some((line) => line.every((pos) => board[pos] === seat)))
          result = '玩家 ' + seat + ' 获胜！';
        else if (board.every(Boolean)) result = '平局';
      }
    }
  }
  return { board, scores, turn, result };
}

function start(action) {
  el('notice').textContent = '正在连接…';
  for (const control of el('lobby').querySelectorAll('button')) control.disabled = true;
  action();
}
el('create').onclick = () => start(() => client.createRoom());
el('match').onclick = () => start(() => client.matchmake());
el('leave').onclick = () => (room.started ? client.leaveRoom() : client.cancelMatch());
el('resume').onclick = () => {
  el('resume').hidden = true;
  el('notice').textContent = '正在重连…';
  client.rejoin();
};
el('copy').onclick = async () => {
  const url = new URL(location.pathname, location.origin);
  url.hash = room.code;
  try {
    await navigator.clipboard.writeText(url.href);
    el('notice').textContent = '已复制邀请链接。';
  } catch {
    el('notice').textContent = '请手动分享房间码。';
  }
};
document.querySelector('form').onsubmit = (event) => {
  event.preventDefault();
  start(() => client.joinRoom(el('code').value));
};
el('code').value = location.hash.slice(1, 9);
render();
if (new URLSearchParams(location.search).get('invite') === '1') {
  window.history.replaceState(null, '', location.pathname);
  el('create').click();
}
