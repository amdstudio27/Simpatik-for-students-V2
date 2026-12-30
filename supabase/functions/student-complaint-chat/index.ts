import { createClient } from 'npm:@supabase/supabase-js@2';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'Metode tidak didukung.'},405);
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),jwt=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
 if(!url||!key||!jwt)return json({error:'Sesi siswa tidak tersedia.'},401);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:auth,error:authError}=await db.auth.getUser(jwt),user=auth.user,id=Number(user?.app_metadata?.siswa_id);
 if(authError||!user||user.app_metadata?.peran!=='siswa'||!Number.isSafeInteger(id)||id<=0)return json({error:'Akses hanya untuk akun siswa terverifikasi.'},403);
 const {data:student,error:studentError}=await db.from('siswa').select('id,status').eq('id',id).maybeSingle();
 if(studentError||!student||student.status!=='disetujui')return json({error:'Akun siswa belum aktif atau tidak disetujui.'},403);
 let body:Record<string,unknown>;try{body=await req.json();}catch{return json({error:'Permintaan tidak valid.'},400);}
 const action=String(body.action||'');
 if(action==='list'){
  const {data:rows,error}=await db.from('pengaduan').select('id,kategori,deskripsi,status,created_at').eq('siswa_id',id).eq('pengirim_user_id',user.id).order('created_at',{ascending:false});
  if(error)return json({error:'Riwayat pengaduan belum dapat dimuat.'},500);
  const ids=(rows||[]).map(x=>x.id),{data:msgs,error:msgError}=ids.length?await db.from('pengaduan_pesan').select('id,pengaduan_id,sender_role,isi,created_at').in('pengaduan_id',ids).order('created_at',{ascending:false}):{data:[],error:null};
  if(msgError)return json({error:'Pesan belum dapat dimuat.'},500);
  const latest=new Map<number,any>();for(const m of msgs||[])if(!latest.has(m.pengaduan_id))latest.set(m.pengaduan_id,m);
  return json({complaints:(rows||[]).map(x=>({...x,last_message:latest.get(x.id)||null}))});
 }
 const complaintId=Number(body.complaintId);if(!Number.isSafeInteger(complaintId)||complaintId<=0)return json({error:'Nomor pengaduan tidak valid.'},400);
 const {data:row,error:lookupError}=await db.from('pengaduan').select('id').eq('id',complaintId).eq('siswa_id',id).eq('pengirim_user_id',user.id).maybeSingle();
 if(lookupError||!row)return json({error:'Pengaduan tidak ditemukan.'},404);
 if(action==='messages'){const {data,error}=await db.from('pengaduan_pesan').select('id,sender_role,isi,created_at').eq('pengaduan_id',complaintId).order('created_at',{ascending:true});if(error)return json({error:'Percakapan belum dapat dimuat.'},500);return json({messages:data||[]});}
 if(action==='send'){const message=typeof body.message==='string'?body.message.trim():'';if(!message||message.length>5000)return json({error:'Pesan harus berisi 1–5000 karakter.'},400);const {error}=await db.from('pengaduan_pesan').insert({pengaduan_id:complaintId,sender_role:'siswa',sender_user_id:user.id,isi:message});if(error){console.error(error.message);return json({error:'Pesan belum berhasil dikirim.'},500);}return json({success:true});}
 return json({error:'Aksi percakapan tidak dikenal.'},400);
});