import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {accepts, comment, payload, run, CLAUDE_TRIGGER} from '../.github/gemini/review.mjs';

const user = {id:245720731,login:'naatti21',type:'User'};
const codiApp = {id:1144995,slug:'chatgpt-codex-connector'};
const claudeApp = {id:1236702,slug:'claude'};
const repo = {id:1410776099, full_name:'naatti21/Visual-Academy',private:false};
const head = 'a'.repeat(40), base = 'b'.repeat(40);
const env = {GITHUB_RUN_ATTEMPT:'1',REVISION:base+':'+head,REVIEW:'trainer.js rivi 1. Tarkista nollalla jako.'};
const file = {filename:'trainer.js',status:'modified',patch:'@@ -1 +1 @@\n-return a\n+return a/b',additions:1,deletions:1};

function fixture() {
  const c = {id:17,user,author_association:'OWNER',created_at:'t',updated_at:'t',
    body:'@gemini-cli /review',issue_url:'https://api.github.com/repos/'+repo.full_name+'/issues/8'};
  return structuredClone({event:{action:'created',repository:repo,issue:{number:8,pull_request:{}},sender:user,comment:c},
    pr:{state:'open',user,changed_files:1,base:{repo,ref:'main',sha:base},head:{repo,sha:head}}});
}

test('only an exact new authorized owner or Codi comment on a PR qualifies',()=>{
  const {event:e}=fixture();
  assert.ok(accepts(e,'1'));
  assert.ok(accepts({...e,comment:{...e.comment,performed_via_github_app:codiApp}},'1'));
  assert.ok(!accepts({...e,sender:{...user,type:'Bot'},comment:{...e.comment,performed_via_github_app:codiApp}},'1'));
  assert.ok(!accepts(e,'2'));
  for(const body of ['@gemini-cli /REVIEW','@gemini-cli /review\n','@gemini-cli /review extra','@gemini-cli /fix','text']) {
    assert.ok(!accepts({...e,comment:{...e.comment,body}},'1'));
  }
  // Claude's comment is accepted only with its exact footer, and only from the Claude app.
  assert.ok(accepts({...e,comment:{...e.comment,performed_via_github_app:claudeApp,body:CLAUDE_TRIGGER}},'1'));
  assert.ok(!accepts({...e,comment:{...e.comment,performed_via_github_app:claudeApp}},'1'));
  assert.ok(!accepts({...e,comment:{...e.comment,body:CLAUDE_TRIGGER}},'1'));
  assert.ok(!accepts({...e,comment:{...e.comment,performed_via_github_app:codiApp,body:CLAUDE_TRIGGER}},'1'));
  for(const body of [CLAUDE_TRIGGER+' extra',CLAUDE_TRIGGER.replace('/review','/fix'),'@gemini-cli /review extra'])
    assert.ok(!accepts({...e,comment:{...e.comment,performed_via_github_app:claudeApp,body}},'1'));
  assert.ok(!accepts({...e,comment:{...e.comment,performed_via_github_app:{...claudeApp,id:1},body:CLAUDE_TRIGGER}},'1'));
  for(const patch of [{sender:{...user,id:0}},{issue:{number:8}},{action:'edited'},
    {repository:{...repo,private:true}},{repository:{...repo,id:4}}]) {
    assert.ok(!accepts({...e,...patch},'1'));
  }
  for(const patch of [{updated_at:'later'},{user:{...user,type:'Bot'}},{performed_via_github_app:{id:1}},{performed_via_github_app:{...codiApp,id:1}},{performed_via_github_app:{...codiApp,slug:'other-app'}},
    {author_association:'MEMBER'}]) assert.ok(!accepts({...e,comment:{...e.comment,...patch}},'1'));
});

test('fork, different owner, closed PR, wrong base and stale feedback never publish',async()=>{
  for(const patch of [{head:{repo:{...repo,id:44},sha:head}},{head:{repo:null,sha:head}},
    {user:{...user,id:8}},{state:'closed'},{base:{repo,ref:'other',sha:base}},{head:{repo,sha:base}}]){
    const {pr,event}=fixture();
    let writes=0;
    await assert.rejects(run('publish',event,env,async(path,body)=>{
      if(body)writes++;
      return path.startsWith('/issues/')?event.comment:{...pr,...patch};
    }));
    assert.equal(writes,0);
  }
});

test('only complete bounded UI patches, no metadata or obvious sensitive data',()=>{
  for(const change of [{filename:'.github/workflows/test.yml'},{filename:'credentials.txt'},
    {patch:undefined},{status:'renamed'},{additions:2},
    ...['test@example.invalid','password=abc','a'.repeat(17000),'https://example.invalid'].map(t=>({patch:file.patch+t}))]){
    assert.throws(()=>payload([{...file,...change}],1));
  }
  assert.throws(()=>payload([file],2));
  assert.throws(()=>payload([],0));
  assert.throws(()=>payload(Array(9).fill(file),9));
  assert.ok(!payload([{...file,patch:file.patch+' @file'}],1).includes('@'));
});

test('synthetic review posts one inert comment to the original PR',async()=>{
  const {pr,event}=fixture(),posts=[];
  const api=async(path,body)=>{
    if(body) return posts.push({path,body});
    if(path==='/issues/comments/17')return event.comment;
    if(path==='/pulls/8')return pr;
    assert.equal(path,'/pulls/8/files?per_page=100');
    return [file];
  };
  let output;
  await run('prepare',event,env,api,s=>{output=s});
  assert.equal(output,'revision='+env.REVISION+'\npatch='+payload([file],1)+'\n');
  await run('publish',event,env,api);
  assert.deepEqual(posts,[{path:'/issues/8/comments',body:comment(env.REVIEW,head)}]);
  assert.ok(!comment('@gemini-cli /review',head).includes('@'));
  for(const text of ['','secret=abc','https://example.invalid','a'.repeat(4501)])assert.throws(()=>comment(text,head));
});


test('approved Codi origin passes both live checks, unrelated app or edited live comment fails closed',async()=>{
  const {pr,event}=fixture();
  event.comment.performed_via_github_app=codiApp;
  const comments=[];
  let current=event.comment;
  const api=async(path,body)=>{
    if(body) return comments.push({path,body});
    if(path==='/issues/comments/17') return current;
    if(path==='/pulls/8') return pr;
    assert.equal(path,'/pulls/8/files?per_page=100');
    return [file];
  };
  let output;
  await run('prepare',event,env,api,s=>{output=s});
  assert.equal(output,'revision='+env.REVISION+'\npatch='+payload([file],1)+'\n');
  await run('publish',event,env,api);
  assert.equal(comments.length,1);
  assert.equal(comments[0].path,'/issues/8/comments');
  for(const patch of [{performed_via_github_app:{id:1,slug:codiApp.slug}},
    {performed_via_github_app:{id:codiApp.id,slug:'unrelated'}},{updated_at:'later'},
    {user:{...user,type:'Bot'}}]) {
    current={...event.comment,...patch};
    await assert.rejects(run('prepare',event,env,api,()=>assert.fail('unauthorized output')));
    await assert.rejects(run('publish',event,env,api));
    assert.equal(comments.length,1);
  }
});

test('workflow isolates CLI from write token, PR code and unrelated events',()=>{
  const yaml=readFileSync('.github/workflows/gemini-review.yml','utf8');
  assert.match(yaml,/on:\n  issue_comment:\n    types: \[created\]\n\npermissions: \{\}/);
  assert.doesNotMatch(yaml,/contents: write|issues: write|workflow_dispatch|pull_request_target/);
  const prepare=yaml.split('\n  prepare:\n')[1].split('\n  review:\n')[0];
  const publish=yaml.split('\n  publish:\n')[1];
  assert.match(prepare,/pull-requests: read/);
  assert.doesNotMatch(prepare,/pull-requests: write/);
  assert.match(publish,/pull-requests: write/);
  assert.equal((yaml.match(/pull-requests: write/g)||[]).length,1);
  const review=yaml.split('\n  review:\n')[1].split('\n  publish:\n')[0];
  assert.match(review,/permissions: \{\}/);
  assert.doesNotMatch(review,/pull-requests: write/);
  assert.match(review,/tools":\{"core":\[\]/);
  assert.match(review,/decision = "deny"/);
  assert.match(yaml,/github.event.comment.performed_via_github_app.id == 1144995/);
  assert.match(yaml,/github.event.comment.performed_via_github_app.slug == 'chatgpt-codex-connector'/);
  assert.match(yaml,/github.event.comment.performed_via_github_app.id == 1236702/);
  assert.match(yaml,/github.actor == 'naatti21' && github.triggering_actor == 'naatti21'/);
  assert.match(yaml,/vars.GEMINI_FREE_TIER_CONFIRMED == 'true'/);
  assert.doesNotMatch(review,/actions\/checkout|github.token|GH_TOKEN/);
  assert.equal(yaml.match(/secrets\./g).length,1);
  for(const [,ref] of yaml.matchAll(/uses: [^@]+@(\S+)/g))assert.match(ref,/^[a-f0-9]{40}$/);
});
