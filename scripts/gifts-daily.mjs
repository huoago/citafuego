// CitaFuego Gifts — daily operations check (runs on GitHub Actions cron).
// Zero-cost automation: health probe + real growth snapshot + holiday window
// + stuck-order anomaly. Snapshots are stored in ops_daily_snapshots.
const REF='stfbybkutnoqoxhqxyou';
const TOKEN=process.env.SUPABASE_ACCESS_TOKEN||'';
const SITE='https://citafuego.com';
const TOOLS=['amigo-secreto','sorteador-de-nombres','crear','ruleta-de-nombres','tarjetas-navidenas','cumpleanos','canvas','album'];

async function platformQuery(sql){
  const res=await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`,{
    method:'POST',
    headers:{Authorization:`Bearer ${TOKEN}`,'Content-Type':'application/json'},
    body:JSON.stringify({query:sql}),
  });
  const text=await res.text();
  if(!res.ok)throw new Error(`SQL ${res.status}: ${text.slice(0,300)}`);
  try{return JSON.parse(text);}catch{return text;}
}

async function main(){
  const report={ok:true,checks:[]};
  const check=async(name,fn)=>{
    try{const detail=await fn();report.checks.push({name,status:'pass',detail});}
    catch(e){report.ok=false;report.checks.push({name,status:'fail',detail:String(e.message).slice(0,200)});}
  };

  await check('site health',async()=>{
    const r=await fetch(`${SITE}/api/health`);
    const j=await r.json();
    if(!r.ok||!j?.ok)throw new Error(`health ${r.status}`);
    return `version ${j.version}`;
  });

  await check('gifts snapshot 24h',async()=>{
    const rows=await platformQuery(`
      select
        (select count(*)::int from public.gift_projects where created_at>now()-interval '24 hours') as projects24h,
        (select count(*)::int from public.gift_messages where created_at>now()-interval '24 hours') as messages24h,
        (select count(*)::int from public.gift_shares where created_at>now()-interval '24 hours') as shares24h,
        (select count(*)::int from public.gift_share_clicks where created_at>now()-interval '24 hours') as clicks24h,
        (select count(*)::int from public.gift_projects) as projects_total,
        (select count(*)::int from public.gift_messages) as messages_total
    `);
    const s=rows[0];
    const text=`p24h=${s.projects24h} m24h=${s.messages24h} sh24h=${s.shares24h} cl24h=${s.clicks24h} pTot=${s.projects_total} mTot=${s.messages_total}`;
    await platformQuery(`
      insert into public.ops_daily_snapshots(kind,payload) values('gifts',jsonb_build_object(
        'projects24h',${s.projects24h},'messages24h',${s.messages24h},'shares24h',${s.shares24h},
        'clicks24h',${s.clicks24h},'projectsTotal',${s.projects_total},'messagesTotal',${s.messages_total}))`);
    return text;
  });

  await check('holidays next 30 days',async()=>{
    const rows=await platformQuery(`select count(*)::int as n from public.holiday_events where status='published' and date_on between current_date and current_date+30`);
    if(Number(rows[0]?.n)<1)throw new Error('no upcoming published holidays');
    return `upcoming30d=${rows[0].n}`;
  });

  await check('payment anomalies',async()=>{
    const rows=await platformQuery(`select count(*)::int as n from public.gift_orders where status in ('created','approved') and created_at<now()-interval '24 hours'`);
    if(Number(rows[0]?.n)>0)throw new Error(`stuck orders: ${rows[0].n}`);
    return 'none';
  });

  await check('sitemap reachable',async()=>{
    const r=await fetch(`${SITE}/sitemap.xml`);
    if(!r.ok)throw new Error(`sitemap ${r.status}`);
    return `status ${r.status}`;
  });

  await check('anonymous gifts tools reachable',async()=>{
    const statuses=await Promise.all(TOOLS.map(async(tool)=>{
      const result=await fetch(`${SITE}/gifts/${tool}`,{redirect:'manual',signal:AbortSignal.timeout(10000)});
      await result.body?.cancel();
      return {tool,status:result.status};
    }));
    const failures=statuses.filter(({status})=>status!==200);
    if(failures.length)throw new Error(failures.map(({tool,status})=>`${tool}:${status}`).join(', '));
    return `${statuses.length} routes return HTTP 200`;
  });

  await check('gifts Yape readiness',async()=>{
    const response=await fetch(`${SITE}/api/gifts/payments/yape/readiness`,{signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error(`readiness ${response.status}`);
    const data=await response.json();
    if(data.channel!=='yape'||!Array.isArray(data.products)||data.products.length!==4)throw new Error('invalid readiness response');
    return `configured=${data.configured===true} environment=${data.environment??'none'} enabled=${data.products.filter((product)=>product.enabled===true).length}`;
  });

  await check('scheduled secret santa draws',async()=>{
    const rows=await platformQuery(`select public.santa_run_scheduled_draws() as r`);
    const r=rows[0]?.r;
    if(r?.due>0&&r?.drawn!==r?.due)throw new Error(`draws due=${r.due} drawn=${r.drawn}`);
    return `due=${r?.due??0} drawn=${r?.drawn??0}`;
  });

  console.log(JSON.stringify(report,null,2));
  if(!report.ok)process.exit(1);
}

main().catch(e=>{console.error('FATAL',String(e));process.exit(1);});
