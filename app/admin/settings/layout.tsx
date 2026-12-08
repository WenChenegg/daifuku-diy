import {currentUser} from '@/lib/admin-auth';
import {redirect} from 'next/navigation';
export default async function Layout({children}:{children:React.ReactNode}){if((await currentUser())?.role!=='admin')redirect('/admin');return children}
