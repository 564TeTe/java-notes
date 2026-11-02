/* Bundle explicit editorial decisions; this script never assigns priorities. */
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const AUDIENCE='通用 Java 后端面试（校招及初中级）';
const LEVELS=new Set(['must','important','optional']);

function compile(catalog,reviews){
    const questions={},seenTopics=new Set();
    const topics=catalog.topics.filter(t=>t.sections.some(s=>s.kind==='lesson'));
    if(reviews.length!==topics.length)throw Error('复核专题数量不一致');
    for(const review of reviews){
        const topic=topics.find(t=>t.id===review.topicId);
        if(!topic||seenTopics.has(review.topicId))throw Error('未知或重复的复核专题：'+review.topicId);
        seenTopics.add(review.topicId);
        if(review.reviewedFor!==AUDIENCE)throw Error('复核适用对象不一致：'+topic.id);
        const lessons=topic.sections.filter(s=>s.kind==='lesson');
        if(!Array.isArray(review.questions)||review.questions.length!==lessons.length)throw Error('缺少题目或数量不一致：'+topic.id);
        for(const [position,item] of review.questions.entries()){
            const source=lessons[position];
            if(Object.hasOwn(questions,item.id))throw Error('重复复核题目：'+item.id);
            if(item.id!==source.id)throw Error('复核题目ID或顺序不一致：'+item.id);
            if(item.title!==source.title)throw Error('复核题名与目录不一致：'+item.id);
            if(!LEVELS.has(item.level))throw Error('无效复核级别：'+item.id);
            if(typeof item.reason!=='string'||item.reason.trim().length<12||item.reason.length>160)throw Error('题目缺少具体分级理由：'+item.id);
            questions[item.id]={topicId:topic.id,title:item.title,level:item.level,reason:item.reason.trim()};
        }
    }
    return {version:1,reviewedAt:'2026-11-02',reviewedFor:AUDIENCE,questions};
}

function buildData(root=ROOT){
    const catalog=require(path.join(root,'data/xiaolin/catalog.js'));
    const reviews=catalog.topics.filter(t=>t.sections.some(s=>s.kind==='lesson')).map(t=>JSON.parse(fs.readFileSync(path.join(root,'data/xiaolin/importance',t.id+'.json'),'utf8')));
    return compile(catalog,reviews);
}

function renderReview(data,catalog){
    const labels={must:'必会',important:'重点',optional:'了解'};
    const count=items=>items.reduce((n,q)=>(n[q.level]++,n),{must:0,important:0,optional:0});
    const total=count(Object.values(data.questions));
    const escape=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\|/g,'\\|').replace(/[\r\n]+/g,' ');
    const lines=['# 小林 Java 逐题重要性复核表','',`复核日期：${data.reviewedAt}。适用对象：${data.reviewedFor}。`,'',
        '每道题独立判断并记录具体理由。级别是学习顺序建议，不是面试频率统计，不设数量配额。基础原理与业务正确性优先，深入追问和综合方案随后，历史细节或专门领域按需扩展。','',
        `共 ${Object.keys(data.questions).length} 道：必会 ${total.must} 道，重点 ${total.important} 道，了解 ${total.optional} 道。`,'',
        '| 专题 | 必会 | 重点 | 了解 |','| --- | ---: | ---: | ---: |'];
    const topics=catalog.topics.filter(t=>t.sections.some(s=>s.kind==='lesson'));
    for(const topic of topics){const n=count(topic.sections.filter(s=>s.kind==='lesson').map(s=>data.questions[s.id]));lines.push(`| ${topic.title} | ${n.must} | ${n.important} | ${n.optional} |`);}
    for(const topic of topics){
        lines.push('',`## ${topic.title}`,'','| 题目 | 级别 | 分级理由 |','| --- | --- | --- |');
        for(const section of topic.sections.filter(s=>s.kind==='lesson')){const item=data.questions[section.id];lines.push(`| ${escape(item.title)} | ${labels[item.level]} | ${escape(item.reason)} |`);}
    }
    return lines.join('\n')+'\n';
}

function build(root=ROOT){
    const data=buildData(root);
    const output='/* Generated from individually reviewed data/xiaolin/importance/*.json. */\n'+
        '(function(root){const data='+JSON.stringify(data)+';if(typeof module==="object"&&module.exports)module.exports=data;else root.XIAOLIN_IMPORTANCE=data;})(typeof window==="undefined"?globalThis:window);\n';
    fs.writeFileSync(path.join(root,'data/xiaolin/importance.js'),output);
    const catalog=require(path.join(root,'data/xiaolin/catalog.js'));
    fs.writeFileSync(path.join(root,'docs/xiaolin-importance-review.md'),renderReview(data,catalog));
    console.log('Validated and bundled '+Object.keys(data.questions).length+' individually reviewed questions.');
    return data;
}
if(require.main===module)build();
module.exports={compile,buildData,renderReview,build};
