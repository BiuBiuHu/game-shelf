const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('identity/site/account.js', 'utf8').replace("import { art } from './art.js';", "const art = () => '';");

function harness(origin, {room = false, member = false, user = null, lang = 'zh-Hans'} = {}) {
  const children = [];
  const seen = [];
  const navigations = [];
  const local = new Map(member ? [['gs-member', '1']] : []);
  const memory = () => ({getItem: k => local.get(k) ?? null, setItem: (k,v) => local.set(k,v), removeItem: k => local.delete(k)});
  const element = (tag = '') => ({
    tag, isConnected: false, open: false, innerHTML: '', textContent: '', attributes: {}, events: {},
    classList: {toggle() {}},
    setAttribute(k,v) { this.attributes[k] = v; }, removeAttribute(k) { delete this.attributes[k]; },
    append(...nodes) { for (const n of nodes) n.isConnected = true; },
    remove() { this.isConnected = false; const i = children.indexOf(this); if (i >= 0) children.splice(i,1); },
    addEventListener(k, fn) { this.events[k] = fn; },
    showModal() { this.open = true; }, close() { this.open = false; },
  });
  const nav = element('nav'); let navLink;
  nav.querySelector = () => ({href: origin + (lang.startsWith('zh') ? '/zh/' : '/')});
  nav.lastElementChild = {before(link) { navLink = link }};
  const header = element('header'); header.append = n => {children.push(n);n.isConnected=true};
  const grid = room ? element('room') : null;
  const title = element('title');
  const doc = {
    documentElement: {lang}, body: element('body'), hidden: false,
    querySelector(s) {return ({'.header-nav':nav,'#gs-room-list':grid,'.header-actions':header,'#gs-title':title})[s] || null},
    createElement: element, addEventListener() {},
  };
  const url = new URL(origin + (room ? '/rooms/' : '/'));
  url.assign = next => navigations.push(next);
  const ctx = vm.createContext({
    document:doc, window:{addEventListener(){}}, location:url, URL, URLSearchParams, AbortSignal,
    localStorage:memory(),sessionStorage:memory(), history:{replaceState(){}}, clearTimeout(){}, setTimeout(){},
    fetch:async (url,options) => {
      seen.push({url,body:options.body});
      const data = url.endsWith('/v1/me') ? {csrf:'test', providers:['github','google'], games:[{game:'orbit'},{game:'comet'},{game:'lights'}], recent:[],pending:[],user} :
        url.endsWith('/v1/launch') ? {path:'/play/orbit/'} :
        url.endsWith('/v1/logout') ? {ok:true} : {url:origin+'/fake-auth'};
      if(url.endsWith('/v1/logout')) user=null;
      return {ok:true,json:async()=>data};
    },
  });
  vm.runInContext(source, ctx);
  return {children,grid,seen,navigations,navLink,ctx,act(action){return vm.runInContext('act('+JSON.stringify(action)+')',ctx)},flush(){return new Promise(r=>setImmediate(r))}};
}
test('public anonymous catalog has no account entry and does not fetch account data',async()=>{
  for (const lang of ['en','zh-Hans']) {
    const h=harness('https://gameshelf.top',{lang}); await h.flush();
    assert.equal(h.children.length,0);
    assert.match(h.navLink.href,/rooms\/$/);
    assert.deepEqual(h.seen,[]);
    await h.act('login:github');
    assert.deepEqual(h.seen,[]);
  }
});
test('public guest rooms render and launch an invite without account UI',async()=>{
  const h=harness('https://gameshelf.top',{room:true});await h.flush();
  assert.equal(h.children.length,0);
  assert.match(h.grid.innerHTML,/无需登录，直接开玩/);
  assert.match(h.grid.innerHTML,/data-gs="play:orbit"/);
  assert.match(h.grid.innerHTML,/data-gs="invite:orbit"/);
  assert.equal(h.seen[0].url,'https://play.gameshelf.top/v1/me');
  await h.act('invite:orbit');
  assert.equal(h.seen[1].url,'https://play.gameshelf.top/v1/launch');
  assert.equal(h.navigations[0],'https://play.gameshelf.top/play/orbit/?invite=1');
  await h.act('login:google');
  assert.equal(h.seen.length,2);
});
test('existing member retains account management and logout hides the entry',async()=>{
  const h=harness('https://gameshelf.top',{member:true,user:{name:'Existing player',provider:'github'}});await h.flush();
  assert.equal(h.children.length,1);
  assert.equal(h.children[0].textContent,'Existing player');
  await h.act('profile');
  const modal = vm.runInContext('modal',h.ctx);
  assert.match(modal.innerHTML,/data-gs="delete"/);
  await h.act('logout');
  assert.equal(h.children.length,0);
});
test('isolated preview retains optional provider controls, independent of public gate',async()=>{
  const h=harness('https://preview.example.test',{room:true});await h.flush();
  assert.equal(h.children.length,1);
  await h.act('profile');
  const modal = vm.runInContext('modal',h.ctx);
  assert.match(modal.innerHTML,/data-gs="login:google"/);
  assert.match(modal.innerHTML,/data-gs="login:github"/);
  await h.act('login:github');
  assert.equal(h.seen.at(-1).url,'https://preview.example.test/v1/login/github');
});
