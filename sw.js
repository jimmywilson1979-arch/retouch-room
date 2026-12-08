// Retouch Room: lets it install as an app and open without signal.
// Network first, so every update shows straight away; the saved copy is only used when there's no connection.
// It also adds the cross-origin isolation headers to this site's own pages (GitHub Pages can't set headers),
// so the on-phone AI models can use several cores, as they did on Netlify.
// Only this site's own files are handled. Model downloads, Supabase and AI calls go straight to the network.
const CACHE='rr-shell-v3', SHELL=['./','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install', e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())) });
self.addEventListener('activate', e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('rr-shell-') && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())) });
self.addEventListener('fetch', e=>{
  const r=e.request;
  // photos shared from the gallery (Share → Retouch Room): kept for the page to add to the library
  if(r.method==='POST' && new URL(r.url).pathname.endsWith('/share')){
    e.respondWith((async()=>{ let n=0; try{ const fd=await r.formData(), c=await caches.open('rr-share');
      for(const f of fd.getAll('photos')){ if(f && f.size){ await c.put('./shared/'+Date.now()+'-'+(n++), new Response(f, {headers:{'content-type':f.type||'image/jpeg','x-name':encodeURIComponent(f.name||'photo')}})) } } }catch(err){}
      return Response.redirect('./?shared='+n, 303) })());
    return }
  if(r.method!=='GET' || new URL(r.url).origin!==location.origin) return;
  e.respondWith(fetch(r).then(res=>{ if(res.ok && res.type==='basic'){ const c=res.clone(); caches.open(CACHE).then(x=>x.put(r.mode==='navigate' ? './' : r, c)) } return iso(res) })
    .catch(()=>caches.match(r.mode==='navigate' ? './' : r).then(m=>m || caches.match('./')).then(m=>m && iso(m))));
});

function iso(res){ if(!res || res.status===0 || res.type==='opaque') return res;
  const h=new Headers(res.headers); h.set('Cross-Origin-Opener-Policy','same-origin'); h.set('Cross-Origin-Embedder-Policy','credentialless');
  return new Response(res.body, { status:res.status, statusText:res.statusText, headers:h }) }
