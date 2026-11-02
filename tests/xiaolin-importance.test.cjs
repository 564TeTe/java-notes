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
        ['mysql','redo log 写满了怎么办？checkpoint 是什么？','must'],
        ['redis','缓存雪崩、击穿、穿透是什么？怎么解决？','must'],
        ['java','Native方法解释一下','optional'],
        ['java','责任链模式使用场景是什么？','important'],
        ['git','git blame 和 git bisect 分别是做什么的？','optional']
    ];
    for(const [topicId,title,level] of cases){
        const section=index.sections.find(s=>s.topicId===topicId&&s.title===title);
        assert.ok(section,title);
        assert.equal(Core.getImportance(section).level,level,title);
    }
    assert.equal(Core.getImportance({kind:'lesson',title:'新增知识点'}).level,'important');
    assert.equal(Core.getImportance({kind:'reference',title:'HashMap 实现原理',topicId:'collections'}),null);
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
