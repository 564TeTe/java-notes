const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const builderPath=path.join(root,'scripts/build-xiaolin-importance.cjs');

test('review bundler requires an explicit, uniquely identified decision for each lesson',()=>{
    assert.equal(fs.existsSync(builderPath),true,'review bundler has not been implemented');
    const {compile}=require(builderPath);
    const catalog={topics:[{id:'java',sections:[{id:'one',title:'反射是什么？',kind:'lesson'},{id:'guide',title:'资源',kind:'reference'}]}]};
    const question={id:'one',title:'反射是什么？',level:'must',reason:'反射是理解动态代理与框架运行机制的基础知识。'};
    const reviews=[{topicId:'java',reviewedFor:'通用 Java 后端面试（校招及初中级）',questions:[question]}];
    assert.equal(compile(catalog,reviews).questions.one.reason,question.reason);
    const changed=questions=>[{...reviews[0],questions}];
    assert.throws(()=>compile(catalog,changed([])),/缺少|数量/);
    assert.throws(()=>compile(catalog,changed([question,question])),/重复|数量/);
    assert.throws(()=>compile(catalog,changed([{...question,title:'旧标题'}])),/题名/);
    assert.throws(()=>compile(catalog,changed([{...question,level:'automatic'}])),/级别/);
    assert.throws(()=>compile(catalog,changed([{...question,reason:''}])),/理由/);
    assert.throws(()=>compile(catalog,changed([question,{...question,id:'guide',title:'资源'}])),/资源|数量/);
});

test('published review bundle covers exactly the catalog lessons and works in browser and Node',()=>{
    const bundlePath=path.join(root,'data/xiaolin/importance.js');
    assert.equal(fs.existsSync(bundlePath),true,'explicit question review bundle is missing');
    const {buildData,renderReview}=require(builderPath),data=buildData(root),published=require(bundlePath);
    assert.deepEqual(published,data);
    assert.equal(Object.keys(data.questions).length,945);
    const context={};vm.runInNewContext(fs.readFileSync(bundlePath,'utf8'),context);
    assert.equal(JSON.stringify(context.XIAOLIN_IMPORTANCE),JSON.stringify(data));
    const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
    assert.ok(html.indexOf('data/xiaolin/importance.js')<html.indexOf('src="./xiaolin-core.js'));
    assert.match(fs.readFileSync(path.join(root,'sw.js'),'utf8'),/"\.\/data\/xiaolin\/importance\.js"/);
    const report=fs.readFileSync(path.join(root,'docs/xiaolin-importance-review.md'),'utf8');
    assert.equal(report,renderReview(data,require('../data/xiaolin/catalog.js')));
    for(const [id,item] of Object.entries(data.questions)){
        assert.ok(['must','important','optional'].includes(item.level),id);
        assert.ok(item.reason.length>=12,id);
    }
});
