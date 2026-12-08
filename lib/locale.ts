import 'server-only';
import {cookies,headers} from 'next/headers';
import {type Locale,translate} from './translations';

function localeFromTag(tag:string):Locale|null {
  const value=tag.toLowerCase();
  if(value==='en'||value.startsWith('en-'))return 'en';
  if(value==='ja'||value.startsWith('ja-'))return 'ja';
  if(value==='zh'||value.startsWith('zh-')){
    if(value.includes('hans')||/^zh-(cn|sg|my)(-|$)/.test(value))return 'zh-Hans';
    return 'zh-Hant';
  }
  return null;
}

function localeFromAcceptLanguage(value:string|null):Locale {
  const preferred=(value??'').split(',').map((part,index)=>{
    const [tag,...params]=part.trim().split(';');
    const qualityParam=params.find((param)=>param.trim().startsWith('q='));
    const quality=qualityParam?Number(qualityParam.trim().slice(2)):1;
    return {tag,index,quality};
  }).filter((item)=>item.tag&&Number.isFinite(item.quality)&&item.quality>0)
    .sort((a,b)=>b.quality-a.quality||a.index-b.index);

  for(const item of preferred){
    const locale=localeFromTag(item.tag);
    if(locale)return locale;
  }
  return 'zh-Hant';
}

export async function getLocale():Promise<Locale>{
  const value=(await cookies()).get('site-language')?.value;
  if(value==='en'||value==='ja'||value==='zh-Hans'||value==='zh-Hant')return value;
  return localeFromAcceptLanguage((await headers()).get('accept-language'));
}
export async function getTranslation(){const locale=await getLocale();return (text:string)=>translate(text,locale)}
