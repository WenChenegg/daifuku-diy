import 'server-only';
import {randomBytes,scryptSync,timingSafeEqual,createHash,randomUUID} from 'node:crypto';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import path from 'node:path';
import {cookies} from 'next/headers';
export type User={id:string;username:string;role:'admin'|'editor'|'viewer';enabled:boolean;salt:string;hash:string;failures:number;blockedUntil:number};
export type Auth={users:User[];sessions:Record<string,{userId:string;expires:number}>};
const dir=path.join(process.cwd(),'.data'),file=path.join(dir,'admin-auth.json');
const g=globalThis as typeof globalThis & {authQueue?:Promise<unknown>};
export function exclusive<T>(fn:()=>Promise<T>):Promise<T>{const p=(g.authQueue||Promise.resolve()).then(fn);g.authQueue=p.catch(()=>{});return p}
export async function readAuth():Promise<Auth|null>{try{const a=JSON.parse(await readFile(file,'utf8'));return a.users?a:{users:[{id:'legacy-admin',username:'admin',role:'admin',enabled:true,salt:a.salt,hash:a.hash,failures:0,blockedUntil:0}],sessions:{}}}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e}}
export async function writeAuth(a:Auth){await mkdir(dir,{recursive:true});const temp=file+randomUUID();await writeFile(temp,JSON.stringify(a),{mode:0o600});await rename(temp,file)}
export const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
export async function currentUser(a?:Auth|null){a=a===undefined?await readAuth():a;const token=(await cookies()).get('daifuku-session')?.value;if(!token||!a)return null;const s=a.sessions[digest(token)];return s&&s.expires>Date.now()?a.users.find(u=>u.id===s.userId&&u.enabled)||null:null}
export async function authenticated(){return !!await currentUser()}
export function passwordHash(p:string){if(typeof p!=='string'||p.length<9||p.length>256)throw Error('密碼需要 9 至 256 個字元');const salt=randomBytes(32).toString('hex');return {salt,hash:scryptSync(p,salt,64).toString('hex')}}
export function username(v:unknown){if(typeof v!=='string'||!/^[a-zA-Z0-9._-]{3,40}$/.test(v))throw Error('帳號需為 3–40 個英文字母、數字、點、底線或連字號');return v.toLowerCase()}
export function verify(p:string,u:User){return timingSafeEqual(scryptSync(p,u.salt,64),Buffer.from(u.hash,'hex'))}
export async function setup(p:string,t:string,n:string){const expected=(await readFile(path.join(dir,'admin-setup-token'),'utf8')).trim();if(!t||digest(t)!==digest(expected))throw Error('請使用首次設定連結');const a:Auth={users:[{id:randomUUID(),username:username(n),role:'admin',enabled:true,...passwordHash(p),failures:0,blockedUntil:0}],sessions:{}};await writeFile(file,JSON.stringify(a),{flag:'wx',mode:0o600});return a}
export function session(a:Auth,u:User){const t=randomBytes(32).toString('hex');a.sessions=Object.fromEntries(Object.entries(a.sessions).filter(([,s])=>s.expires>Date.now()));a.sessions[digest(t)]={userId:u.id,expires:Date.now()+28800000};return t}
export function revoke(a:Auth,id:string){a.sessions=Object.fromEntries(Object.entries(a.sessions).filter(([,s])=>s.userId!==id))}
export function safeUser(u:User){return {id:u.id,username:u.username,role:u.role,enabled:u.enabled}}

