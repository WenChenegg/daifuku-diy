import {currentUser} from '@/lib/admin-auth';
import {redirect} from 'next/navigation';
import AdminNav from '@/components/AdminNav';
export default async function Layout({children}:{children:React.ReactNode}){const u=await currentUser();if(!u)redirect('/login');return <><AdminNav username={u.username} role={u.role}/>{children}</>}
