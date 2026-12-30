"use strict";
const STATIC_PATHS=[
  ["/wedding-catering.html","monthly","0.8"],["/school-catering.html","monthly","0.8"],["/church-catering.html","monthly","0.8"],["/private-event-catering.html","monthly","0.8"],
  ["/","weekly","1.0"],["/catering.html","weekly","0.9"],["/corporate.html","weekly","0.9"],["/quote-builder.html","weekly","0.9"],["/about.html","monthly","0.7"],["/gallery.html","weekly","0.7"],["/event-types.html","weekly","0.8"],["/faq.html","monthly","0.7"],["/contact.html","monthly","0.8"],["/privacy.html","yearly","0.2"],["/blog","weekly","0.8"]
];
function xml(v){return String(v??"").replace(/[<>&'\"]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;","'":"&apos;",'"':"&quot;"}[c]));}
async function posts(){const base=String(process.env.PUBLIC_SUPABASE_URL||"").replace(/\/$/,""),anon=String(process.env.PUBLIC_SUPABASE_ANON_KEY||"");if(!base||!anon)return [];const r=await fetch(`${base}/rest/v1/blog_posts?status=eq.published&select=slug,updated_at&order=updated_at.desc&limit=1000`,{headers:{apikey:anon,Authorization:`Bearer ${anon}`},signal:AbortSignal.timeout(8000)});if(!r.ok)return [];return r.json();}
async function landingPages() {
  const base=String(process.env.PUBLIC_SUPABASE_URL || "").replace(/\/$/,"");
  const key=process.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !key) return [];
  const response=await fetch(base+"/rest/v1/rpc/indexed_landing_pages",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:"{}",signal:AbortSignal.timeout(8000)});
  if (!response.ok) return [];
  return response.json();
}
module.exports=async function(req,res){if(req.method!=="GET"){res.statusCode=405;return res.end("Method not allowed");}const site=String(process.env.PUBLIC_SITE_URL||"https://www.318foodco.com").replace(/\/$/,""),[blog,pages]=await Promise.all([posts(),landingPages().catch(()=>[])]);const urls=STATIC_PATHS.map(([path,freq,priority])=>`<url><loc>${xml(site+path)}</loc><changefreq>${freq}</changefreq><priority>${priority}</priority></url>`).concat(blog.map(p=>`<url><loc>${xml(`${site}/blog/${p.slug}`)}</loc>${p.updated_at?`<lastmod>${xml(new Date(p.updated_at).toISOString())}</lastmod>`:""}<changefreq>monthly</changefreq><priority>0.7</priority></url>`));for(const page of pages) urls.push("<url><loc>"+xml(site+"/pages/"+encodeURIComponent(page.slug))+"</loc></url>");res.statusCode=200;res.setHeader("Content-Type","application/xml; charset=utf-8");res.setHeader("Cache-Control","public, max-age=300, stale-while-revalidate=3600");res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`);};
