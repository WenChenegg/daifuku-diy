import {assertActive} from '@/lib/trash';
import {getContent} from '@/lib/content';
import {validateImage} from '@/lib/media';
import {authenticated,currentUser,exclusive} from '@/lib/admin-auth';
import {getWorks,saveWork,type Work} from '@/lib/work-settings';
export const dynamic='force-dynamic';
export async function GET(){if(!await authenticated())return Response.json({error: '請先登入'},{status:401});return Response.json(await getWorks())}
let queue=Promise.resolve();
export async function PUT(request:Request){if((await currentUser())?.role==='viewer')return Response.json({error:'唯讀帳號不能修改作品'},{status:403});if(!await authenticated())return Response.json({error: '請先登入'},{status:401});
 if(!request.headers.get('origin') || new URL(request.headers.get('origin')!).host !== request.headers.get('host'))return Response.json({error:'來源不符'},{status:403});
 try{const w=await request.json();if(!['id','title','category','color','cover','url'].every(k=>typeof w[k]==='string'&&w[k].length<2000)||!w.title.trim()||typeof w.hidden!=='boolean'||!Number.isFinite(w.order))throw Error('請填寫有效資料');
 const works=await getWorks();const original=works.find(p=>p.id===w.id);if(!original&&!/^work-[a-f0-9-]{36}$/.test(w.id))throw Error('找不到作品');
 if(w.url){const u=new URL(w.url);if(u.protocol!=='https:'||u.hostname!=='www.zfrontier.com'||!u.pathname.startsWith('/app/flow/'))throw Error('請填寫 zFrontier 貼文網址');}
 const source=(await getContent(true)).posts.find(p=>p.id===w.sourcePostId);if(w.sourcePostId&&!source)throw Error('找不到相關貼文');await validateImage(w.cover,[...(original?.images||[]),...(source?.images||[])]);for(const k of ['english','summary','description','designer','seriesStatus','note'])if(w[k]!==undefined&&(typeof w[k]!=='string'||w[k].length>(k==='description'?20000:2000)))throw Error('作品內容格式不正確');
 if(w.catalog!==undefined&&typeof w.catalog!=='boolean')throw Error('作品展示設定不正確');if(w.sourcePostId!==undefined&&typeof w.sourcePostId!=='string')throw Error('來源貼文設定不正確');if(w.featured!==undefined&&typeof w.featured!=='boolean')throw Error('首頁設定不正確');
 const value:Work={id:w.id,title:w.title.trim(),category:w.category.trim()||'待整理',color:w.color.trim()||'未分類',cover:w.cover,url:w.url,hidden:w.hidden,catalog:w.catalog??original?.catalog??true,featured:w.featured??original?.featured??false,sourcePostId:w.sourcePostId||'',order:w.order,english:w.english||'',summary:w.summary||'',description:w.description||'',designer:w.designer||'Daifuku diy',seriesStatus:w.seriesStatus||'資料整理中',note:w.note||''};
 await exclusive(async()=>{await assertActive('work',value.id);await saveWork(value)});return Response.json({ok:true});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'儲存失敗'},{status:400})}}



