import{test}from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{PGlite}from'@electric-sql/pglite';
import{signInWithGoogle,oauthErrorMessage}from'../web/auth.mjs';
test('Google sign-in returns to the site with identity scopes only and propagates failures',async()=>{
 let request;await signInWithGoogle({signInWithOAuth:async p=>{request=p;return{error:null}}},'https://example.test/rls/#maths/math-3aep/points');
 assert.equal(request.provider,'google');assert.equal(request.options.redirectTo,'https://example.test/rls/');assert.equal(request.options.scopes,'openid email profile');assert.equal(request.options.queryParams.prompt,'select_account');
 await assert.rejects(signInWithGoogle({signInWithOAuth:async()=>({error:Error('unavailable')})},'https://example.test/rls/'),/unavailable/);
 assert.match(oauthErrorMessage('https://example.test/rls/?error=access_denied&error_description=private'),/compte non autorisé/);assert.equal(oauthErrorMessage('https://example.test/rls/#maths'),'');
});
test('Only the allowed Google email can register, including under the real Auth role and RLS',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role supabase_auth_admin;create schema rls_private;create table rls_private.teacher_emails(email text primary key);alter table rls_private.teacher_emails enable row level security;insert into rls_private.teacher_emails values('teacher@example.test');revoke all on schema rls_private from public,anon,authenticated;`);
 await db.exec(await readFile('supabase/migrations/20261026065919_owner_google_signup.sql','utf8'));await db.exec('set role supabase_auth_admin');
 const check=async user=>(await db.query('select rls_private.before_teacher_signup($1::jsonb) as result',[JSON.stringify({user})])).rows[0].result;
 assert.deepEqual(await check({email:'TEACHER@example.test',app_metadata:{provider:'google'}}),{});
 for(const user of [{email:'other@example.test',app_metadata:{provider:'google'}},{email:'teacher@example.test',app_metadata:{provider:'email'}},{email:'teacher@example.test',user_metadata:{provider:'google'}},{app_metadata:{provider:'google'}},{}])assert.equal((await check(user)).error.http_code,403);
 await db.exec('reset role;set role anon');await assert.rejects(db.query("select rls_private.before_teacher_signup('{}')"));await assert.rejects(db.query('select * from rls_private.teacher_emails'));
 }finally{await db.close()}
});
