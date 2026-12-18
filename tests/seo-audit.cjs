// VuelosRD SEO integrity for five locale hubs and 35 static airport guides.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='https://vuelosrd.pages.dev/',langs=['es','en','de','fr','ht'],codes=['puj','sdq','sti','pop','lrm','azs','jbq'];
const url=(lang,code)=>base+(lang==='es'?'':lang+'/')+(code?'airports/'+code+'/':'');
const path=(lang,code)=>(lang==='es'?'':lang+'/')+(code?'airports/'+code+'/':'')+'index.html';
const sitemap=fs.readFileSync('sitemap.xml','utf8'),robots=fs.readFileSync('robots.txt','utf8');
const registry=JSON.parse(fs.readFileSync('data/airport-source-registry.json','utf8'));
assert.ok(robots.includes('User-agent: *')&&robots.includes('Allow: /'),'crawlers allowed');
assert.ok(!robots.includes('Disallow: /'),'root not excluded');
assert.ok(robots.includes('Sitemap: '+base+'sitemap.xml'),'correct sitemap URI');
assert.ok(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'),'alternate namespace');
assert.equal((sitemap.match(/<url>/g)||[]).length,45,'all five hubs, 35 airport pages and five partner pages in sitemap');
const groups=[null,...codes];
let checked=0;
for(const code of groups){
 for(const lang of langs){
  const canonical=url(lang,code),html=fs.readFileSync(path(lang,code),'utf8');
  assert.ok(html.toLowerCase().startsWith('<!doctype html>'),'HTML doctype '+canonical);
  assert.ok(html.includes('<html lang="'+lang+'">'),'language identified '+canonical);
  assert.ok(html.includes('<link rel="canonical" href="'+canonical+'">'),'self canonical '+canonical);
  assert.ok(/<title>[^<]{15,}<\/title>/.test(html),'title '+canonical);
  assert.ok(/<meta name="description" content="[^"]{40,}">/.test(html),'description '+canonical);
  assert.ok(!/name="robots"[^>]*noindex/i.test(html),'not marked noindex '+canonical);
  assert.ok(html.includes('property="og:url" content="'+canonical+'"'),'social canonical '+canonical);
  const entry='<loc>'+canonical+'</loc>';
  assert.equal(sitemap.split(entry).length-1,1,'sitemap entry appears once '+canonical);
  const sm=sitemap.match(new RegExp('<url>\\s*<loc>'+canonical.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'<\\/loc>([\\s\\S]*?)<\\/url>'));
  assert.ok(sm,'sitemap group for '+canonical);
  for(const target of [...langs,'x-default']){
   const href=url(target==='x-default'?'es':target,code);
   assert.ok(html.includes('<link rel="alternate" hreflang="'+target+'" href="'+href+'">'),'HTML hreflang '+target+' '+canonical);
   assert.ok(sm[1].includes('<xhtml:link rel="alternate" hreflang="'+target+'" href="'+href+'" />'),'sitemap hreflang '+target+' '+canonical);
  }
  const structured=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(structured,'JSON-LD '+canonical);
  const schema=JSON.parse(structured[1]);
  assert.equal(schema['@context'],'https://schema.org','JSON-LD context');
  assert.equal(schema.url,canonical,'structured URL '+canonical);
  if(code){
   assert.equal(schema['@type'],'WebPage','airport page schema');
   assert.equal(schema.about['@type'],'Airport','airport is about airport');
   assert.equal(schema.about.iataCode,code.toUpperCase(),'airport IATA in schema');
   assert.equal(schema.inLanguage,lang,'language in schema');
   assert.ok(html.includes('href="/?lang='+lang+'&amp;airport='+code.toUpperCase()+'#journey-wizard"'),'working portal deep-link');
   const sources=registry.airports[code.toUpperCase()];
   assert.ok(html.includes('href="'+sources.official+'"'),'official operator for '+code);
   for(const mode of ['arrivals','departures']){
    if(sources[mode]) assert.ok(html.includes('href="'+sources[mode]+'"'),'official '+mode+' link '+canonical);
   }
   assert.ok(html.includes('class="source missing"')||code==='puj'||code==='sti'||code==='lrm','no invented source completeness '+code);
   assert.ok(html.includes('href="'+url(lang,null)+'"'),'locale hub backlink');
   assert.ok(html.includes('id="quick-travel"')&&html.includes('class="quick-flight-form"'),'airport travel shortcuts visible '+canonical);
   assert.ok(html.includes('action="/#flightTitle" method="get"'),'no-cost first-party GET flight preparation '+canonical);
   assert.ok(html.includes('name="lang" value="'+lang+'"'),'language sent through flight form '+canonical);
   assert.ok(html.includes('name="airport" value="'+code.toUpperCase()+'"'),'airport sent through flight form '+canonical);
   assert.ok(html.includes('name="flight"')&&html.includes('pattern="(?:[A-Za-z][A-Za-z0-9]|[0-9][A-Za-z]|[A-Za-z]{3})'),'bounded flight entry '+canonical);
   for(const hash of ['#journey-wizard','#passenger-help-title','#travel-assist']){
    assert.ok(html.includes('/?lang='+lang+'&amp;airport='+code.toUpperCase()+hash),'guide link to appropriate live app section '+hash+' '+canonical);
   }
   assert.ok(html.includes('href="#airport-sources"')&&html.includes('id="airport-sources"'),'source navigation resolved '+canonical);

  }else{
   assert.equal(schema['@type'],lang==='es'?'WebSite':'WebPage','home schema');
   assert.ok(html.includes('VuelosRD'),'site brand');
  }
  assert.doesNotMatch(html,/\bD[EÉ]MO\b/i,'outdated flight demonstration copy '+canonical);
  checked++;
 }
}
assert.equal(checked,40);
for(const code of codes){
 const item=registry.airports[code.toUpperCase()];
 assert.ok(item&&item.official.startsWith('https://'),'official source listed '+code);
 for(const key of ['services','transport','lostProperty','baggage','arrivals','departures']){
  assert.ok(item[key]===null||(typeof item[key]==='string'&&item[key].startsWith('https://')),'grounded link or explicit unknown '+code+' '+key);
 }
}
// The interactive portal and all 35 SEO guides must share the same official airport profiles.
const home=fs.readFileSync('index.html','utf8');
const registryNames=Object.keys(registry.airports);
assert.equal(registryNames.length,7,'one registry record per airport');
assert.ok(home.includes('function airportGuidePath(code)'),'internal dynamic airport guide route exists');
assert.ok(home.includes('id="airport-orientation"'),'first-time visitor orientation exists');
assert.ok(home.includes('airportSeoLabels[current].guide'),'airport guide is linked from the cards');
assert.ok(home.includes('id="mobileGoJourney"')&&home.includes('href="#journey-wizard" id="mobileGoJourney"'),'mobile shortcut to travel assistant');
assert.ok(home.includes('id="journey-flight-link" href="#flightTitle"'),'assistant has flight-search exit');
assert.ok(home.includes('const mobileNavLabels=')&&home.includes("journey:'Meine Reise'"),'all mobile nav destinations have translations');
assert.ok(home.includes("function prepareAirlineFlight(code)")&&home.includes("$('passengerAirline').value=code"),'airline choice synchronizes baggage helper');

for(const code of registryNames){
 const pattern=new RegExp('\\n'+code+':\\{desc:\\{[^\\n]+\\},url:\\x27([^\\x27]+)\\x27');
 const found=home.match(pattern);
 assert.ok(found,'airportInfo '+code+' found');
 assert.equal(found[1],registry.airports[code].official,'portal must use same verified airport operator as static guide: '+code);
 const target='/airports/'+code.toLowerCase()+'/';
 const landing=fs.readFileSync('airports/'+code.toLowerCase()+'/index.html','utf8');
 assert.ok(landing.includes('href="'+registry.airports[code].official+'"'),'SEO page uses canonical operator source '+code);
}
console.log('SEO PASS: 40 canonical pages, reciprocal 5-language hreflang (HTML + sitemap), 35 Airport JSON-LD schemas and official-source completeness.');

for(const lang of langs){
 const prefix=lang==='es'?'':lang+'/';
 const partner=fs.readFileSync(prefix+'partners.html','utf8');
 const hub=fs.readFileSync(prefix+'index.html','utf8');
 assert.ok(hub.includes('href="/'+prefix+'partners"'));
 assert.ok(partner.includes('<html lang="'+lang+'">'));
 assert.ok(partner.includes('<link rel="canonical" href="'+base+prefix+'partners">'));
 const targets=[...partner.matchAll(/<li><a href="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(targets.length,14);assert.equal(new Set(targets).size,14);assert.ok(!targets.includes(base));
 assert.match(partner,/simulat|simulaci|similasyon/i);
 for(const l of [...langs,'x-default']){const path=(l==='es'||l==='x-default'?'':l+'/')+'partners';assert.ok(partner.includes('hreflang="'+l+'" href="'+base+path+'"'));assert.ok(sitemap.includes('<loc>'+base+prefix+'partners</loc>'));}
}
console.log('PARTNERS PASS: five languages and 14 distinct projects each');

// The initial HTML must already be readable and crawlable before application JavaScript executes.
const dict=require('node:vm').runInNewContext('('+home.match(/const I=(\{[\s\S]*?\n\});\nconst \$/)[1]+')');
for(const lang of langs){
 const prefix=lang==='es'?'':lang+'/';
 const html=fs.readFileSync(prefix+'index.html','utf8');
 const esc=x=>x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 assert.ok(html.includes('<h1 data-i="headline">'+esc(dict[lang].headline)+'</h1>'));
 const cards=html.match(/<div class="cards" id="cards">([\s\S]*?)<\/div>/)[1];
 for(const code of codes)assert.ok(cards.includes('href="/'+prefix+'airports/'+code+'/"'),'pre-JS airport link '+lang+' '+code);
}
assert.match(fs.readFileSync('404.html','utf8'),/name="robots" content="noindex"/);
console.log('Static localized heading, all 35 direct airport links and noindex 404 verified.');

// Regression: HTML pattern is parsed under the browser's Unicode Sets (v) flag.
// Exercise real application functions in an isolated VM, not a fabricated live flight feed.
const vm=require('node:vm');
const sandbox={nodes:{},I:dict};
vm.createContext(sandbox);
const script=home.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
new vm.Script(script); // complete application must parse
const fixedScript=fs.readFileSync('index.html','utf8').match(/<script>\s*([\s\S]*?)<\/script>/)[1];
new vm.Script(fixedScript);
const functionSource=(name)=>fixedScript.match(new RegExp('function '+name+'\\([^)]*\\)\\{[^\\n]*?\\}(?=;|\\n)'))[0];
const contactDictionary=fixedScript.match(/const projectContactLabels=\{[^\n]*\};/)[0];
vm.runInContext("const $=id=>nodes[id]??=( {} );"+contactDictionary+"\n"+['validLocale','updateProjectContact','isFlightNumber'].map(functionSource).join('\n'),sandbox);
for(const l of langs){
 assert.equal(vm.runInContext('validLocale('+JSON.stringify(l)+')',sandbox),true);
 vm.runInContext('updateProjectContact('+JSON.stringify(l)+')',sandbox);
 const target=new URL(sandbox.nodes['project-contact-link'].href);
 assert.equal(target.searchParams.get('project'),'vuelosrd');
 assert.equal(target.searchParams.get('lang'),l);
 assert.ok(sandbox.nodes['project-contact-link'].textContent);
 const html=fs.readFileSync(path(l,null),'utf8');
 assert.ok(html.includes('id="project-contact-link" href="https://website-network-contact.marc-rosemann1.workers.dev/contact?project=vuelosrd&amp;lang='+l+'"'));
 for(const code of codes){
  const guide=fs.readFileSync(path(l,code),'utf8');
  const pattern=guide.match(/\bpattern="([^"]+)"/)[1];
  const native=new RegExp('^(?:'+pattern+')$','v');
  for(const input of ['DE 2228','DM1234','B6 123','9W-10','AAL123A'])assert.ok(native.test(input),path(l,code)+': '+input);
  for(const input of ['12345','NOT-A-FLIGHT','DE','DE12345'])assert.ok(!native.test(input),path(l,code)+': '+input);
 }
}
for(const invalid of ['constructor','__proto__','toString','xx','',null])assert.equal(vm.runInContext('validLocale('+JSON.stringify(invalid)+')',sandbox),false);
for(const input of ['DE2228','DM1234','B6123','9W10','AAL123A'])assert.equal(vm.runInContext('isFlightNumber('+JSON.stringify(input)+')',sandbox),true);
for(const input of ['12345','DE','DE12345','NOT-A-FLIGHT'])assert.equal(vm.runInContext('isFlightNumber('+JSON.stringify(input)+')',sandbox),false);
console.log('REGRESSION PASS: five contact locales, invalid locale rejection, five application flight examples, 35 browser-compatible flight patterns and application syntax.');
