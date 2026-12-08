'use client';
import {createContext,useContext,useEffect,useState} from 'react';
import {translate,type Locale} from '@/lib/translations';
const Context=createContext<Locale>('zh-Hant');
export function LanguageProvider({locale,children}:{locale:Locale;children:React.ReactNode}){const [selected,setSelected]=useState(locale);
const isPages=process.env.NEXT_PUBLIC_PAGES_BASE_PATH!==undefined;
useEffect(()=>{if(!isPages)return;const sync=()=>{const lang=new URLSearchParams(location.search).get('lang')||document.cookie.match(/(?:^|; )site-language=([^;]+)/)?.[1];const next=lang==='en'||lang==='ja'||lang==='zh-Hant'||lang==='zh-Hans'?lang:locale;setSelected(next);document.documentElement.lang=next};sync();window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync)},[isPages,locale]);
return <Context.Provider value={isPages?selected:locale}>{children}</Context.Provider>}
export function T({children}:{children:string}){return <>{translate(children,useContext(Context))}</>}
export function useTranslation(){const locale=useContext(Context);return (text:string)=>translate(text,locale)}
export function LanguageSelect(){const locale=useContext(Context);return <select aria-label="Language / 語言 / 言語" className="language-select" value={locale} onChange={e=>{document.cookie=`site-language=${e.target.value}; Path=/; Max-Age=31536000; SameSite=Lax`;if(process.env.NEXT_PUBLIC_PAGES_BASE_PATH!==undefined){const url=new URL(location.href);url.searchParams.delete('lang');location.replace(url.href)}else window.location.reload()}}><option value="zh-Hant">繁體中文</option><option value="zh-Hans">简体中文</option><option value="en">English</option><option value="ja">日本語</option></select>}
