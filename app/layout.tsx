import './globals.css';
import type {Metadata} from 'next';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import {LanguageProvider,T} from '@/components/Language';
import {getLocale} from '@/lib/locale';
export async function generateMetadata():Promise<Metadata>{const locale=await getLocale();return {title:{default:'Daifuku diy — Designed for the desk.',template:'%s | Daifuku diy'},description:locale==='en'?'Original keyboard accessories, aviator cables and desk objects by Daifuku diy.':locale==='ja'?'Daifuku diy のオリジナルキーボード周辺機器、アビエーターケーブル、デスクアイテム。':locale==='zh-Hans'?'Daifuku diy 原创键盘周边、航空插头线与桌面作品。':'Daifuku diy 原創鍵盤周邊、航插線與桌搭作品。'}}
export default async function RootLayout({children}:{children:React.ReactNode}){const locale=await getLocale();return <html lang={locale}><body><LanguageProvider locale={locale}><a href="#main" className="skip-link"><T>跳至主要內容</T></a><Nav/>{children}<Footer/></LanguageProvider></body></html>}
