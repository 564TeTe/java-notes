const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {load}=require('cheerio');
const Core=require('../xiaolin-core.js');
const catalog=require('../data/xiaolin/catalog.js');
const context=vm.createContext({XiaolinCore:Core});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','xiaolin-view.js'),'utf8'),context);
const View=context.XiaolinView,index=Core.createIndex(catalog),state=Core.normalizeSnapshot();

test('every lesson has a study priority while reference resources stay unranked',()=>{
    for(const section of index.sections){
        const importance=Core.getImportance(section);
        if(section.kind==='lesson'){
            assert.ok(['must','important','optional'].includes(importance.level),section.title);
            assert.ok(importance.label&&importance.hint,section.title);
        }else assert.equal(importance,null,section.title);
    }
});

test('core principles take precedence over supplementary details across topics',()=>{
    const cases=[
        ['collections','HashMap实现原理介绍一下？','must'],
        ['juc','介绍一下线程池的工作原理','must'],
        ['mysql','介绍MVCC实现原理','must'],
        ['mysql','什么是覆盖索引？','must'],
        ['mysql','redo log怎么保证持久性的？','must'],
        ['mysql','redo log 写满了怎么办？checkpoint 是什么？','important'],
        ['redis','缓存雪崩、击穿、穿透是什么？怎么解决？','must'],
        ['java','Native方法解释一下','optional'],
        ['java','责任链模式使用场景是什么？','important'],
        ['git','git blame 和 git bisect 分别是做什么的？','important'],
        ['collections','List<>里面填基本数据类型为什么会报错？','must'],
        ['jvm','栈中存的到底是指针还是对象？','must'],
        ['juc','如何用 AQS 实现一个可重入的公平锁？','optional'],
        ['juc','synchronized锁升级的过程讲一下','optional'],
        ['java','NIO是怎么实现的？','must'],
        ['java','反射在你平时写代码或者框架中的应用场景有哪些?','must'],
        ['java','能讲一讲Java注解的原理吗？','optional'],
        ['spring','如果项目中要用到原生的mybatis去查询，该怎样写？','must'],
        ['redis','先更新数据库再删缓存，还会出现旧值回填吗？','must'],
        ['redis','Redis 突然变慢了，怎么排查？','must'],
        ['mysql','查询数据时，到了B+树的叶子节点，之后的查找数据是如何做？','optional']
    ];
    for(const [topicId,title,level] of cases){
        const section=index.sections.find(s=>s.topicId===topicId&&s.title===title);
        assert.ok(section,title);
        assert.equal(Core.getImportance(section).level,level,title);
    }
    assert.equal(Core.getImportance({id:'unreviewed',kind:'lesson',title:'HashMap实现原理介绍一下？',topicId:'collections'}).level,'unreviewed');
    assert.equal(Core.getImportance({kind:'reference',title:'HashMap 实现原理',topicId:'collections'}),null);
});

test('all lazy-loaded topic lessons retain the exact classification reviewed in the catalog',()=>{
    for(const topic of index.topics){
        const data=JSON.parse(fs.readFileSync(path.join(__dirname,'..',topic.file),'utf8'));
        for(const chapter of data.chapters)for(const section of chapter.sections){
            const importance=Core.getImportance(section,topic.id);
            if(section.kind==='lesson'){
                assert.equal(importance.reviewed,true,section.title);
                assert.deepEqual(importance,Core.getImportance(index.byId.get(section.id)),section.title);
            }else assert.equal(importance,null,section.title);
        }
    }
});

test('reviewed importance follows the stable question ID and requires its reviewed title',()=>{
    const lesson=index.lessons.find(s=>s.title==='HashMap实现原理介绍一下？');
    const importance=Core.getImportance(lesson);
    assert.equal(importance.reviewed,true);
    assert.ok(importance.reason.length>=12);
    assert.notEqual(importance.hint,Core.importanceLevels.must.hint);
    assert.equal(Core.getImportance({...lesson,title:lesson.title+' 新增追问'}).level,'unreviewed');
    assert.equal(Core.getImportance({...lesson,id:'new-id'}).reviewed,false);
    assert.equal(Core.getImportance(lesson,'mysql').level,'unreviewed');
});

test('every displayed lesson can explain its own classification',()=>{
    const topic=index.byTopic.get('collections'),data=JSON.parse(fs.readFileSync(path.join(__dirname,'..',topic.file),'utf8'));
    const chapter=data.chapters.find(ch=>ch.sections.some(s=>s.title==='HashMap实现原理介绍一下？'));
    const lesson=chapter.sections.find(s=>s.title==='HashMap实现原理介绍一下？');
    const $=load(View.chapter({topic,chapter,state}));
    const reason=Core.getImportance(index.byId.get(lesson.id)).reason;
    assert.ok($(`#${lesson.id} .xl-importance-reason`).text().includes(reason));
    assert.ok($(`#${lesson.id}>header .xl-importance`).attr('title').includes(reason));
});

test('chapter headings and outlines retain identical importance when answers are collapsed',()=>{
    const topic=index.byTopic.get('java'),data=JSON.parse(fs.readFileSync(path.join(__dirname,'..',topic.file),'utf8'));
    const chapter=data.chapters[0],collapsed=new Set(chapter.sections.map(s=>s.id));
    const $=load(View.chapter({topic,chapter,state,collapsed}));
    for(const section of chapter.sections){
        const expected=Core.getImportance(index.byId.get(section.id));
        const badge=$(`#${section.id}>header .xl-importance`);
        assert.equal(badge.text(),expected.label);
        assert.ok(badge.attr('title').includes(expected.hint));
        assert.equal($(`.xl-outline [data-id="${section.id}"] .xl-importance`).text(),expected.label);
        assert.equal($(`#body-${section.id}`).is('[hidden]'),true);
    }
    assert.match($('.xl-importance-guide').text(),/学习优先级建议/);
    assert.match($('.xl-importance-guide').text(),/必会.*重点.*了解/);
});

test('search, favourites and notes share the lesson badge and exclude reference badges',()=>{
    const lesson=index.lessons.find(s=>s.title==='HashMap实现原理介绍一下？');
    const saved=Core.normalizeSnapshot({version:1,entries:{[lesson.id]:{starred:true,note:'复习哈希表'}}});
    for(const filter of ['all','starred','notes']){
        const $=load(View.results(index,saved,{search:'HashMap实现原理',filter,page:1}));
        assert.equal($('.xl-result .xl-importance').text(),'必会');
        assert.equal($('.xl-result').attr('data-id'),lesson.id);
    }
    const reference=index.sections.find(s=>s.kind==='reference');
    const $=load(View.results({...index,sections:[reference]},state,{search:'',filter:'all',page:1}));
    assert.equal($('.xl-result').length,1);
    assert.equal($('.xl-importance').length,0);
});

test('resource-only chapters omit question importance hints',()=>{
    const topic=index.byTopic.get('win'),data=JSON.parse(fs.readFileSync(path.join(__dirname,'..',topic.file),'utf8'));
    const $=load(View.chapter({topic,chapter:data.chapters[0],state}));
    assert.equal($('.xl-importance,.xl-importance-guide').length,0);
});
