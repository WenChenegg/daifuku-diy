'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import Logout from './Logout';
import {T} from './Language';
const groups=[
 {name:'內容管理',links:[{href:'/admin',label:'作品管理'},{href:'/admin/journal',label:'誌記管理'}]},
 {name:'經銷商',links:[{href:'/admin/dealers',label:'經銷商管理'}]},
 {name:'網站管理',links:[{href:'/admin/settings',label:'網站設定'},{href:'/admin/users',label:'使用者管理'},{href:'/admin/trash',label:'回收桶'}]},
];
export default function AdminNav({username,role}:{username:string;role:'admin'|'editor'|'viewer'}){
 const pathname=usePathname(),available=role==='admin'?groups:groups.slice(0,1);
 const current=available.find(g=>g.links.some(l=>l.href===pathname))||available[0];
 return <section className="container admin-navigation"><div className="admin-navigation-top"><nav aria-label="後台分類" className="admin-navigation-groups">{available.map(g=><Link key={g.name} href={g.links[0].href} aria-current={current===g?'true':undefined}>{g.name}</Link>)}</nav><div className="admin-navigation-account"><span>{username} · {{admin:'管理員',editor:'作品編輯',viewer:'唯讀'}[role]}</span><Link href="/"><T>返回網站</T></Link><Logout/></div></div><nav aria-label="後台功能" className="admin-navigation-links">{current.links.map(l=><Link key={l.href} href={l.href} aria-current={pathname===l.href?'page':undefined}><T>{l.label}</T></Link>)}</nav></section>
}
