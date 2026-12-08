'use client';
import {T} from '@/components/Language';

export default function Logout(){return <button onClick={async()=>{const r=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});if(r.ok)window.location.replace('/login');else alert('登出失敗，請再試一次')}}><T>登出</T></button>}
