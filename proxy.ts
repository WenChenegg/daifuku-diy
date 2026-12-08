import { NextRequest, NextResponse } from 'next/server';
export function proxy(request: NextRequest) {
 const host=(request.headers.get('host')||'').toLowerCase();
 const adminHost=process.env.ADMIN_SITE_HOST?.toLowerCase();
 if(!adminHost)return NextResponse.next();
 const local=host==='127.0.0.1:3006'||host==='localhost:3006';
 const admin=host===adminHost;
 const pathname=request.nextUrl.pathname.toLowerCase();
 const management=/^\/(admin|login|settings)(\/|$)/.test(pathname)||/^\/api\/(auth|users|works|settings|dealers|trash|pages-export)(\/|$)/.test(pathname);
 if(management&&!admin&&!local)return new NextResponse('Not found',{status:404});
 if(admin&&pathname==='/')return NextResponse.redirect(`https://${adminHost}/admin`);
 return NextResponse.next();
}
export const config={matcher:['/','/admin/:path*','/login/:path*','/settings/:path*','/api/auth/:path*','/api/users/:path*','/api/works/:path*','/api/settings/:path*','/api/dealers/:path*','/api/trash/:path*','/api/pages-export/:path*']};



