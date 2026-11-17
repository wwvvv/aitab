import { createNativePublic } from './public-native/native.mjs'
import { createPublicHandler } from './public-native/handler.mjs'
import {parseWebsiteQuery} from './website-contract.mjs'
import {parseWidgetQuery} from './widget-contract.mjs'
import {parseWallpaperQuery} from './wallpaper-contract.mjs'
import {createDegrade} from './degrade.mjs'
export function createPublic({origin,fetchImpl=globalThis.fetch,allowTestOrigin=false,websites,wallpapers,widgets,weather}){
  const original=createNativePublic({fetchImpl})
  const upstream={...original,paths:new Set([...original.paths].filter(path=>path!=='/game/list'))}
  // Only the iTab-backed reads are guarded; this site's own data never waits on iTab.
  const guarded=createDegrade({get:(path,query)=>upstream.get(path,query)})
  const native=websites||wallpapers||widgets||weather?{...upstream,
    paths:new Set([...upstream.paths,...(wallpapers?['/wallpaper/main-category']:[])]),
    validateRequest(request,paths){
      const status=upstream.validateRequest(request,paths);if(status)return status;
      const url=new URL(request.url,origin);
      if(url.pathname==='/website/list')try{parseWebsiteQuery(url.searchParams)}catch{return 400}
      if(wallpapers&&url.pathname==='/wallpaper/list')try{parseWallpaperQuery(url.searchParams)}catch{return 400}
      if(widgets&&url.pathname==='/widget/list')try{parseWidgetQuery(url.searchParams)}catch{return 400}
      return null;
    },
    get:(path,query)=>weather&&weather.paths.has(path)?weather.get(path,query):widgets&&path==='/widget/list'?widgets.listPublic(query):widgets&&path==='/widget/random'?widgets.random():websites&&path==='/website/list'?websites.listPublic(query):wallpapers&&path==='/wallpaper/list'?wallpapers.listPublic(query):wallpapers&&path==='/wallpaper/main-category'?wallpapers.categories():wallpapers&&path==='/wallpaper/random'?wallpapers.random():guarded.get(path,query)}:upstream
  return {degrade:guarded,paths:new Set([...native.paths,'/compat/status','/wallpaper/use','/wallpaper/video/use','/stat/updateSearchEngien']),
    handle:createPublicHandler({native,origin,target:'makers',allowTestOrigin})}
}
